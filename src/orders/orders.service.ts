import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import {
  OrderStatus,
  PaymentStatus,
  Prisma,
} from '@prisma/client'

import { randomUUID } from 'crypto'
import { PrismaService } from '../prisma/prisma.service'
import { ShippingService } from '../shipping/shipping.service'

type ShippingMethod = 'motoboy' | 'sedex'

type CreateOrderItem = {
  productId: string
  quantity: number
  color?: string
  size?: string
  weightKg?: number
}

type CreateOrderData = {
  items: CreateOrderItem[]
  shippingMethod?: ShippingMethod
  shipping?: number
  cpf?: string
  customerCpf?: string
  shippingAddress?: Record<string, unknown>
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shippingService: ShippingService,
  ) {}

  private extractCep(shippingAddress?: Record<string, unknown>): string | undefined {
    if (!shippingAddress) return undefined
    const raw = shippingAddress.cep ?? shippingAddress.zipCode
    return typeof raw === 'string' || typeof raw === 'number'
      ? String(raw)
      : undefined
  }

  // Criar pedido, validar/travar frete no servidor e descontar estoque em uma transação
  async create(userId: string, data: CreateOrderData) {
    if (!data.items?.length) {
      throw new BadRequestException('O pedido precisa ter pelo menos um produto.')
    }

    if (
      data.items.some(
        item =>
          !item.productId ||
          !Number.isInteger(item.quantity) ||
          item.quantity <= 0
      )
    ) {
      throw new BadRequestException('Existem itens inválidos no pedido.')
    }

    const cep = this.extractCep(data.shippingAddress)
    let shippingDecimal = new Prisma.Decimal(0)

    if (cep) {
      const method: ShippingMethod = data.shippingMethod ?? 'sedex'
      const selectedShipping = await this.shippingService.resolveSelectedOption(
        cep,
        method,
        data.items.map(item => ({
          quantity: item.quantity,
          weightKg: item.weightKg,
        })),
      )
      shippingDecimal = new Prisma.Decimal(selectedShipping.price)
    } else if (data.shipping !== undefined) {
      const fallbackShipping = Number(data.shipping)
      if (!Number.isFinite(fallbackShipping) || fallbackShipping < 0) {
        throw new BadRequestException('Valor de frete inválido.')
      }
      shippingDecimal = new Prisma.Decimal(fallbackShipping)
    }

    return this.prisma.$transaction(async tx => {
      const user = await tx.user.findUnique({
        where: { id: userId },
      })

      if (!user || !user.active) {
        throw new NotFoundException('Cliente não encontrado ou inativo.')
      }

      let subtotalDecimal = new Prisma.Decimal(0)

      const orderItems: {
        productId: string
        variantId: string
        name: string
        price: Prisma.Decimal
        quantity: number
        color: string | null
        size: string | null
      }[] = []

      for (const item of data.items) {
        const product = await tx.product.findFirst({
          where: {
            id: item.productId,
            active: true,
          },
        })

        if (!product) {
          throw new NotFoundException(
            `Produto não encontrado: ${item.productId}`
          )
        }

        const inventory = await tx.inventory.findUnique({
          where: {
            productId_color_size: {
              productId: item.productId,
              color: item.color ?? '',
              size: item.size ?? '',
            },
          },
        })

        if (!inventory || inventory.quantity < item.quantity) {
          throw new BadRequestException(
            `Estoque insuficiente para ${product.name}.`
          )
        }

        const updated = await tx.inventory.updateMany({
          where: {
            id: inventory.id,
            quantity: { gte: item.quantity },
          },
          data: {
            quantity: { decrement: item.quantity },
          },
        })

        if (updated.count !== 1) {
          throw new BadRequestException(
            `Estoque insuficiente para ${product.name}.`
          )
        }

        const itemTotal = product.price.mul(item.quantity)
        subtotalDecimal = subtotalDecimal.add(itemTotal)

        orderItems.push({
          productId: product.id,
          variantId: inventory.id,
          name: product.name,
          price: product.price,
          quantity: item.quantity,
          color: item.color ?? null,
          size: item.size ?? null,
        })
      }

      const totalDecimal = subtotalDecimal.add(shippingDecimal)

      const addrCpf =
        typeof data.shippingAddress?.cpf === 'string'
          ? data.shippingAddress.cpf
          : undefined

      const rawCpf = data.customerCpf ?? data.cpf ?? addrCpf
      const cleanCpf = rawCpf ? rawCpf.replace(/\D/g, '').slice(0, 11) : null

      return tx.order.create({
        data: {
          code: `SM-${randomUUID().slice(0, 8).toUpperCase()}`,
          userId: user.id,
          status: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          subtotal: subtotalDecimal,
          shipping: shippingDecimal,
          total: totalDecimal,
          customerName: user.name,
          customerEmail: user.email,
          customerPhone: user.phone,
          customerCpf: cleanCpf || null,
          shippingAddress: data.shippingAddress
            ? (data.shippingAddress as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          items: {
            create: orderItems,
          },
        },
        include: {
          items: {
            include: {
              variant: true,
            },
          },
        },
      })
    })
  }

  // Cliente consulta somente seus próprios pedidos
  async findMine(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            variant: true,
            product: {
              include: {
                images: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })
  }

  // Administrador consulta todos os pedidos
  async findAll() {
    return this.prisma.order.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        items: {
          include: {
            variant: true,
            product: {
              include: {
                images: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })
  }

  // Buscar pedido específico
  async findOne(id: string, userId: string, isAdmin: boolean) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            variant: true,
          },
        },
      },
    })

    if (!order) {
      throw new NotFoundException('Pedido não encontrado.')
    }

    if (!isAdmin && order.userId !== userId) {
      throw new ForbiddenException('Você não tem acesso a este pedido.')
    }

    return order
  }

  // Atualizar status e devolver estoque quando cancelar
  async updateStatus(id: string, status: OrderStatus) {
    if (!Object.values(OrderStatus).includes(status)) {
      throw new BadRequestException('Status de pedido inválido.')
    }

    return this.prisma.$transaction(async tx => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      })

      if (!order) {
        throw new NotFoundException('Pedido não encontrado.')
      }

      if (
        order.status === OrderStatus.CANCELLED &&
        status !== OrderStatus.CANCELLED
      ) {
        throw new BadRequestException(
          'Um pedido cancelado não pode ser reaberto por esta operação.'
        )
      }

      if (
        status === OrderStatus.CANCELLED &&
        order.status !== OrderStatus.CANCELLED
      ) {
        for (const item of order.items) {
          if (item.variantId) {
            await tx.inventory.update({
              where: { id: item.variantId },
              data: {
                quantity: { increment: item.quantity },
              },
            })
          } else {
            if (!item.color || !item.size) {
              throw new BadRequestException(
                'Não foi possível identificar a variação para devolver o estoque.'
              )
            }

            await tx.inventory.update({
              where: {
                productId_color_size: {
                  productId: item.productId,
                  color: item.color,
                  size: item.size,
                },
              },
              data: {
                quantity: { increment: item.quantity },
              },
            })
          }
        }
      }

      return tx.order.update({
        where: { id },
        data: { status },
        include: {
          items: {
            include: {
              variant: true,
            },
          },
        },
      })
    })
  }

  // Atualizar situação do pagamento
  async updatePaymentStatus(id: string, status: PaymentStatus) {
    if (!Object.values(PaymentStatus).includes(status)) {
      throw new BadRequestException('Status de pagamento inválido.')
    }

    const order = await this.prisma.order.findUnique({
      where: { id },
    })

    if (!order) {
      throw new NotFoundException('Pedido não encontrado.')
    }

    if (order.status === OrderStatus.CANCELLED && status === PaymentStatus.PAID) {
      throw new BadRequestException(
        'Não é possível marcar como pago um pedido cancelado.'
      )
    }

    return this.prisma.order.update({
      where: { id },
      data: { paymentStatus: status },
    })
  }

  // Excluir pedido (administrador)
  async remove(id: string) {
    return this.prisma.$transaction(async tx => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      })

      if (!order) {
        throw new NotFoundException('Pedido não encontrado.')
      }

      if (order.status !== OrderStatus.CANCELLED) {
        for (const item of order.items) {
          if (item.variantId) {
            await tx.inventory.updateMany({
              where: { id: item.variantId },
              data: {
                quantity: { increment: item.quantity },
              },
            })
          } else if (item.color && item.size) {
            await tx.inventory.updateMany({
              where: {
                productId: item.productId,
                color: item.color,
                size: item.size,
              },
              data: {
                quantity: { increment: item.quantity },
              },
            })
          }
        }
      }

      await tx.orderItem.deleteMany({
        where: { orderId: id },
      })

      return tx.order.delete({
        where: { id },
      })
    })
  }
}