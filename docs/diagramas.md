# Diagramas Tecnicos - SolarMove-B

## Arquitetura Geral
```mermaid
flowchart LR
  Cliente[SolarMove-F React/Vite] -->|HTTPS REST + JWT + Idempotency-Key| API[SolarMove-B NestJS /api]
  API --> Prisma[Prisma ORM v6.19.3]
  Prisma --> DB[(MySQL / TiDB Cloud)]
  API --> Cloud[Cloudinary Media]
```

## Sequencia de Pedido e Cancelamento
```mermaid
sequenceDiagram
  participant U as Cliente
  participant F as Frontend
  participant B as Backend NestJS
  participant DB as MySQL
  U->>F: Finaliza compra
  F->>B: POST /api/orders (Idempotency-Key)
  B->>DB: Transacao valida estoque, cria Order e baixa ProductVariant
  DB-->>B: Pedido criado
  B-->>F: 201 Created
  U->>F: Cancela pedido ativo
  F->>B: PATCH /api/orders/:id/cancel
  B->>DB: updateMany status != CANCELLED + estorno unico de estoque
  B-->>F: 200 OK CANCELLED
```
