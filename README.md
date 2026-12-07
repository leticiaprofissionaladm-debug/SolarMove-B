# SOLAR MOVE — Backend

**API REST · Node.js + NestJS + Prisma**

[![Backend](https://img.shields.io/badge/Backend-NestJS-4a252d?style=for-the-badge)](https://solarmove-b.onrender.com)
[![Database](https://img.shields.io/badge/Database-MySQL-c86d51?style=for-the-badge)](https://www.prisma.io/)
[![Deploy](https://img.shields.io/badge/Deploy-Render-3b5e4d?style=for-the-badge)](https://solarmove-b.onrender.com)

[**API publicada**](https://solarmove-b.onrender.com) · [**Documentação Swagger**](https://solarmove-b.onrender.com/api/docs) · [**Backend no GitHub**](https://github.com/leticiaprofissionaladm-debug/SolarMove-B) · [**Frontend no GitHub**](https://github.com/leticiaprofissionaladm-debug/SolarMove-F)

---

## Sobre o projeto

O **Solar Move Backend** é responsável pela lógica de negócio, persistência de dados e integração da plataforma Solar Move.

Desenvolvido com NestJS e Prisma, disponibiliza uma API REST para operações da loja, autenticação, gerenciamento de produtos, clientes, estoque e pedidos.

## Funcionalidades

- Cadastro e autenticação de clientes.
- Controle de acesso por perfil de usuário.
- Gerenciamento de produtos, categorias e imagens.
- Controle de estoque e inventário.
- Gerenciamento de carrinho e pedidos.
- Endereços e informações de entrega.
- Integração com Cloudinary para imagens.
- Envio de e-mails por configuração SMTP ou serviço de e-mail.
- Documentação da API com Swagger.

## Tecnologias

- **Node.js**
- **NestJS**
- **TypeScript**
- **Prisma ORM**
- **MySQL / TiDB Cloud**
- **JWT e Passport**
- **Cloudinary**
- **Swagger**

## Como executar localmente

### 1. Clone o repositório

```bash
git clone https://github.com/leticiaprofissionaladm-debug/SolarMove-B.git
cd SolarMove-B
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
PORT=3000
FRONTEND_URL=http://localhost:5173

DATABASE_URL="SUA_URL_DO_BANCO_DE_DADOS"

JWT_SECRET="SUA_CHAVE_SECRETA"

# Cloudinary
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""

# E-mail (opcional)
BREVO_API_KEY=""
BREVO_SENDER_EMAIL=""
BREVO_SENDER_NAME="Solar Move"

# SMTP alternativo (opcional)
MAIL_HOST=""
MAIL_PORT=587
MAIL_USER=""
MAIL_PASS=""
MAIL_FROM=""
```

Preencha as credenciais conforme os serviços utilizados. Não compartilhe o `.env` nem envie esse arquivo ao GitHub.

### 4. Gere o Prisma Client

```bash
npx prisma generate
```

### 5. Inicie o servidor

```bash
npm run start:dev
```

A API ficará disponível em:

`http://localhost:3000/api`

Documentação Swagger:

`http://localhost:3000/api/docs`

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run start:dev` | Inicia em modo desenvolvimento |
| `npm run start` | Inicia o NestJS |
| `npm run build` | Gera o Prisma Client e compila o projeto |
| `npm run start:prod` | Executa migrations e inicia em produção |
| `npx prisma generate` | Gera o Prisma Client |
| `npx prisma migrate deploy` | Aplica migrations pendentes |
| `npx prisma db seed` | Executa o seed configurado |

**Atenção:** migrations e seed devem ser executados somente após conferir o ambiente e o banco de dados de destino. Não execute comandos de alteração ou preenchimento no banco de produção sem verificar o impacto e garantir backup.

## Estrutura do projeto

```text
SolarMove-B/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── addresses/
│   ├── auth/
│   ├── carts/
│   ├── categories/
│   ├── finance/
│   ├── hero-looks/
│   ├── inventory/
│   ├── orders/
│   ├── products/
│   ├── shipping/
│   ├── users/
│   └── prisma/
├── .env.example
├── package.json
└── README.md
```

## Publicação

O backend está hospedado no Render.

- **Repositório:** `SolarMove-B`
- **Branch:** `main`
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm run start:prod`

Configure as variáveis de ambiente diretamente no painel do Render. Não coloque credenciais no código-fonte.

---

**Solar Move — Movimente-se com estilo.**
