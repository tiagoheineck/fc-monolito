# Monolito modular

Projeto baseado no template [fc-monolito](https://github.com/devfullcycle/fc-monolito), com API Express, checkout e módulo de notas fiscais.

## Instalação e execução

Instale Node.js e npm e execute:

```bash
npm ci
npm start
```

A API usa a porta 3000 e o arquivo SQLite `monolith.sqlite` por padrão. As variáveis `PORT` e `DATABASE_PATH` permitem alterá-los. A inicialização cria tabelas ausentes com `sequelize.sync()`; ela não migra tabelas existentes.

## Testes

```bash
npm run test
```

O comando verifica os tipos e executa os testes unitários, de integração e E2E com Supertest e SQLite em memória. Para limitar a execução à API: `npm test -- --runInBand src/infrastructure/api`.

## API

As requisições usam JSON. `id` no cadastro é opcional; se omitido, é gerado automaticamente.

### `POST /products` — 201

```json
{"id":"p1","name":"Produto","description":"Descrição","purchasePrice":125,"stock":2}
```

A resposta contém os campos enviados e o `id`.

### `POST /clients` — 201

```json
{"id":"c1","name":"Cliente","email":"cliente@example.com","document":"123","address":{"street":"Rua A","number":"1","complement":"","city":"Cidade","state":"SP","zipCode":"12345-000"}}
```

A resposta contém os campos enviados e o `id`.

### `POST /checkout` — 201

```json
{"clientId":"c1","products":[{"id":"p1"}]}
```

A resposta contém `id`, `clientId`, `status`, `total`, `invoiceId` e `products` (cada produto com `id`, `name` e `price`). Itens repetidos representam unidades adicionais. O preço usado é `purchasePrice`. O estoque é verificado, mas **não é reservado nem reduzido**.

O módulo de pagamento do template aprova valores a partir de 100 e recusa os menores. Pedidos aprovados geram nota fiscal; pedidos recusados retornam `status: "declined"` e `invoiceId: null`. Pedido, pagamento e eventual nota são gravados na mesma transação.

### `GET /invoice/:id` — 200

Retorna `id`, `name`, `document`, `address`, `items`, `total` e `createdAt` (data em formato ISO).

Dados inválidos retornam 400, recursos inexistentes 404, ID duplicado ou estoque insuficiente 409 e falhas internas 500; as respostas de erro possuem o campo `error`.

## Facade de Invoice

Ao integrar o módulo diretamente, registre `InvoiceModel` e `InvoiceItemModel` no Sequelize antes de usar `InvoiceFacadeFactory.create()`. A facade expõe `generate(input)` e `find({ id })`.
