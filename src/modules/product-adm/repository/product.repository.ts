import Id from "../../@shared/domain/value-object/id.value-object";
import Product from "../domain/product.entity";
import ProductGateway from "../gateway/product.gateway";
import { ProductModel } from "./product.model";
import { Transaction } from "sequelize";
import NotFoundError from "../../@shared/domain/not-found.error";

export default class ProductRepository implements ProductGateway {
  constructor(private readonly transaction?: Transaction) {}
  async add(product: Product): Promise<void> {
    await ProductModel.create({
      id: product.id.id,
      name: product.name,
      description: product.description,
      purchasePrice: product.purchasePrice,
      stock: product.stock,
      createdAt: new Date(),
      updatedAt: new Date(),
    }, { transaction: this.transaction });
  }
  async find(id: string): Promise<Product> {
    const product = await ProductModel.findOne({
      where: { id },
      transaction: this.transaction,
    });

    if (!product) {
      throw new NotFoundError(`Product with id ${id} not found`);
    }

    return new Product({
      id: new Id(product.id),
      name: product.name,
      description: product.description,
      purchasePrice: product.purchasePrice,
      stock: product.stock,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    });
  }
}
