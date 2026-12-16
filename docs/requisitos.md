# Requisitos e Regras de Negocio - SolarMove-B

## Requisitos Funcionais (RF)
- **RF01 - Autenticacao, Perfil e RBAC:** Cadastro, login JWT (`/api/auth/login` retornando `200 OK`), consulta de perfil (`/api/auth/me`), recuperacao/redefinicao de senha e controle de acesso por perfil (`ADMIN` e `CUSTOMER`, com retornos `401` para token invalido/ausente e `403` para permissao insuficiente).
- **RF02 - Catalogo, Categorias e Validacoes:** CRUD de categorias e produtos (incluindo desativacao/soft delete com `active: false`), busca textual, filtros por categoria, cor e disponibilidade, validacao de dados (`400`) e tratamento de recursos inexistentes (`404`).
- **RF03 - Variantes, Estoque e Avaliacoes:** Controle de variantes por cor, tamanho e SKU (`Inventory` e `ProductColor`, com deduplicacao e consistencia transacional), upload de imagens (Cloudinary) e avaliacoes autenticadas.
- **RF04 - Carrinho e Frete:** Manipulacao de itens por variante no carrinho e cotacao de frete por CEP no servidor (`/api/shipping/quote`).
- **RF05 - Pedidos, Concorrencia e Cancelamento:** Checkout idempotente com `Idempotency-Key`, transacao atomica de estoque (incluindo disputa na ultima unidade) e cancelamento pelo cliente (`PATCH /api/orders/:id/cancel`) ou admin.
- **RF06 - Painel Administrativo e Financeiro:** Gestao de `HeroLook`, usuarios, pedidos e lancamentos financeiros (`FinancialEntry`), alem do controle de sessao administrativa.

## Requisitos Nao Funcionais (RNF)
- **RNF01 - Seguranca:** Senhas com hash `bcryptjs`, JWT, Helmet, CORS restrito, `ThrottlerModule` e `ValidationPipe` global.
- **RNF02 - Integridade Financeira e Concorrencia:** Calculos monetarios com `Prisma.Decimal`, unicidade por `userId + idempotencyKey` e estorno unico de estoque em transacao com bloqueio de duplicidade/reprocessamento.
- **RNF03 - Documentacao OpenAPI:** Contrato RESTful documentado via Swagger em `/api/docs` e `/api/docs-json`.

## Regras de Negocio (RN)
- **RN01:** Cada combinacao produto + cor + tamanho possui saldo proprio; pedidos nao podem exceder o estoque disponivel, inclusive em requisicoes simultaneas.
- **RN02:** Valores unitarios e frete sao congelados no pedido no momento da compra.
- **RN03:** Apenas usuarios `ADMIN` alteram catalogo, status administrativos e lancamentos financeiros; usuarios `CUSTOMER` nao podem elevar o proprio role nem acessar operacoes restritas a `ADMIN`.
- **RN04:** Pedidos cancelados (`CANCELLED`) nao podem ser reabertos, devolvem o estoque apenas uma unica vez e retornam `400 Bad Request` em nova tentativa de cancelamento.