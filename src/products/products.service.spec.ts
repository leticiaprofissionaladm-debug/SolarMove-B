import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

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

  function ConflictException(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown> = 'Conflict',
  ) {
    HttpExceptionMock.call(this, response, 409);
    this.name = 'ConflictException';
  }
  ConflictException.prototype = Object.create(HttpExceptionMock.prototype);
  ConflictException.prototype.constructor = ConflictException;

  function ForbiddenException(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown> = 'Forbidden',
  ) {
    HttpExceptionMock.call(this, response, 403);
    this.name = 'ForbiddenException';
  }
  ForbiddenException.prototype = Object.create(HttpExceptionMock.prototype);
  ForbiddenException.prototype.constructor = ForbiddenException;

  function Injectable() {
    return () => {};
  }

  return {
    Injectable,
    BadRequestException,
    NotFoundException,
    ConflictException,
    ForbiddenException,
  };
});

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: function PrismaServiceMock() {},
}));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (...args: any[]) => any;
const mockFn = () => jest.fn<AnyFn>();

describe('ProductsService (Fluxos Críticos de Catálogo e Reviews)', () => {
  let service: ProductsService;

  const prismaMock = {
    product: {
      findMany: mockFn(),
      findUnique: mockFn(),
      findFirst: mockFn(),
      create: mockFn(),
      update: mockFn(),
    },
    productReview: {
      findFirst: mockFn(),
      create: mockFn(),
      delete: mockFn(),
    },
    category: {
      findUnique: mockFn(),
    },
    $transaction: mockFn(),
  };

  let txMock: {
    product: { update: ReturnType<typeof mockFn> };
    productImage: {
      deleteMany: ReturnType<typeof mockFn>;
      createMany: ReturnType<typeof mockFn>;
    };
    productColor: {
      deleteMany: ReturnType<typeof mockFn>;
      createMany: ReturnType<typeof mockFn>;
    };
    inventory: { upsert: ReturnType<typeof mockFn> };
  };

  beforeEach(() => {
    jest.clearAllMocks();

    txMock = {
      product: { update: mockFn() },
      productImage: { deleteMany: mockFn(), createMany: mockFn() },
      productColor: { deleteMany: mockFn(), createMany: mockFn() },
      inventory: { upsert: mockFn() },
    };

    prismaMock.$transaction.mockImplementation(
      async (cb: (tx: typeof txMock) => unknown) => cb(txMock),
    );

    service = new ProductsService(prismaMock as unknown as PrismaService);
  });

  it('deve formatar findAll com mapa de estoque, tamanhos únicos e preço numérico', async () => {
    prismaMock.product.findMany.mockResolvedValueOnce([
      {
        id: 'prod-1',
        name: 'Legging Solar',
        price: '149.90',
        description: 'Alta compressão',
        category: { name: 'Fitness' },
        images: [{ url: 'https://img.example.com/1.jpg', position: 0 }],
        colors: [{ name: 'Terracota', hex: '#C86D51' }],
        inventories: [
          {
            id: 'inv-1',
            sku: 'LEGGING-SOLAR-TERRACOTA-M',
            color: 'Terracota',
            size: 'M',
            quantity: 4,
          },
          {
            id: 'inv-2',
            sku: 'LEGGING-SOLAR-TERRACOTA-G',
            color: 'Terracota',
            size: 'G',
            quantity: 2,
          },
        ],
        reviews: [
          {
            id: 'rev-1',
            userId: 'user-1',
            name: 'Ana',
            rating: 5,
            text: 'Excelente tecido',
            imageUrl: null,
            createdAt: new Date('2026-11-10T12:00:00Z'),
          },
        ],
      },
    ]);

    const result = await service.findAll();

    expect(result).toHaveLength(1);
    expect(result[0].price).toBe(149.9);
    expect(result[0].sizes).toEqual(['M', 'G']);
    expect(result[0].stock).toEqual({
      'Terracota::M': 4,
      'Terracota::G': 2,
    });
    expect(result[0].image).toBe('https://img.example.com/1.jpg');
  });

  it('deve bloquear review duplicada do mesmo usuário no mesmo produto', async () => {
    prismaMock.product.findUnique.mockResolvedValueOnce({ id: 'prod-1' });
    prismaMock.productReview.findFirst.mockResolvedValueOnce({ id: 'rev-1' });

    await expect(
      service.createReview(
        'prod-1',
        { name: 'Leticia', rating: 5, text: 'Muito bom' },
        'user-1',
      ),
    ).rejects.toThrow('Você já publicou uma avaliação para este produto.');
  });

  it('deve bloquear exclusão de review por usuário que não é dono nem ADMIN', async () => {
    prismaMock.productReview.findFirst.mockResolvedValueOnce({
      id: 'rev-1',
      productId: 'prod-1',
      userId: 'dono-do-post',
    });

    await expect(
      service.removeReview('prod-1', 'rev-1', 'outro-user', 'USER'),
    ).rejects.toThrow(
      'Você não tem permissão para excluir este comentário.',
    );
    expect(prismaMock.productReview.delete).not.toHaveBeenCalled();
  });

  it('deve permitir que ADMIN exclua review de terceiros', async () => {
    prismaMock.productReview.findFirst.mockResolvedValueOnce({
      id: 'rev-1',
      productId: 'prod-1',
      userId: 'dono-do-post',
    });
    prismaMock.productReview.delete.mockResolvedValueOnce({ id: 'rev-1' });

    const res = await service.removeReview('prod-1', 'rev-1', 'admin-1', 'ADMIN');

    expect(prismaMock.productReview.delete).toHaveBeenCalledWith({
      where: { id: 'rev-1' },
    });
    expect(res).toEqual({ message: 'Comentário excluído com sucesso!' });
  });

  it('deve bloquear createProduct quando slug já existe', async () => {
    prismaMock.category.findUnique.mockResolvedValueOnce({ id: 'cat-1' });
    prismaMock.product.findUnique.mockResolvedValueOnce({ id: 'prod-existente' });

    const dto = {
      name: 'Top Move',
      slug: 'top-move',
      description: 'Top esportivo',
      price: 99.9,
      categoryId: 'cat-1',
      images: [],
      colors: [],
      inventories: [],
    } as unknown as CreateProductDto;

    await expect(service.createProduct(dto)).rejects.toThrow(
      'Já existe um produto com esse slug.',
    );
  });

  it('deve atualizar produto em transação e gerar SKU normalizado quando não informado', async () => {
    prismaMock.product.findUnique.mockResolvedValueOnce({
      id: 'prod-1',
      slug: 'top-move',
    });
    prismaMock.product.findFirst.mockResolvedValueOnce(null);
    txMock.product.update.mockResolvedValueOnce({
      id: 'prod-1',
      slug: 'top-move',
      name: 'Top Move Atualizado',
    });
    txMock.inventory.upsert.mockResolvedValueOnce({});

    const dto = {
      name: 'Top Move Atualizado',
      inventories: [{ color: 'Café Açaí', size: 'M', quantity: 6 }],
    } as unknown as UpdateProductDto;

    const res = await service.updateProduct('prod-1', dto);

    expect(txMock.inventory.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          sku: 'TOP-MOVE-CAFE-ACAI-M',
          quantity: 6,
        }),
      }),
    );
    expect(res.message).toBe('Produto atualizado com sucesso!');
  });

  it('deve desativar produto em removeProduct (soft delete)', async () => {
    prismaMock.product.findUnique.mockResolvedValueOnce({ id: 'prod-1' });
    prismaMock.product.update.mockResolvedValueOnce({
      id: 'prod-1',
      active: false,
    });

    const res = await service.removeProduct('prod-1');

    expect(prismaMock.product.update).toHaveBeenCalledWith({
      where: { id: 'prod-1' },
      data: { active: false },
    });
    expect(res.active).toBe(false);
  });
});