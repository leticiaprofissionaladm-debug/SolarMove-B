import { randomUUID } from 'crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ShippingService } from '../shipping/shipping.service';

type ShippingMethod = 'motoboy' | 'sedex';

type CreateOrderItem = {
  productId: string;
  quantity: number;
  color?: string;
  size?: string;
  weightKg?: number;
};

type CreateOrderData = {
  items?: CreateOrderItem[];
  shippingMethod?: ShippingMethod;
  shipping?: number;
  cpf?: string;
  customerCpf?: string;
  shippingAddress?: Record<string, unknown>;
};

const ALLOWED_ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [
    OrderStatus.CONFIRMED,
    OrderStatus.PROCESSING,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.CONFIRMED]: [
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.PROCESSING]: [
    OrderStatus.SHIPPED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.SHIPPED]: [
    OrderStatus.DELIVERED,
  ],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shippingService: ShippingService,
  ) {}

  private extractCep(shippingAddress?: Record<string, unknown>): string | undefined {
    if (!shippingAddress || typeof shippingAddress !== 'object') return undefined;
    const raw = shippingAddress.cep ?? shippingAddress.zipCode;
    return typeof raw === 'string' || typeof raw === 'number'
      ? String(raw)
      : undefined;
  }

  private normalizeIdempotencyKey(rawKey?: string): string {
    if (!rawKey || typeof rawKey !== 'string') {
      throw new BadRequestException(
        'O cabeçalho Idempotency-Key é obrigatório para criar pedidos.',
      );
    }

    const trimmed = rawKey.trim();
    if (!trimmed) {
      throw new BadRequestException(
        'O cabeçalho Idempotency-Key não pode ser vazio.',
      );
    }

    if (trimmed.length > 128) {
      throw new BadRequestException(
        'Idempotency-Key deve ter no máximo 128 caracteres.',
      );
    }

    return trimmed;
  }

  async create(
    userId: string,
    data: CreateOrderData | undefined | null,
    rawIdempotencyKey?: string,
  ) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new BadRequestException(
        'O corpo da requisição deve ser um objeto JSON válido com itens do pedido.',
      );
    }

    const idempotencyKey = this.normalizeIdempotencyKey(rawIdempotencyKey);

    const existingOrder = await this.prisma.order.findUnique({
      where: {
        userId_idempotencyKey: {
          userId,
          idempotencyKey,
        },
      },
      include: {
        items: {
          include: {
            variant: true,
          },
        },
      },
    });

    if (existingOrder) {
      return existingOrder;
    }

    if (!Array.isArray(data.items) || data.items.length === 0) {
      throw new BadRequestException('O pedido precisa ter pelo menos um produto.');
    }

    if (
      data.items.some(
        item =>
          !item ||
          typeof item.productId !== 'string' ||
          !item.productId.trim() ||
          !Number.isInteger(item.quantity) ||
          item.quantity <= 0,
      )
    ) {
      throw new BadRequestException('Existem itens inválidos no pedido.');
    }

    const cep = this.extractCep(data.shippingAddress);
    let shippingDecimal = new Prisma.Decimal(0);

    if (cep) {
      const method: ShippingMethod = data.shippingMethod ?? 'sedex';
      try {
        const selectedShipping = await this.shippingService.resolveSelectedOption(
          cep,
          method,
          data.items.map(item => ({
            quantity: item.quantity,
          })),
        );
        shippingDecimal = new Prisma.Decimal(selectedShipping.price);
      } catch (error) {
        if (
          error instanceof BadRequestException ||
          error instanceof NotFoundException
        ) {
          throw error;
        }
        throw new BadRequestException(
          'Não foi possível calcular o frete para o CEP informado.',
        );
      }
    } else if (data.shippingMethod) {
      throw new BadRequestException(
        'Informe um CEP válido para calcular a modalidade de frete.',
      );
    }

    try {
      return await this.prisma.$transaction(async tx => {
        const user = await tx.user.findUnique({
          where: { id: userId },
        });

        if (!user || !user.active) {
          throw new NotFoundException('Cliente não encontrado ou inativo.');
        }

        let subtotalDecimal = new Prisma.Decimal(0);

        const orderItems: {
          productId: string;
          variantId: string;
          name: string;
          price: Prisma.Decimal;
          quantity: number;
          color: string | null;
          size: string | null;
        }[] = [];

        for (const item of data.items!) {
          const product = await tx.product.findFirst({
            where: {
              id: item.productId,
              active: true,
            },
          });

          if (!product) {
            throw new NotFoundException(
              `Produto não encontrado: ${item.productId}`,
            );
          }

          const inventory = await tx.inventory.findUnique({
            where: {
              productId_color_size: {
                productId: item.productId,
                color: item.color ?? '',
                size: item.size ?? '',
              },
            },
          });

          if (!inventory || inventory.quantity < item.quantity) {
            throw new BadRequestException(
              `Estoque insuficiente para ${product.name}.`,
            );
          }

          const updated = await tx.inventory.updateMany({
            where: {
              id: inventory.id,
              quantity: { gte: item.quantity },
            },
            data: {
              quantity: { decrement: item.quantity },
            },
          });

          if (updated.count !== 1) {
            throw new BadRequestException(
              `Estoque insuficiente para ${product.name}.`,
            );
          }

          const itemTotal = product.price.mul(item.quantity);
          subtotalDecimal = subtotalDecimal.add(itemTotal);

          orderItems.push({
            productId: product.id,
            variantId: inventory.id,
            name: product.name,
            price: product.price,
            quantity: item.quantity,
            color: item.color ?? null,
            size: item.size ?? null,
          });
        }

        const totalDecimal = subtotalDecimal.add(shippingDecimal);

        const addrCpf =
          typeof data.shippingAddress?.cpf === 'string'
            ? data.shippingAddress.cpf
            : undefined;

        const rawCpf = data.customerCpf ?? data.cpf ?? addrCpf;
        const cleanCpf = rawCpf ? rawCpf.replace(/\D/g, '').slice(0, 11) : null;

        return tx.order.create({
          data: {
            code: `SM-${randomUUID().slice(0, 8).toUpperCase()}`,
            idempotencyKey,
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
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          const raceOrder = await this.prisma.order.findUnique({
            where: {
              userId_idempotencyKey: {
                userId,
                idempotencyKey,
              },
            },
            include: {
              items: {
                include: {
                  variant: true,
                },
              },
            },
          });

          if (raceOrder) {
            return raceOrder;
          }
        }

        if (error.code === 'P2000') {
          throw new BadRequestException(
            'Um dos campos informados excede o tamanho máximo permitido.',
          );
        }

        if (error.code === 'P2025') {
          throw new NotFoundException(
            'Registro relacionado não encontrado para concluir o pedido.',
          );
        }
      }

      throw error;
    }
  }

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
    });
  }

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
    });
  }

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
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado.');
    }

    if (!isAdmin && order.userId !== userId) {
      throw new ForbiddenException('Você não tem acesso a este pedido.');
    }

    return order;
  }

  async updateStatus(id: string, status: OrderStatus) {
    if (!Object.values(OrderStatus).includes(status)) {
      throw new BadRequestException('Status de pedido inválido.');
    }

    return this.prisma.$transaction(async tx => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!order) {
        throw new NotFoundException('Pedido não encontrado.');
      }

      if (order.status === status) {
        return tx.order.findUnique({
          where: { id },
          include: {
            items: {
              include: {
                variant: true,
              },
            },
          },
        });
      }

      const allowedNext = ALLOWED_ORDER_STATUS_TRANSITIONS[order.status] ?? [];
      if (!allowedNext.includes(status)) {
        throw new BadRequestException(
          `Transição de status inválida de ${order.status} para ${status}.`,
        );
      }

      const updatedOrder = await tx.order.updateMany({
        where: {
          id,
          status: order.status,
        },
        data: { status },
      });

      if (updatedOrder.count !== 1) {
        throw new BadRequestException(
          'O status do pedido foi alterado por outra operação simultânea. Tente novamente.',
        );
      }

      if (status === OrderStatus.CANCELLED) {
        for (const item of order.items) {
          if (item.variantId) {
            await tx.inventory.update({
              where: { id: item.variantId },
              data: {
                quantity: { increment: item.quantity },
              },
            });
          } else {
            if (!item.color || !item.size) {
              throw new BadRequestException(
                'Não foi possível identificar a variação para devolver o estoque.',
              );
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
            });
          }
        }
      }

      return tx.order.findUnique({
        where: { id },
        include: {
          items: {
            include: {
              variant: true,
            },
          },
        },
      });
    });
  }

  async updatePaymentStatus(id: string, status: PaymentStatus) {
    if (!Object.values(PaymentStatus).includes(status)) {
      throw new BadRequestException('Status de pagamento inválido.');
    }

    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado.');
    }

    if (order.status === OrderStatus.CANCELLED && status === PaymentStatus.PAID) {
      throw new BadRequestException(
        'Não é possível marcar como pago um pedido cancelado.',
      );
    }

    return this.prisma.order.update({
      where: { id },
      data: { paymentStatus: status },
    });
  }

  async remove(id: string) {
    return this.prisma.$transaction(async tx => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!order) {
        throw new NotFoundException('Pedido não encontrado.');
      }

      if (order.status !== OrderStatus.CANCELLED) {
        for (const item of order.items) {
          if (item.variantId) {
            await tx.inventory.updateMany({
              where: { id: item.variantId },
              data: {
                quantity: { increment: item.quantity },
              },
            });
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
            });
          }
        }
      }

      await tx.orderItem.deleteMany({
        where: { orderId: id },
      });

      return tx.order.delete({
        where: { id },
      });
    });
  }
}