import InvoiceGateway from "../../gateway/invoice.gateway";
import GenerateInvoiceUseCase from "./generate-invoice.usecase";

describe("GenerateInvoiceUseCase", () => {
  it("creates and persists an invoice and returns the required flat DTO", async () => {
    const repository: InvoiceGateway = { add: jest.fn(), find: jest.fn() };
    const input = {
      name: "Customer",
      document: "123",
      street: "Main Street",
      number: "42",
      complement: "",
      city: "City",
      state: "ST",
      zipCode: "12345",
      items: [
        { id: "p1", name: "First", price: 12.5 },
        { id: "p2", name: "Second", price: 7.5 },
      ],
    };

    const result = await new GenerateInvoiceUseCase(repository).execute(input);

    expect(result).toEqual({ id: expect.any(String), ...input, total: 20 });
    expect(repository.add).toHaveBeenCalledTimes(1);
    const saved = (repository.add as jest.Mock).mock.calls[0][0];
    expect(saved.id.id).toBe(result.id);
    expect(saved.address.street).toBe(input.street);
    expect(saved.total).toBe(20);
  });

  it("propagates persistence errors", async () => {
    const repository: InvoiceGateway = {
      add: jest.fn().mockRejectedValue(new Error("Database error")),
      find: jest.fn(),
    };
    await expect(new GenerateInvoiceUseCase(repository).execute({
      name: "Customer", document: "123", street: "Street", number: "1",
      complement: "", city: "City", state: "ST", zipCode: "12345", items: [],
    })).rejects.toThrow("Database error");
  });
});
