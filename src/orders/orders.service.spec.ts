import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { OrderStatus, PaymentStatus, Prisma } from '@prisma/client';
import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { ShippingService } from '../shipping/shipping.service';

jest.mock('@nestjs/common', () => {
  function HttpExceptionMock(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown>,
    status: number,
  ) {
    this.message =
      typeof response === 'string' ? response : JSON.stringify(response);
    this.name = 'HttpException';
    this.status = status;
  }
  HttpExceptionMock.prototype = Object.create(Error.prototype);
  HttpExceptionMock.prototype.constructor = HttpExceptionMock;

  function BadRequestException(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown> = 'Bad Request',
  ) {
    HttpExceptionMock.call(this, response, 400);
    this.name = 'BadRequestException';
  }
  BadRequestException.prototype = Object.create(HttpExceptionMock.prototype);
  BadRequestException.prototype.constructor = BadRequestException;

  function NotFoundException(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown> = 'Not Found',
  ) {
    HttpExceptionMock.call(this, response, 404);
    this.name = 'NotFoundException';
  }
  NotFoundException.prototype = Object.create(HttpExceptionMock.prototype);
  NotFoundException.prototype.constructor = NotFoundException;

  return {
    Injectable: () => () => {},
    BadRequestException,
    NotFoundException,
  };
});

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: function PrismaServiceMock() {},
}));

jest.mock('../shipping/shipping.service', () => ({
  ShippingService: function ShippingServiceMock() {},
}));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (...args: any[]) => any;
const mockFn = () => jest.fn<AnyFn>();

describe('OrdersService (Etapa 4C - Fluxos Críticos)', () => {
  let service: OrdersService;

  const prismaMock = {
    order: {
      findUnique: mockFn(),
      findMany: mockFn(),
      updateMany: mockFn(),
      update: mockFn(),
      create: mockFn(),
      delete: mockFn(),
    },
    orderItem: {
      deleteMany: mockFn(),
    },
    $transaction: mockFn(),
  };

  const shippingServiceMock = {
    resolveSelectedOption: mockFn(),
  };

  let txMock: {
    user: { findUnique: ReturnType<typeof mockFn> };
    product: { findFirst: ReturnType<typeof mockFn> };
    inventory: {
      findUnique: ReturnType<typeof mockFn>;
      updateMany: ReturnType<typeof mockFn>;
      update: ReturnType<typeof mockFn>;
    };
    order: {
      create: ReturnType<typeof mockFn>;
      findUnique: ReturnType<typeof mockFn>;
      updateMany: ReturnType<typeof mockFn>;
    };
  };

  beforeEach(() => {
    jest.clearAllMocks();

    txMock = {
      user: { findUnique: mockFn() },
      product: { findFirst: mockFn() },
      inventory: {
        findUnique: mockFn(),
        updateMany: mockFn(),
        update: mockFn(),
      },
      order: {
        create: mockFn(),
        findUnique: mockFn(),
        updateMany: mockFn(),
      },
    };

    prismaMock.$transaction.mockImplementation(
      async (cb: (tx: typeof txMock) => unknown) => cb(txMock),
    );

    service = new OrdersService(
      prismaMock as unknown as PrismaService,
      shippingServiceMock as unknown as ShippingService,
    );
  });

  it('T09 - deve calcular frete no servidor e ignorar shipping enviado pelo cliente', async () => {
    shippingServiceMock.resolveSelectedOption.mockResolvedValue({
      price: 29.9,
      service: 'sedex',
    });

    txMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      active: true,
      name: 'Leticia Lima',
      email: 'leticia@example.com',
      phone: '21999999999',
    });

    txMock.product.findFirst.mockResolvedValue({
      id: 'prod-1',
      name: 'Top Move Fitness',
      price: new Prisma.Decimal(120),
      active: true,
    });

    txMock.inventory.findUnique.mockResolvedValue({
      id: 'inv-1',
      quantity: 5,
    });

    txMock.inventory.updateMany.mockResolvedValue({ count: 1 });

    txMock.order.create.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        id: 'order-1',
        code: data.code,
        subtotal: data.subtotal,
        shipping: data.shipping,
        total: data.total,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        items: [],
      }),
    );

    const result = await service.create(
      'user-1',
      {
        shipping: 0.01,
        shippingMethod: 'sedex',
        shippingAddress: { cep: '01310-100' },
        items: [{ productId: 'prod-1', quantity: 2, color: 'Verde', size: 'M' }],
      },
      'idem-key-t09',
    );

    expect(shippingServiceMock.resolveSelectedOption).toHaveBeenCalledWith(
      '01310-100',
      'sedex',
      [{ quantity: 2 }],
    );
    expect(result.subtotal).toEqual(new Prisma.Decimal(240));
    expect(result.shipping).toEqual(new Prisma.Decimal(29.9));
    expect(result.total).toEqual(new Prisma.Decimal(269.9));
  });

  it('Idempotência - deve retornar pedido existente sem abrir transação duplicada', async () => {
    const existing = {
      id: 'order-existing',
      code: 'SM-832FA1DB',
      items: [],
    };
    prismaMock.order.findUnique.mockResolvedValueOnce(existing);

    const res = await service.create(
      'user-1',
      { items: [{ productId: 'prod-1', quantity: 1 }] },
      'idem-key-123',
    );

    expect(res).toBe(existing);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('T10 - deve bloquear compra quando baixa condicional de estoque não atualiza (count !== 1)', async () => {
    txMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      active: true,
      name: 'Leticia Lima',
      email: 'leticia@example.com',
      phone: null,
    });
    txMock.product.findFirst.mockResolvedValue({
      id: 'prod-1',
      name: 'Top Move Fitness',
      price: new Prisma.Decimal(120),
      active: true,
    });
    txMock.inventory.findUnique.mockResolvedValue({
      id: 'inv-1',
      quantity: 1,
    });
    txMock.inventory.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.create(
        'user-1',
        {
          items: [{ productId: 'prod-1', quantity: 1, color: 'Verde', size: 'M' }],
        },
        'idem-key-t10',
      ),
    ).rejects.toThrow('Estoque insuficiente');
  });

  it('T08 - deve bloquear transição inválida de CANCELLED para CONFIRMED', async () => {
    txMock.order.findUnique.mockResolvedValueOnce({
      id: 'order-cancelado',
      status: OrderStatus.CANCELLED,
      items: [],
    });

    await expect(
      service.updateStatus('order-cancelado', OrderStatus.CONFIRMED),
    ).rejects.toThrow('Transição de status inválida');

    expect(txMock.order.updateMany).not.toHaveBeenCalled();
  });

  it('T11 - deve estornar estoque uma única vez ao cancelar pedido PENDING', async () => {
    txMock.order.findUnique
      .mockResolvedValueOnce({
        id: 'order-pending',
        status: OrderStatus.PENDING,
        items: [
          {
            id: 'item-1',
            productId: 'prod-1',
            variantId: 'inv-1',
            quantity: 2,
            color: 'Verde',
            size: 'M',
          },
        ],
      })
      .mockResolvedValueOnce({
        id: 'order-pending',
        status: OrderStatus.CANCELLED,
        items: [],
      });

    txMock.order.updateMany.mockResolvedValueOnce({ count: 1 });
    txMock.inventory.update.mockResolvedValueOnce({ id: 'inv-1', quantity: 3 });

    await service.updateStatus('order-pending', OrderStatus.CANCELLED);

    expect(txMock.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'order-pending', status: OrderStatus.PENDING },
      data: { status: OrderStatus.CANCELLED },
    });
    expect(txMock.inventory.update).toHaveBeenCalledTimes(1);
    expect(txMock.inventory.update).toHaveBeenCalledWith({
      where: { id: 'inv-1' },
      data: { quantity: { increment: 2 } },
    });
  });

  it('deve lançar erro ao buscar pedido inexistente no updateStatus', async () => {
    txMock.order.findUnique.mockResolvedValueOnce(null);

    await expect(
      service.updateStatus('nao-existe', OrderStatus.CONFIRMED),
    ).rejects.toThrow('Pedido não encontrado');
  });
});