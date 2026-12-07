import InvoiceFacade from "../facade/invoice.facade";
import InvoiceFacadeInterface from "../facade/invoice.facade.interface";
import InvoiceRepository from "../repository/invoice.repository";
import FindInvoiceUseCase from "../usecase/find-invoice/find-invoice.usecase";
import GenerateInvoiceUseCase from "../usecase/generate-invoice/generate-invoice.usecase";
import { Transaction } from "sequelize";

export default class InvoiceFacadeFactory {
  static create(transaction?: Transaction): InvoiceFacadeInterface {
    const repository = new InvoiceRepository(transaction);
    return new InvoiceFacade({
      generateUsecase: new GenerateInvoiceUseCase(repository),
      findUsecase: new FindInvoiceUseCase(repository),
    });
  }
}
