<p align="center">
  <img src="../SolarMove-F/public/logo.jpg" alt="Logo SolarMove" width="160" />
</p>

<h1 align="center">SolarMove-B — API RESTful E-commerce SolarMove</h1>

<p align="center">
  API modular em <strong>NestJS</strong>, <strong>TypeScript</strong>, <strong>Prisma ORM</strong> e <strong>MySQL (TiDB Cloud)</strong> para o e-commerce de moda fitness feminina <strong>SolarMove</strong>.<br />
 
</p>

---

## Visão Geral e Links

* **Produção (Render):** `https://solarmove-b.onrender.com`
* **Documentação Interativa Swagger (`/api/docs`):** `https://solarmove-b.onrender.com/api/docs`
* **Especificação OpenAPI JSON (`/api/docs-json`):** `https://solarmove-b.onrender.com/api/docs-json`
* **Frontend em Produção:** `https://solarmove-f.onrender.com`
* **Repositório Frontend (`SolarMove-F`):** `https://github.com/leticiaprofissionaladm-debug/SolarMove-F.git`
* **Repositório Backend (`SolarMove-B`):** `https://github.com/leticiaprofissionaladm-debug/SolarMove-B.git`

---

## 1. Ambiente, Ferramentas e Versões

| Item | Especificação / Versão |
| :--- | :--- |
| **Node.js** | `v22.19.0` (testado também em `v22.24.0`) |
| **npm** | `11.6.0` |
| **Git** | `2.41.0.windows.3` |
| **Framework Backend** | NestJS (`11.x`) em TypeScript (`5.x`) |
| **ORM & Cliente** | Prisma ORM e Prisma Client `v6.19.3` |
| **Banco de Dados** | MySQL / TiDB Cloud (`gateway01.sa-east-1.prod.aws.tidbcloud.com:4000`, schema `test`) |
| **Hospedagem & Mídia** | Render (API e Frontend) e Cloudinary (`res.cloudinary.com`) |
| **IDE & Ferramentas** | Visual Studio Code, GitHub, Postman/Swagger UI, Lighthouse |

---

## 2. Todas as Instalações Necessárias e Utilizadas no Projeto

### 2.1. Pré-requisitos de Sistema e Conta
* **Node.js** (`>= 20` / `v22.19.0` recomendado) e **npm** (`11.6.0`).
* **Git** configurado com acesso ao GitHub.
* **Instância MySQL ou cluster TiDB Cloud** com conexão SSL/TLS.
* **Conta no Cloudinary** (para upload e hospedagem de imagens de produtos, looks e avaliações).
* **Conta no Render** (para deploy contínuo a partir da branch `main`).

### 2.2. Dependências de Produção (`dependencies`) do Backend
* **Núcleo NestJS e HTTP:** `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/config`, `reflect-metadata`, `rxjs`
* **Banco de Dados:** `@prisma/client` (`6.19.3`)
* **Autenticação e Autorização:** `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `bcryptjs`
* **Segurança HTTP e Rate Limiting:** `helmet`, `@nestjs/throttler`
* **Validação de DTOs:** `class-validator`, `class-transformer`
* **Documentação OpenAPI / Swagger:** `@nestjs/swagger`, `swagger-ui-express`
* **Upload e Mídia:** `cloudinary`, `multer`

### 2.3. Dependências de Desenvolvimento e Testes (`devDependencies`) do Backend
* **CLI, Build e Teste NestJS:** `@nestjs/cli`, `@nestjs/schematics`, `@nestjs/testing`, `typescript`, `ts-node`, `tsconfig-paths`
* **Prisma CLI e Seed:** `prisma` (`6.19.3`)
* **Testes Automatizados:** `jest`, `ts-jest`, `@types/jest`, `supertest`, `@types/supertest`
* **Tipagens e Qualidade:** `@types/node`, `@types/express`, `@types/bcryptjs`, `@types/passport-jwt`, `@types/multer`, `eslint`, `prettier`

### 2.4. Dependências Utilizadas no Ecossistema Frontend (`SolarMove-F`)
Para rodar e manter o projeto Full Stack completo, o frontend utiliza:
* **Runtime e UI:** `react`, `react-dom`, `lucide-react` (e integração com **VLibras** e **ViaCEP**)
* **Build, Linguagem e Lint:** `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `oxlint` / `eslint`

---

## 3. Instalação e Execução Passo a Passo

### Passo 1 — Clonar e instalar dependências com `npm ci`
```bash
git clone [https://github.com/leticiaprofissionaladm-debug/SolarMove-B.git](https://github.com/leticiaprofissionaladm-debug/SolarMove-B.git)
cd SolarMove-B
npm ci
