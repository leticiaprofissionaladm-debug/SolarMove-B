
import {
    BadRequestException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common'
  
  import { PrismaService } from '../prisma/prisma.service'
  
  type CartItemData = {
    productId: string
    quantity: number
    color: string
    size: string
  }
  
  @Injectable()
  export class CartService {
    constructor(private readonly prisma: PrismaService) {}
  
    // Buscar carrinho do cliente
    async findMine(userId: string) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      })
  
      if (!user || !user.active) {
        throw new NotFoundException('Cliente não encontrado.')
      }
  
      const cart = await this.prisma.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: {
                    orderBy: { position: 'asc' },
                  },
                  colors: true,
                  inventories: true,
                },
              },
            },
          },
        },
      })
  
      return cart ?? {
        id: null,
        userId,
        items: [],
      }
    }
  
    // Adicionar ou atualizar item
    async addItem(userId: string, data: CartItemData) {
      if (
        !data.productId ||
        !data.color?.trim() ||
        !data.size?.trim() ||
        !Number.isInteger(data.quantity) ||
        data.quantity <= 0
      ) {
        throw new BadRequestException('Dados do produto inválidos.')
      }
  
      return this.prisma.$transaction(async tx => {
        const product = await tx.product.findFirst({
          where: {
            id: data.productId,
            active: true,
          },
        })
  
        if (!product) {
          throw new NotFoundException('Produto não encontrado.')
        }
  
        const inventory = await tx.inventory.findUnique({
          where: {
            productId_color_size: {
              productId: data.productId,
              color: data.color,
              size: data.size,
            },
          },
        })
  
        if (!inventory || inventory.quantity < data.quantity) {
          throw new BadRequestException('Estoque insuficiente.')
        }
  
        const cart = await tx.cart.upsert({
          where: { userId },
          create: { userId },
          update: {},
        })
  
        const existing = await tx.cartItem.findUnique({
          where: {
            cartId_productId_color_size: {
              cartId: cart.id,
              productId: data.productId,
              color: data.color,
              size: data.size,
            },
          },
        })
  
        const newQuantity = (existing?.quantity ?? 0) + data.quantity
  
        if (newQuantity > inventory.quantity) {
          throw new BadRequestException(
            `Estoque disponível: ${inventory.quantity} unidade(s).`,
          )
        }
  
        return tx.cartItem.upsert({
          where: {
            cartId_productId_color_size: {
              cartId: cart.id,
              productId: data.productId,
              color: data.color,
              size: data.size,
            },
          },
          create: {
            cartId: cart.id,
            productId: data.productId,
            quantity: data.quantity,
            color: data.color,
            size: data.size,
          },
          update: {
            quantity: newQuantity,
          },
        })
      })
    }
  
    // Definir quantidade de um item
    async updateItem(
      userId: string,
      itemId: string,
      quantity: number,
    ) {
      if (!Number.isInteger(quantity) || quantity < 0) {
        throw new BadRequestException('Quantidade inválida.')
      }
  
      return this.prisma.$transaction(async tx => {
        const cart = await tx.cart.findUnique({
          where: { userId },
        })
  
        if (!cart) {
          throw new NotFoundException('Carrinho não encontrado.')
        }
  
        const item = await tx.cartItem.findFirst({
          where: {
            id: itemId,
            cartId: cart.id,
          },
          include: {
            product: true,
          },
        })
  
        if (!item) {
          throw new NotFoundException('Item não encontrado no carrinho.')
        }
  
        if (quantity === 0) {
          await tx.cartItem.delete({
            where: { id: itemId },
          })
  
          return { message: 'Item removido do carrinho.' }
        }
  
        const inventory = await tx.inventory.findUnique({
          where: {
            productId_color_size: {
              productId: item.productId,
              color: item.color,
              size: item.size,
            },
          },
        })
  
        if (!inventory || quantity > inventory.quantity) {
          throw new BadRequestException(
            `Estoque disponível: ${inventory?.quantity ?? 0} unidade(s).`,
          )
        }
  
        return tx.cartItem.update({
          where: { id: itemId },
          data: { quantity },
        })
      })
    }
  
    // Remover um item
    async removeItem(userId: string, itemId: string) {
      const cart = await this.prisma.cart.findUnique({
        where: { userId },
      })
  
      if (!cart) {
        throw new NotFoundException('Carrinho não encontrado.')
      }
  
      const item = await this.prisma.cartItem.findFirst({
        where: {
          id: itemId,
          cartId: cart.id,
        },
      })
  
      if (!item) {
        throw new NotFoundException('Item não encontrado no carrinho.')
      }
  
      await this.prisma.cartItem.delete({
        where: { id: itemId },
      })
  
      return { message: 'Item removido com sucesso.' }
    }
  
    // Esvaziar carrinho
    async clear(userId: string) {
      const cart = await this.prisma.cart.findUnique({
        where: { userId },
      })
  
      if (!cart) {
        return { message: 'Carrinho já está vazio.' }
      }
  
      await this.prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      })
  
      return { message: 'Carrinho esvaziado com sucesso.' }
    }
  }
  