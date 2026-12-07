import ProductGateway from "../../gateway/product.gateway";

export default class FindProductUseCase {
  constructor(private readonly repository: ProductGateway) {}

  async execute(input: { id: string }): Promise<{ id: string; name: string; purchasePrice: number; stock: number }> {
    const product = await this.repository.find(input.id);
    return { id: product.id.id, name: product.name, purchasePrice: product.purchasePrice, stock: product.stock };
  }
}
