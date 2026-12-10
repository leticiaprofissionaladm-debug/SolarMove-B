# Matriz de Rastreabilidade - SolarMove

| ID | Requisito | Modulo Backend | Componente Frontend | Validacao / Teste |
| :--- | :--- | :--- | :--- | :--- |
| RF01 | Cadastro, Login JWT e Perfil | AuthModule / UsersModule | Login / Register / Store | T01, T02, T03 |
| RF02 | Catalogo, Busca e Filtros | ProductsModule / CategoriesModule | Home / Catalog | T04, T05 |
| RF03 | Variantes (Cor/Tamanho/SKU) e Reviews | ProductsModule | ProductDetails | T06, T07 |
| RF04 | Carrinho e Cotacao de Frete | CartModule / ShippingModule | CartDrawer | T08, T09 |
| RF05 | Pedido Idempotente e Cancelamento | OrdersModule | CartDrawer / CustomerOrdersModal | T10, T11, T12 |
| RF06 | Admin, Hero Looks e Financeiro | HeroLooksModule / FinanceModule / OrdersModule | Painel Admin | T13, T14, T15 |
