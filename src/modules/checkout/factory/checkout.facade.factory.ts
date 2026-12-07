import { Sequelize } from "sequelize-typescript";
import CheckoutFacade from "../facade/checkout.facade";

export default class CheckoutFacadeFactory {
  static create(sequelize: Sequelize): CheckoutFacade {
    return new CheckoutFacade(sequelize);
  }
}
