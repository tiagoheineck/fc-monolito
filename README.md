# Monolito modular - Invoice

Projeto baseado no template [fc-monolito](https://github.com/devfullcycle/fc-monolito), com o modulo de notas fiscais em `src/modules/invoice`.

## Executar os testes

Instale Node.js e npm e execute:

```bash
npm ci
npm test -- --runInBand
```

Para executar apenas os testes do modulo Invoice:

```bash
npm test -- --runInBand src/modules/invoice
```

O comando tambem verifica os tipos TypeScript. Os testes de integracao usam SQLite em memoria.

## Usar a facade

Registre `InvoiceModel` e `InvoiceItemModel` na instancia Sequelize e sincronize ou crie as tabelas antes de usar `InvoiceFacadeFactory.create()`. A facade expoe `generate(input)` e `find({ id })`; a busca retorna `Invoice not found` quando a nota nao existe. Cada geracao grava a nota e seus itens na mesma transacao.
