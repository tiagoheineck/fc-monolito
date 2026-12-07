import { Sequelize } from "sequelize-typescript";
import InvoiceFacadeFactory from "../factory/invoice.facade.factory";
import { InvoiceItemModel } from "../repository/invoice-item.model";
import { InvoiceModel } from "../repository/invoice.model";

describe("Invoice facade integration", () => {
  let sequelize: Sequelize;
  const input = {
    name: "Customer",
    document: "123",
    street: "Main Street",
    number: "42",
    complement: "",
    city: "City",
    state: "ST",
    zipCode: "12345",
    items: [
      { id: "product-1", name: "First", price: 10.25 },
      { id: "product-1", name: "First again", price: 10.25 },
      { id: "product-2", name: "Second", price: 5.5 },
    ],
  };

  beforeEach(async () => {
    sequelize = new Sequelize({ dialect: "sqlite", storage: ":memory:", logging: false });
    sequelize.addModels([InvoiceModel, InvoiceItemModel]);
    await sequelize.sync({ force: true });
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await sequelize.close();
  });

  it("generates and finds invoices with ordered items, including reused item IDs", async () => {
    const facade = InvoiceFacadeFactory.create();
    const generated = await facade.generate(input);
    const another = await facade.generate(input);
    const found = await facade.find({ id: generated.id });

    expect(another.id).not.toBe(generated.id);
    expect(generated).toEqual({ id: expect.any(String), ...input, total: 26 });
    expect(found).toEqual({
      id: generated.id,
      name: input.name,
      document: input.document,
      address: {
        street: input.street, number: input.number, complement: input.complement,
        city: input.city, state: input.state, zipCode: input.zipCode,
      },
      items: input.items,
      total: 26,
      createdAt: expect.any(Date),
    });
    expect(found.createdAt.getTime()).toBe((await InvoiceModel.findByPk(generated.id)).createdAt.getTime());
    expect((await facade.find({ id: another.id })).items).toEqual(input.items);
  });

  it("handles an invoice without items and reports an unknown invoice", async () => {
    const facade = InvoiceFacadeFactory.create();
    const generated = await facade.generate({ ...input, items: [] });
    expect(generated.total).toBe(0);
    expect(await facade.find({ id: generated.id })).toMatchObject({ items: [], total: 0 });
    await expect(facade.find({ id: "missing" })).rejects.toThrow("Invoice not found");
  });

  it("rolls back the invoice when saving its items fails", async () => {
    jest.spyOn(InvoiceItemModel, "bulkCreate").mockRejectedValue(new Error("Items failed"));
    await expect(InvoiceFacadeFactory.create().generate(input)).rejects.toThrow("Items failed");
    expect(await InvoiceModel.count()).toBe(0);
  });
});
