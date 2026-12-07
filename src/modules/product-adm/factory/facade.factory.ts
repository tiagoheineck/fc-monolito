import ProductAdmFacade from "../facade/product-adm.facade";
import ProductRepository from "../repository/product.repository";
import AddProductUseCase from "../usecase/add-product/add-product.usecase";
import CheckStockUseCase from "../usecase/check-stock/check-stock.usecase";
import FindProductUseCase from "../usecase/find-product/find-product.usecase";
import { Transaction } from "sequelize";

export default class ProductAdmFacadeFactory {
  static create(transaction?: Transaction) {
    const productRepository = new ProductRepository(transaction);
    const addProductUseCase = new AddProductUseCase(productRepository);
    const checkStockUseCase = new CheckStockUseCase(productRepository);
    const productFacade = new ProductAdmFacade({
      addUseCase: addProductUseCase,
      stockUseCase: checkStockUseCase,
      findUseCase: new FindProductUseCase(productRepository),
    });

    return productFacade;
  }
}
