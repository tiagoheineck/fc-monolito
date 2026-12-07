import Address from "../../../@shared/domain/value-object/address";
import Id from "../../../@shared/domain/value-object/id.value-object";
import InvoiceItem from "../../domain/invoice-item.entity";
import Invoice from "../../domain/invoice.entity";
import InvoiceGateway from "../../gateway/invoice.gateway";
import FindInvoiceUseCase from "./find-invoice.usecase";

describe("FindInvoiceUseCase", () => {
  it("returns the required nested DTO with the original creation date", async () => {
    const createdAt = new Date("2024-01-02T03:04:05.000Z");
    const invoice = new Invoice({
      id: new Id("invoice-1"),
      name: "Customer",
      document: "123",
      address: new Address("Street", "1", "", "City", "ST", "12345"),
      items: [new InvoiceItem({ id: new Id("p1"), name: "Item", price: 15 })],
      createdAt,
    });
    const repository: InvoiceGateway = { add: jest.fn(), find: jest.fn().mockResolvedValue(invoice) };

    const result = await new FindInvoiceUseCase(repository).execute({ id: "invoice-1" });

    expect(repository.find).toHaveBeenCalledWith("invoice-1");
    expect(result).toEqual({
      id: "invoice-1",
      name: "Customer",
      document: "123",
      address: { street: "Street", number: "1", complement: "", city: "City", state: "ST", zipCode: "12345" },
      items: [{ id: "p1", name: "Item", price: 15 }],
      total: 15,
      createdAt,
    });
  });

  it("propagates a missing invoice error", async () => {
    const repository: InvoiceGateway = {
      add: jest.fn(),
      find: jest.fn().mockRejectedValue(new Error("Invoice not found")),
    };
    await expect(new FindInvoiceUseCase(repository).execute({ id: "missing" })).rejects.toThrow("Invoice not found");
  });
});
