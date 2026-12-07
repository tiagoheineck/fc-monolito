import PaymentFacadeInterface from "../facade/facade.interface";
import PaymentFacade from "../facade/payment.facade";
import TransactionRepostiory from "../repository/transaction.repository";
import ProcessPaymentUseCase from "../usecase/process-payment/process-payment.usecase";
import { Transaction } from "sequelize";

export default class PaymentFacadeFactory {
  static create(transaction?: Transaction): PaymentFacadeInterface {
    const repository = new TransactionRepostiory(transaction);
    const usecase = new ProcessPaymentUseCase(repository);
    const facade = new PaymentFacade(usecase);
    return facade;
  }
}
