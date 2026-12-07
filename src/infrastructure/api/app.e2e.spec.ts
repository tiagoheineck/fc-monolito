import request from "supertest";
import { Sequelize } from "sequelize-typescript";
import { createApp } from "./app";
import { createDatabase } from "../database";
import { OrderModel } from "../../modules/checkout/repository/order.model";
import { InvoiceModel } from "../../modules/invoice/repository/invoice.model";
import { InvoiceItemModel } from "../../modules/invoice/repository/invoice-item.model";
import TransactionModel from "../../modules/payment/repository/transaction.model";
import { ProductModel } from "../../modules/product-adm/repository/product.model";

describe("Purchase API E2E", () => {
  let database: Sequelize;
  const product = { id: "p1", name: "Product", description: "Description", purchasePrice: 125, stock: 2 };
  const client = {
    id: "c1", name: "Customer", email: "customer@example.com", document: "123",
    address: { street: "Street", number: "1", complement: "", city: "City", state: "ST", zipCode: "12345" },
  };

  beforeEach(async () => {
    database = createDatabase(":memory:");
    await database.sync({ force: true });
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await database.close();
  });

  it("creates a product and client, checks out and retrieves the invoice", async () => {
    const app = createApp(database);
    const productResponse = await request(app).post("/products").send(product).expect(201);
    expect(productResponse.body).toEqual(product);
    const clientResponse = await request(app).post("/clients").send(client).expect(201);
    expect(clientResponse.body).toEqual(client);

    const checkout = await request(app).post("/checkout").send({
      clientId: client.id, products: [{ id: product.id }, { id: product.id }],
    }).expect(201);
    expect(checkout.body).toEqual({
      id: expect.any(String), clientId: client.id, status: "approved", total: 250,
      invoiceId: expect.any(String),
      products: [{ id: product.id, name: product.name, price: 125 }, { id: product.id, name: product.name, price: 125 }],
    });

    const invoice = await request(app).get(`/invoice/${checkout.body.invoiceId}`).expect(200);
    expect(invoice.body).toEqual({
      id: checkout.body.invoiceId, name: client.name, document: client.document,
      address: client.address, items: checkout.body.products, total: 250, createdAt: expect.any(String),
    });
    expect(new Date(invoice.body.createdAt).toISOString()).toBe(invoice.body.createdAt);
    const order = await OrderModel.findByPk(checkout.body.id);
    expect(JSON.parse(order.items)).toEqual(checkout.body.products);
    expect(order.invoiceId).toBe(checkout.body.invoiceId);
    const payment = await TransactionModel.findOne({ where: { orderId: checkout.body.id } });
    expect(payment.status).toBe("approved");
    expect((await ProductModel.findByPk(product.id)).stock).toBe(2);
  });

  it("persists declined payments without issuing an invoice", async () => {
    const app = createApp(database);
    await request(app).post("/products").send({ ...product, purchasePrice: 10 }).expect(201);
    await request(app).post("/clients").send(client).expect(201);
    const response = await request(app).post("/checkout").send({
      clientId: client.id, products: [{ id: product.id }],
    }).expect(201);
    expect(response.body).toMatchObject({ status: "declined", total: 10, invoiceId: null });
    expect((await OrderModel.findByPk(response.body.id)).status).toBe("declined");
    expect(await InvoiceModel.count()).toBe(0);
    expect((await TransactionModel.findOne({ where: { orderId: response.body.id } })).status).toBe("declined");
  });

  it("approves payment exactly at the existing threshold", async () => {
    const app = createApp(database);
    await request(app).post("/products").send({ ...product, purchasePrice: 100 }).expect(201);
    await request(app).post("/clients").send(client).expect(201);
    const response = await request(app).post("/checkout").send({
      clientId: client.id, products: [{ id: product.id }],
    }).expect(201);
    expect(response.body).toMatchObject({ status: "approved", total: 100, invoiceId: expect.any(String) });
  });

  it("rejects bad input, missing records, duplicate IDs and insufficient stock", async () => {
    const app = createApp(database);
    expect((await request(app).post("/products").send({ ...product, stock: -1 }).expect(400)).body.error).toBeDefined();
    expect((await request(app).post("/clients").send({ ...client, email: "invalid" }).expect(400)).body.error).toBeDefined();
    expect((await request(app).post("/checkout").send({ clientId: "c1", products: [] }).expect(400)).body.error).toBeDefined();
    expect((await request(app).get("/invoice/missing").expect(404)).body).toEqual({ error: "Invoice not found" });
    await request(app).post("/products").send(product).expect(201);
    await request(app).post("/products").send(product).expect(409);
    await request(app).post("/clients").send(client).expect(201);
    await request(app).post("/checkout").send({ clientId: "missing", products: [{ id: "p1" }] }).expect(404);
    await request(app).post("/checkout").send({ clientId: "c1", products: [{ id: "missing" }] }).expect(404);
    const outOfStock = await request(app).post("/checkout").send({
      clientId: "c1", products: [{ id: "p1" }, { id: "p1" }, { id: "p1" }],
    }).expect(409);
    expect(outOfStock.body.error).toContain("Insufficient stock");
    expect(await OrderModel.count()).toBe(0);
    expect(await TransactionModel.count()).toBe(0);
  });

  it("rolls back payment and order if invoice persistence fails", async () => {
    const app = createApp(database);
    await request(app).post("/products").send(product).expect(201);
    await request(app).post("/clients").send(client).expect(201);
    jest.spyOn(InvoiceItemModel, "bulkCreate").mockRejectedValue(new Error("Database error"));
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    expect((await request(app).post("/checkout").send({
      clientId: "c1", products: [{ id: "p1" }],
    }).expect(500)).body).toEqual({ error: "Internal server error" });
    expect(log).toHaveBeenCalled();
    expect(await OrderModel.count()).toBe(0);
    expect(await TransactionModel.count()).toBe(0);
    expect(await InvoiceModel.count()).toBe(0);
  });

  it("rolls back payment and invoice if order persistence fails", async () => {
    const app = createApp(database);
    await request(app).post("/products").send(product).expect(201);
    await request(app).post("/clients").send(client).expect(201);
    jest.spyOn(OrderModel, "create").mockRejectedValue(new Error("Order failed"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    await request(app).post("/checkout").send({
      clientId: "c1", products: [{ id: "p1" }],
    }).expect(500);
    expect(await TransactionModel.count()).toBe(0);
    expect(await InvoiceModel.count()).toBe(0);
    expect(await InvoiceItemModel.count()).toBe(0);
  });

  it("generates IDs when they are omitted", async () => {
    const app = createApp(database);
    const { id: _productId, ...productWithoutId } = product;
    const { id: _clientId, ...clientWithoutId } = client;
    expect((await request(app).post("/products").send(productWithoutId).expect(201)).body.id).toEqual(expect.any(String));
    expect((await request(app).post("/clients").send(clientWithoutId).expect(201)).body.id).toEqual(expect.any(String));
  });
});
