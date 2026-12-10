# Requisitos e Regras de Negocio - SolarMove-B

## Requisitos Funcionais (RF)
- **RF01 - Autenticacao e Perfil:** Cadastro, login JWT, consulta de perfil (/api/auth/me) e recuperacao/redefinicao de senha.
- **RF02 - Catalogo e Categorias:** CRUD de categorias e produtos, busca textual e filtros por categoria, cor e disponibilidade.
- **RF03 - Variantes e Avaliacoes:** Controle de variantes por cor, tamanho e SKU com estoque individual, upload de imagens (Cloudinary) e avaliacoes autenticadas.
- **RF04 - Carrinho e Frete:** Manipulacao de itens por variante e cotacao de frete por CEP no servidor (/api/shipping/quote).
- **RF05 - Pedidos e Cancelamento:** Checkout idempotente com Idempotency-Key, transacao atomica de estoque e cancelamento pelo cliente (PATCH /api/orders/:id/cancel) ou admin.
- **RF06 - Painel Administrativo e Financeiro:** Gestao de Hero Looks, usuarios, pedidos e lancamentos financeiros.

## Requisitos Nao Funcionais (RNF)
- **RNF01 - Seguranca:** Senhas com hash bcryptjs, JWT, Helmet, CORS restrito, ThrottlerModule e ValidationPipe global.
- **RNF02 - Integridade Financeira e Concorrencia:** Calculos monetarios com Prisma.Decimal, unicidade por userId + idempotencyKey e estorno unico de estoque via updateMany.
- **RNF03 - Documentacao OpenAPI:** Contrato RESTful documentado via Swagger em /api/docs e /api/docs-json.

## Regras de Negocio (RN)
- **RN01:** Cada combinacao produto + cor + tamanho possui saldo proprio; pedidos nao podem exceder o estoque disponivel.
- **RN02:** Valores unitarios e frete sao congelados no pedido no momento da compra.
- **RN03:** Apenas usuarios ADMIN alteram catalogo, status administrativos e lancamentos financeiros; usuarios comuns nao podem elevar o proprio role.
- **RN04:** Pedidos cancelados nao podem ser reabertos e devolvem o estoque apenas uma unica vez.
