import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { CartService } from './carts.service';
import { PrismaService } from '../prisma/prisma.service';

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

  function Injectable() {
    return () => {};
  }

  return {
    Injectable,
    BadRequestException,
    NotFoundException,
  };
});

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: function PrismaServiceMock() {},
}));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (...args: any[]) => any;
const mockFn = () => jest.fn<AnyFn>();

describe('CartService (Fluxos Críticos do Carrinho)', () => {
  let service: CartService;

  const prismaMock = {
    user: {
      findUnique: mockFn(),
    },
    cart: {
      findUnique: mockFn(),
    },
    cartItem: {
      findFirst: mockFn(),
      delete: mockFn(),
      deleteMany: mockFn(),
    },
    $transaction: mockFn(),
  };

  let txMock: {
    product: { findFirst: ReturnType<typeof mockFn> };
    inventory: { findUnique: ReturnType<typeof mockFn> };
    cart: { upsert: ReturnType<typeof mockFn>; findUnique: ReturnType<typeof mockFn> };
    cartItem: {
      findUnique: ReturnType<typeof mockFn>;
      findFirst: ReturnType<typeof mockFn>;
      upsert: ReturnType<typeof mockFn>;
      update: ReturnType<typeof mockFn>;
      delete: ReturnType<typeof mockFn>;
    };
  };

  beforeEach(() => {
    jest.clearAllMocks();

    txMock = {
      product: { findFirst: mockFn() },
      inventory: { findUnique: mockFn() },
      cart: { upsert: mockFn(), findUnique: mockFn() },
      cartItem: {
        findUnique: mockFn(),
        findFirst: mockFn(),
        upsert: mockFn(),
        update: mockFn(),
        delete: mockFn(),
      },
    };

    prismaMock.$transaction.mockImplementation(
      async (cb: (tx: typeof txMock) => unknown) => cb(txMock),
    );

    service = new CartService(prismaMock as unknown as PrismaService);
  });

  it('deve retornar estrutura vazia padrão em findMine quando usuário não tem carrinho', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'user-1',
      active: true,
    });
    prismaMock.cart.findUnique.mockResolvedValueOnce(null);

    const result = await service.findMine('user-1');

    expect(result).toEqual({
      id: null,
      userId: 'user-1',
      items: [],
    });
  });

  it('deve bloquear addItem com dados ou quantidade inválidos', async () => {
    await expect(
      service.addItem('user-1', {
        productId: '',
        quantity: 1,
        color: 'Verde',
        size: 'M',
      }),
    ).rejects.toThrow('Dados do produto inválidos.');

    await expect(
      service.addItem('user-1', {
        productId: 'prod-1',
        quantity: 0,
        color: 'Verde',
        size: 'M',
      }),
    ).rejects.toThrow('Dados do produto inválidos.');

    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('deve somar quantidade ao item existente e normalizar cor e tamanho com trim', async () => {
    txMock.product.findFirst.mockResolvedValueOnce({
      id: 'prod-1',
      active: true,
    });
    txMock.inventory.findUnique.mockResolvedValueOnce({
      id: 'inv-1',
      quantity: 5,
    });
    txMock.cart.upsert.mockResolvedValueOnce({
      id: 'cart-1',
      userId: 'user-1',
    });
    txMock.cartItem.findUnique.mockResolvedValueOnce({
      id: 'item-1',
      quantity: 2,
    });
    txMock.cartItem.upsert.mockResolvedValueOnce({
      id: 'item-1',
      variantId: 'inv-1',
      quantity: 4,
      color: 'Verde Oliva',
      size: 'M',
    });

    const result = await service.addItem('user-1', {
      productId: 'prod-1',
      quantity: 2,
      color: '  Verde Oliva  ',
      size: '  M ',
    });

    expect(txMock.cartItem.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          color: 'Verde Oliva',
          size: 'M',
          quantity: 2,
        }),
        update: expect.objectContaining({
          variantId: 'inv-1',
          quantity: 4,
        }),
      }),
    );
    expect(result.quantity).toBe(4);
  });

  it('deve bloquear addItem quando soma excede o estoque disponível', async () => {
    txMock.product.findFirst.mockResolvedValueOnce({
      id: 'prod-1',
      active: true,
    });
    txMock.inventory.findUnique.mockResolvedValueOnce({
      id: 'inv-1',
      quantity: 3,
    });
    txMock.cart.upsert.mockResolvedValueOnce({
      id: 'cart-1',
      userId: 'user-1',
    });
    txMock.cartItem.findUnique.mockResolvedValueOnce({
      id: 'item-1',
      quantity: 2,
    });

    await expect(
      service.addItem('user-1', {
        productId: 'prod-1',
        quantity: 2,
        color: 'Preto',
        size: 'G',
      }),
    ).rejects.toThrow('Estoque disponível: 3 unidade(s).');
  });

  it('deve remover item em updateItem quando quantity for 0', async () => {
    txMock.cart.findUnique.mockResolvedValueOnce({
      id: 'cart-1',
      userId: 'user-1',
    });
    txMock.cartItem.findFirst.mockResolvedValueOnce({
      id: 'item-1',
      cartId: 'cart-1',
      productId: 'prod-1',
      variantId: 'inv-1',
      color: 'Preto',
      size: 'G',
    });
    txMock.cartItem.delete.mockResolvedValueOnce({ id: 'item-1' });

    const res = await service.updateItem('user-1', 'item-1', 0);

    expect(txMock.cartItem.delete).toHaveBeenCalledWith({
      where: { id: 'item-1' },
    });
    expect(res).toEqual({ message: 'Item removido do carrinho.' });
  });

  it('deve bloquear updateItem quando nova quantidade ultrapassa o estoque', async () => {
    txMock.cart.findUnique.mockResolvedValueOnce({
      id: 'cart-1',
      userId: 'user-1',
    });
    txMock.cartItem.findFirst.mockResolvedValueOnce({
      id: 'item-1',
      cartId: 'cart-1',
      productId: 'prod-1',
      variantId: 'inv-1',
      color: 'Preto',
      size: 'G',
    });
    txMock.inventory.findUnique.mockResolvedValueOnce({
      id: 'inv-1',
      quantity: 2,
    });

    await expect(service.updateItem('user-1', 'item-1', 3)).rejects.toThrow(
      'Estoque disponível: 2 unidade(s).',
    );
  });

  it('deve limpar carrinho existente e retornar mensagem amigável se já estiver vazio', async () => {
    prismaMock.cart.findUnique.mockResolvedValueOnce(null);
    await expect(service.clear('user-1')).resolves.toEqual({
      message: 'Carrinho já está vazio.',
    });

    prismaMock.cart.findUnique.mockResolvedValueOnce({
      id: 'cart-1',
      userId: 'user-1',
    });
    prismaMock.cartItem.deleteMany.mockResolvedValueOnce({ count: 2 });

    await expect(service.clear('user-1')).resolves.toEqual({
      message: 'Carrinho esvaziado com sucesso.',
    });
    expect(prismaMock.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { cartId: 'cart-1' },
    });
  });
});