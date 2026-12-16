# Matriz de Rastreabilidade - SolarMove

| ID | Requisito | Modulo Backend | Componente Frontend | Validacao / Teste | Evidencia / Comportamento Esperado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| RF01 | Cadastro, Login JWT, Perfil e RBAC | AuthModule / UsersModule | Login / Register / Store / Admin Auth | T01, T02, T03 | Login `200 OK` com JWT, token invalido `401` e bloqueio de `CUSTOMER` em rotas restritas `403` |
| RF02 | Catalogo, Busca, Filtros e Validacoes | ProductsModule / CategoriesModule | Home / Catalog | T04, T05 | Listagem publica `200 OK`, erros de validacao `400` e recurso/categoria inexistente `404` |
| RF03 | Variantes (Cor/Tamanho/SKU), Estoque e Reviews | ProductsModule | ProductDetails | T06, T07 | Variantes/cores padronizadas, deduplicacao (`P2002`), transacao sem timeout (`P2028`) e avaliacoes |
| RF04 | Carrinho e Cotacao de Frete | CartModule / ShippingModule | CartDrawer | T08, T09 | Operacoes de itens no carrinho e calculo/consulta de frete validados |
| RF05 | Pedido Idempotente, Concorrencia e Cancelamento | OrdersModule | CartDrawer / CustomerOrdersModal | T10, T11, T12 | `Idempotency-Key`, concorrencia na ultima unidade (`201` / `400`), cancelamento (`CANCELLED`) com estorno unico e bloqueio de 2.o cancelamento (`400`) |
| RF06 | Admin, Hero Looks, Sessao e Financeiro | HeroLooksModule / FinanceModule / OrdersModule | Painel Admin | T13, T14, T15 | CRUD/soft delete (`active: false`), token em `sessionStorage` com limpeza no logout, `HeroLook` e `FinancialEntry` |