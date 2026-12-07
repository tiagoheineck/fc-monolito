import express, { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";
import { UniqueConstraintError } from "sequelize";
import { Sequelize } from "sequelize-typescript";
import * as yup from "yup";
import NotFoundError from "../../modules/@shared/domain/not-found.error";
import Address from "../../modules/@shared/domain/value-object/address";
import Id from "../../modules/@shared/domain/value-object/id.value-object";
import ClientAdmFacadeFactory from "../../modules/client-adm/factory/client-adm.facade.factory";
import { InsufficientStockError } from "../../modules/checkout/facade/checkout.facade";
import CheckoutFacadeFactory from "../../modules/checkout/factory/checkout.facade.factory";
import InvoiceFacadeFactory from "../../modules/invoice/factory/invoice.facade.factory";
import ProductAdmFacadeFactory from "../../modules/product-adm/factory/facade.factory";

const nonEmpty = () => yup.string().trim().min(1).required();
const productSchema = yup.object({
  id: nonEmpty().optional(),
  name: nonEmpty(),
  description: nonEmpty(),
  purchasePrice: yup.number().positive().test("finite", "purchasePrice must be finite", value => value === undefined || Number.isFinite(value)).required(),
  stock: yup.number().integer().min(0).test("safe", "stock must be a safe integer", value => value === undefined || Number.isSafeInteger(value)).required(),
}).required();
const addressSchema = yup.object({
  street: nonEmpty(), number: nonEmpty(), complement: yup.string().defined(),
  city: nonEmpty(), state: nonEmpty(), zipCode: nonEmpty(),
}).required();
const clientSchema = yup.object({
  id: nonEmpty().optional(), name: nonEmpty(), email: yup.string().email().required(),
  document: nonEmpty(), address: addressSchema,
}).required();
const checkoutSchema = yup.object({
  clientId: nonEmpty(),
  products: yup.array().of(yup.object({ id: nonEmpty() }).required()).min(1).required(),
}).required();

const asyncRoute = (handler: (req: Request, res: Response) => Promise<void>): RequestHandler =>
  (req, res, next) => { handler(req, res).catch(next); };

export function createApp(sequelize: Sequelize): express.Express {
  const app = express();
  app.use(express.json());

  app.post("/products", asyncRoute(async (req, res) => {
    const input = await productSchema.validate(req.body, { strict: true });
    const product = { ...input, id: input.id || new Id().id };
    await ProductAdmFacadeFactory.create().addProduct(product);
    res.status(201).json(product);
  }));

  app.post("/clients", asyncRoute(async (req, res) => {
    const input = await clientSchema.validate(req.body, { strict: true });
    const id = input.id || new Id().id;
    const address = new Address(input.address.street, input.address.number, input.address.complement,
      input.address.city, input.address.state, input.address.zipCode);
    await ClientAdmFacadeFactory.create().add({ ...input, id, address });
    res.status(201).json({ ...input, id });
  }));

  app.post("/checkout", asyncRoute(async (req, res) => {
    const input = await checkoutSchema.validate(req.body, { strict: true });
    const order = await CheckoutFacadeFactory.create(sequelize).placeOrder(input);
    res.status(201).json(order);
  }));

  app.get("/invoice/:id", asyncRoute(async (req, res) => {
    const invoice = await InvoiceFacadeFactory.create().find({ id: req.params.id });
    res.status(200).json(invoice);
  }));

  const errorHandler: ErrorRequestHandler = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof yup.ValidationError || (err instanceof SyntaxError && "body" in err)) {
      res.status(400).json({ error: err.message });
    } else if (err instanceof NotFoundError) {
      res.status(404).json({ error: err.message });
    } else if (err instanceof InsufficientStockError || err instanceof UniqueConstraintError) {
      res.status(409).json({ error: err instanceof UniqueConstraintError ? "ID already exists" : err.message });
    } else {
      console.error(err);
      res.status(500).json({ error: "Internal server error" });
    }
  };
  app.use(errorHandler);
  return app;
}
