import { Column, DataType, Model, PrimaryKey, Table } from "sequelize-typescript";

@Table({ tableName: "orders", timestamps: false })
export class OrderModel extends Model {
  @PrimaryKey
  @Column({ allowNull: false })
  id: string;

  @Column({ allowNull: false })
  clientId: string;

  @Column({ allowNull: false })
  status: string;

  @Column({ allowNull: false })
  total: number;

  @Column({ allowNull: true })
  invoiceId: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  items: string;

  @Column({ allowNull: false })
  createdAt: Date;
}
