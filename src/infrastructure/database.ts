import { Sequelize } from "sequelize-typescript";
import { ClientModel } from "../modules/client-adm/repository/client.model";
import { OrderModel } from "../modules/checkout/repository/order.model";
import { InvoiceItemModel } from "../modules/invoice/repository/invoice-item.model";
import { InvoiceModel } from "../modules/invoice/repository/invoice.model";
import TransactionModel from "../modules/payment/repository/transaction.model";
import { ProductModel } from "../modules/product-adm/repository/product.model";

export function createDatabase(storage: string): Sequelize {
  const sequelize = new Sequelize({ dialect: "sqlite", storage, logging: false });
  sequelize.addModels([ClientModel, ProductModel, TransactionModel, InvoiceModel, InvoiceItemModel, OrderModel]);
  return sequelize;
}
