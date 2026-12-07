import Address from "../../@shared/domain/value-object/address";
import Id from "../../@shared/domain/value-object/id.value-object";
import InvoiceItem from "../domain/invoice-item.entity";
import Invoice from "../domain/invoice.entity";
import InvoiceGateway from "../gateway/invoice.gateway";
import { InvoiceItemModel } from "./invoice-item.model";
import { InvoiceModel } from "./invoice.model";
import { Transaction } from "sequelize";
import NotFoundError from "../../@shared/domain/not-found.error";

export default class InvoiceRepository implements InvoiceGateway {
  constructor(private readonly transaction?: Transaction) {}

  async add(invoice: Invoice): Promise<void> {
    const save = async (transaction: Transaction) => {
      await InvoiceModel.create({
        id: invoice.id.id,
        name: invoice.name,
        document: invoice.document,
        street: invoice.address.street,
        number: invoice.address.number,
        complement: invoice.address.complement,
        city: invoice.address.city,
        state: invoice.address.state,
        zipCode: invoice.address.zipCode,
        createdAt: invoice.createdAt,
        updatedAt: invoice.updatedAt,
      }, { transaction });

      await InvoiceItemModel.bulkCreate(invoice.items.map((item, position) => ({
        invoiceId: invoice.id.id,
        position,
        id: item.id.id,
        name: item.name,
        price: item.price,
      })), { transaction });
    };
    if (this.transaction) {
      await save(this.transaction);
    } else {
      await InvoiceModel.sequelize.transaction(save);
    }
  }

  async find(id: string): Promise<Invoice> {
    const invoice = await InvoiceModel.findOne({ where: { id }, transaction: this.transaction });
    if (!invoice) {
      throw new NotFoundError("Invoice not found");
    }

    const items = await InvoiceItemModel.findAll({
      where: { invoiceId: id },
      order: [["position", "ASC"]],
      transaction: this.transaction,
    });

    return new Invoice({
      id: new Id(invoice.id),
      name: invoice.name,
      document: invoice.document,
      address: new Address(invoice.street, invoice.number, invoice.complement, invoice.city, invoice.state, invoice.zipCode),
      items: items.map(item => new InvoiceItem({ id: new Id(item.id), name: item.name, price: item.price })),
      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt,
    });
  }
}
