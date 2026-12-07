import FindInvoiceUseCase from "../usecase/find-invoice/find-invoice.usecase";
import { FindInvoiceUseCaseInputDTO, FindInvoiceUseCaseOutputDTO } from "../usecase/find-invoice/find-invoice.usecase.dto";
import GenerateInvoiceUseCase from "../usecase/generate-invoice/generate-invoice.usecase";
import { GenerateInvoiceUseCaseInputDto, GenerateInvoiceUseCaseOutputDto } from "../usecase/generate-invoice/generate-invoice.usecase.dto";
import InvoiceFacadeInterface from "./invoice.facade.interface";

export default class InvoiceFacade implements InvoiceFacadeInterface {
  constructor(private readonly usecases: {
    generateUsecase: GenerateInvoiceUseCase;
    findUsecase: FindInvoiceUseCase;
  }) {}

  generate(input: GenerateInvoiceUseCaseInputDto): Promise<GenerateInvoiceUseCaseOutputDto> {
    return this.usecases.generateUsecase.execute(input);
  }

  find(input: FindInvoiceUseCaseInputDTO): Promise<FindInvoiceUseCaseOutputDTO> {
    return this.usecases.findUsecase.execute(input);
  }
}
