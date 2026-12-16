Diagramas Tecnicos - SolarMove-B

Arquitetura Geral

flowchart LR
  Cliente[SolarMove-F React/Vite] -->|HTTPS REST + JWT + Idempotency-Key| API[SolarMove-B NestJS /api]
  API --> Prisma[Prisma ORM v6.19.3]
  Prisma --> DB[(MySQL Local / Remoto)]
  API --> Cloud[Cloudinary Media]


DER (13 Modelos - Prisma Schema)

erDiagram
    User ||--o{ Address : has
    User ||--o{ Order : places
    User ||--o| Cart : owns
    User ||--o{ ProductReview : writes

    Category ||--o{ Product : contains

    Product ||--o{ ProductImage : has
    Product ||--o{ ProductColor : has
    Product ||--o{ Inventory : has
    Product ||--o{ ProductReview : receives
    Product ||--o{ OrderItem : referenced_in
    Product ||--o{ CartItem : referenced_in

    Inventory ||--o{ CartItem : variant
    Inventory ||--o{ OrderItem : variant

    Cart ||--o{ CartItem : contains
    Order ||--o{ OrderItem : contains
    Order ||--o{ FinancialEntry : generates


Sequencia de Pedido e Cancelamento

sequenceDiagram
  participant U as Cliente
  participant F as Frontend
  participant B as Backend NestJS
  participant DB as MySQL

  U->>F: Finaliza compra
  F->>B: POST /api/orders (Idempotency-Key)
  B->>DB: Verifica chave de idempotencia do usuario
  alt Pedido ja existente para a chave
    DB-->>B: Pedido existente
    B-->>F: 200/201 Pedido sem duplicacao
  else Novo pedido
    B->>DB: Transacao valida estoque, cria Order/OrderItem e baixa Inventory
    DB-->>B: Pedido criado (PENDING)
    B-->>F: 201 Created
  end

  U->>F: Cancela pedido ativo
  F->>B: PATCH /api/orders/:id/cancel
  B->>DB: Transacao valida status cancelavel, marca CANCELLED e estorna Inventory uma vez
  alt Primeiro cancelamento valido
    DB-->>B: Pedido atualizado para CANCELLED
    B-->>F: 200 OK CANCELLED
  else Pedido ja cancelado ou invalido
    B-->>F: 400 Bad Request (sem novo estorno)
  end
