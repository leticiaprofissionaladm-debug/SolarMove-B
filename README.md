# SOLAR MOVE — Backend

**API REST · Node.js + NestJS + Prisma**

[![Backend](https://img.shields.io/badge/Backend-NestJS-4a252d?style=for-the-badge)](https://solarmove-b.onrender.com)
[![Database](https://img.shields.io/badge/Database-MySQL-c86d51?style=for-the-badge)](https://www.prisma.io/)
[![Deploy](https://img.shields.io/badge/Deploy-Render-3b5e4d?style=for-the-badge)](https://solarmove-b.onrender.com)

[**API publicada**](https://solarmove-b.onrender.com) · [**Documentação Swagger**](https://solarmove-b.onrender.com/api/docs) · [**Backend no GitHub**](https://github.com/leticiaprofissionaladm-debug/SolarMove-B) · [**Frontend no GitHub**](https://github.com/leticiaprofissionaladm-debug/SolarMove-F)

---

## Sobre o projeto

O **Solar Move Backend** é responsável pela lógica de negócio, persistência de dados e integração da plataforma Solar Move.

Desenvolvido com **NestJS** e **Prisma**, disponibiliza uma API REST para operações da loja, autenticação, gerenciamento de produtos e variantes, estoque transacional, carrinho, pedidos, avaliações e lançamentos financeiros.

## Funcionalidades e regras de negócio

- **Autenticação e perfis:** cadastro e login de clientes com JWT/Passport e controle de acesso por perfil.
- **Produtos e variantes (`SKU`):** criação e atualização de produtos com suporte a variantes e geração/validação de `sku` único no inventário.
- **Carrinho e pedidos transacionais:** vínculo de `variantId` nos itens de carrinho (`CartItem`) e pedido (`OrderItem`), validação de estoque por variante e cálculos monetários com precisão decimal.
- **Devolução de estoque:** reposição automática das unidades para a variante correspondente ao cancelar ou excluir pedidos.
- **Avaliações de produtos:** registro de avaliações por usuário (`userId`) com prevenção de duplicidade para o mesmo produto.
- **Módulo financeiro:** suporte a `orderId` opcional com validação da existência do pedido (`404` quando inexistente).
- **Seed idempotente:** execução segura sem duplicação de dados base e sem produtos mockados fixos para cadastro via front-end.
- **Mídia, entrega e notificações:** gestão de endereços, cálculo de frete, upload de imagens via Cloudinary e envio de e-mails por Brevo ou SMTP.
- **Documentação interativa:** endpoints documentados em Swagger (`/api/docs`).

## Tecnologias

- **Node.js**
- **NestJS**
- **TypeScript**
- **Prisma ORM (v6.19.3)**
- **MySQL / TiDB Cloud**
- **JWT e Passport**
- **Cloudinary**
- **Swagger**

## Como executar localmente

### 1. Clone o repositório

