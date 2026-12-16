<p align="center">
  <img src="https://raw.githubusercontent.com/leticiaprofissionaladm-debug/SolarMove-F/main/public/logo.webp" alt="Logo Solar Move" width="160" />
</p>

<h1 align="center">SolarMove-B — API RESTful E-commerce Solar Move</h1>

<p align="center">
  <strong>API modular em NestJS + TypeScript + Prisma ORM + MySQL</strong><br />
  <a href="https://solarmove-b.onrender.com/api/docs">Swagger API</a> ·
  <a href="https://solarmove-f.onrender.com">Frontend Online</a> ·
  <a href="https://github.com/leticiaprofissionaladm-debug/SolarMove-B">Backend no GitHub</a> ·
  <a href="https://github.com/leticiaprofissionaladm-debug/SolarMove-F">Frontend no GitHub</a>
</p>

---

Visão Geral e Links

Produção (Render): https://solarmove-b.onrender.com

Documentação Interativa Swagger (/api/docs): https://solarmove-b.onrender.com/api/docs

Especificação OpenAPI JSON (/api/docs-json): https://solarmove-b.onrender.com/api/docs-json

Frontend em Produção: https://solarmove-f.onrender.com

Repositório Frontend (SolarMove-F): https://github.com/leticiaprofissionaladm-debug/SolarMove-F.git

Repositório Backend (SolarMove-B): https://github.com/leticiaprofissionaladm-debug/SolarMove-B.git

1. Ambiente, Ferramentas e Versões

Item

Especificação / Versão

Node.js

v22.19.0

npm

11.6.0

Git

2.41.0.windows.3

Framework Backend

NestJS (11.x) em TypeScript (5.x)

ORM & Cliente

Prisma ORM e Prisma Client v6.19.3

Banco de Dados

MySQL local (solarmove_teste) em testes e MySQL / TiDB Cloud em produção

Hospedagem & Mídia

Render (API e Frontend) e Cloudinary (res.cloudinary.com)

IDE & Ferramentas

Visual Studio Code, GitHub, Swagger UI, Prisma Studio, Lighthouse

2. Todas as Instalações Necessárias e Utilizadas no Projeto

2.1. Pré-requisitos de Sistema e Conta

Node.js (>= 20 / v22.19.0 recomendado) e npm (11.6.0).

Git configurado com acesso ao GitHub.

Instância MySQL local (ex.: XAMPP / MySQL em localhost:3306) para desenvolvimento e testes locais, além de conexão SSL/TLS para o ambiente de produção.

Conta no Cloudinary (para upload e otimização de imagens de produtos, looks e avaliações).

Conta no Render (para deploy contínuo a partir da branch principal após aprovação).

2.2. Dependências de Produção (dependencies) do Backend

Núcleo NestJS e HTTP: @nestjs/core, @nestjs/common, @nestjs/platform-express, @nestjs/config, reflect-metadata, rxjs

Banco de Dados: @prisma/client (6.19.3)

Autenticação e Autorização: @nestjs/jwt, @nestjs/passport, passport, passport-jwt, bcryptjs

Segurança HTTP e Rate Limiting: helmet, @nestjs/throttler

Validação de DTOs: class-validator, class-transformer

Documentação OpenAPI / Swagger: @nestjs/swagger, swagger-ui-express

Upload e Mídia: cloudinary, multer

2.3. Dependências de Desenvolvimento e Testes (devDependencies) do Backend

CLI, Build e Teste NestJS: @nestjs/cli, @nestjs/schematics, @nestjs/testing, typescript, ts-node, tsconfig-paths

Prisma CLI e Seed: prisma (6.19.3)

Testes Automatizados: jest, ts-jest, @types/jest, supertest, @types/supertest

Tipagens e Qualidade: @types/node, @types/express, @types/bcryptjs, @types/passport-jwt, @types/multer, eslint, prettier

2.4. Dependências Utilizadas no Ecossistema Frontend (SolarMove-F)

Para rodar e manter o projeto Full Stack completo, o frontend utiliza:

Runtime e UI: react, react-dom, lucide-react (e integração com VLibras e ViaCEP)

Build, Linguagem e Lint: vite, @vitejs/plugin-react, typescript, @types/react, @types/react-dom, oxlint / eslint

3. Instalação e Execução Passo a Passo

Passo 1 — Clonar e instalar dependências com npm ci

git clone https://github.com/leticiaprofissionaladm-debug/SolarMove-B.git
cd SolarMove-B
npm ci



Passo 2 — Configurar o banco local e o arquivo .env

Inicie o MySQL local e crie o banco de testes solarmove_teste. Configure o .env local (sem commitar segredos reais):

DATABASE_URL="mysql://root:@localhost:3306/solarmove_teste"
PORT=3000



Nunca utilize o banco de produção para testes destrutivos e não exponha credenciais ou tokens em arquivos versionados ou capturas de tela.

Passo 3 — Validar schema, aplicar migrations, popular seed e iniciar a API

npx prisma validate
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run start:dev



API / Swagger: http://localhost:3000/api/docs

Endpoint de Produtos: http://localhost:3000/api/products

Para inspecionar os registros localmente em outro terminal:

npx prisma studio



Prisma Studio: http://localhost:5555

Passo 4 — Build e testes automatizados

Para compilar o projeto:

npm run build



Para executar a suíte de testes com cobertura:

npm test -- --coverage --runInBand

