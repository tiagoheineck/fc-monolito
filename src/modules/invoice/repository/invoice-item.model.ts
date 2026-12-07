import { Column, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";
import { InvoiceModel } from "./invoice.model";

@Table({ tableName: "invoice_item", timestamps: false })
export class InvoiceItemModel extends Model {
  @PrimaryKey
  @ForeignKey(() => InvoiceModel)
  @Column({ allowNull: false })
  invoiceId: string;

  @PrimaryKey
  @Column({ allowNull: false })
  position: number;

  @Column({ allowNull: false })
  id: string;

  @Column({ allowNull: false })
  name: string;

  @Column({ allowNull: false })
  price: number;
}
