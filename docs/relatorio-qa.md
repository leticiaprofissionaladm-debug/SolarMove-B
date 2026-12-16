# Relatorio de QA, Seguranca e Testes (T01-T15)

| ID | Caso de Teste | Entrada | Resultado Esperado | Resultado Obtido | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| T01 | Registro de cliente | Nome, e-mail valido e senha forte | Usuario criado com role CUSTOMER | Usuario persistido com hash bcrypt | Aprovado |
| T02 | Login JWT | Credenciais validas | Token JWT retornado | Token valido retornado em /api/auth/login (200 OK) | Aprovado |
| T03 | Bloqueio escalada de privilegio | PATCH /api/users/me com role ADMIN | Rejeicao / bloqueio da alteracao | Role mantido como CUSTOMER / acesso negado conforme regra | Aprovado |
| T04 | Listagem de catalogo | GET /api/products | Lista de produtos com variantes | Retorno 200 OK com variantes | Aprovado |
| T05 | Filtro por categoria | GET /api/products?categoryId=... | Produtos filtrados corretamente | Filtro aplicado com sucesso | Aprovado |
| T06 | Estoque por variante | Selecao de cor e tamanho | Saldo individual por SKU | Saldo exibido e validado | Aprovado |
| T07 | Avaliacao autenticada | POST /api/products/:id/reviews com JWT | Avaliacao vinculada ao usuario | Review salva e exibida | Aprovado |
| T08 | Adicao ao carrinho | Produto + variante + quantidade | Item adicionado respeitando saldo | Carrinho atualizado | Aprovado |
| T09 | Cotacao de frete | CEP valido em /api/shipping/quote | Valor e prazo calculados no servidor | Frete calculado com sucesso | Aprovado |
| T10 | Pedido sem Idempotency-Key | POST /api/orders sem cabecalho | Erro 400 Bad Request | Rejeitado com 400 Bad Request | Aprovado |
| T11 | Pedido idempotente | Dois POST /api/orders com mesma chave | Apenas 1 pedido criado | Mesmo pedido retornado sem duplicar | Aprovado |
| T12 | Cancelamento pelo cliente | PATCH /api/orders/:id/cancel | Status CANCELLED e estoque estornado | Estoque restaurado uma unica vez | Aprovado |
| T13 | Reabertura de pedido cancelado | PATCH status em pedido CANCELLED | Bloqueio de reabertura / cancelamento duplicado | Operacao bloqueada (400 Bad Request em novo cancelamento) | Aprovado |
| T14 | Gestao administrativa | CRUD de produtos e Hero Looks (ADMIN) | Alteracoes persistidas | Atualizado no banco e vitrine, com correcoes P2028/P2002 e sessao validada | Aprovado |
| T15 | Lancamento financeiro | Pedido pago / lancamento admin | Registro financeiro consistente | Total e lancamento conferidos | Aprovado |

## Resumo da Suite Automatizada
- Comando: `npm test -- --coverage --runInBand`
- Resultado: `5/5` suites aprovadas (`33/33` testes)