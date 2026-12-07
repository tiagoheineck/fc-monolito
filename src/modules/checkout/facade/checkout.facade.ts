import { Sequelize } from "sequelize-typescript";
import Id from "../../@shared/domain/value-object/id.value-object";
import ClientAdmFacadeFactory from "../../client-adm/factory/client-adm.facade.factory";
import InvoiceFacadeFactory from "../../invoice/factory/invoice.facade.factory";
import PaymentFacadeFactory from "../../payment/factory/payment.facade.factory";
import ProductAdmFacadeFactory from "../../product-adm/factory/facade.factory";
import { OrderModel } from "../repository/order.model";

export class InsufficientStockError extends Error {}

export interface CheckoutInput {
  clientId: string;
  products: { id: string }[];
}

export interface CheckoutOutput {
  id: string;
  clientId: string;
  status: string;
  total: number;
  invoiceId: string | null;
  products: { id: string; name: string; price: number }[];
}

export default class CheckoutFacade {
  constructor(private readonly sequelize: Sequelize) {}

  async placeOrder(input: CheckoutInput): Promise<CheckoutOutput> {
    return this.sequelize.transaction(async transaction => {
      const clients = ClientAdmFacadeFactory.create(transaction);
      const products = ProductAdmFacadeFactory.create(transaction);
      const payments = PaymentFacadeFactory.create(transaction);
      const invoices = InvoiceFacadeFactory.create(transaction);
      const client = await clients.find({ id: input.clientId });

      const quantities = new Map<string, number>();
      for (const product of input.products) {
        quantities.set(product.id, (quantities.get(product.id) || 0) + 1);
      }

      const found = new Map<string, { id: string; name: string; price: number }>();
      for (const [id, quantity] of quantities) {
        const product = await products.find({ id });
        if (product.stock < quantity) {
          throw new InsufficientStockError(`Insufficient stock for product ${id}`);
        }
        found.set(id, { id: product.id, name: product.name, price: product.purchasePrice });
      }

      const items = input.products.map(product => found.get(product.id));
      const total = items.reduce((sum, product) => sum + product.price, 0);
      const id = new Id().id;
      const payment = await payments.process({ orderId: id, amount: total });
      let invoiceId: string | null = null;
      if (payment.status === "approved") {
        const invoice = await invoices.generate({
          name: client.name,
          document: client.document,
          street: client.address.street,
          number: client.address.number,
          complement: client.address.complement,
          city: client.address.city,
          state: client.address.state,
          zipCode: client.address.zipCode,
          items,
        });
        invoiceId = invoice.id;
      } else if (payment.status !== "declined") {
        throw new Error(`Unexpected payment status: ${payment.status}`);
      }

      const order: CheckoutOutput = {
        id, clientId: input.clientId, status: payment.status, total, invoiceId, products: items,
      };
      await OrderModel.create({
        id, clientId: input.clientId, status: order.status, total, invoiceId,
        items: JSON.stringify(items), createdAt: new Date(),
      }, { transaction });
      return order;
    });
  }
}
