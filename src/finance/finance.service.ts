import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, FinanceCategory, FinanceType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type UiFinanceType = 'entrada' | 'saida';
export type UiFinanceCategory =
  | 'venda'
  | 'mercadoria'
  | 'embalagem'
  | 'frete'
  | 'outros';

export interface CreateFinanceEntryInput {
  type: UiFinanceType;
  category: UiFinanceCategory;
  description: string;
  amount: number;
  date?: string;
  orderId?: string | null;
}

const typeToPrisma: Record<UiFinanceType, FinanceType> = {
  entrada: FinanceType.ENTRY,
  saida: FinanceType.EXIT,
};

const typeFromPrisma: Record<FinanceType, UiFinanceType> = {
  [FinanceType.ENTRY]: 'entrada',
  [FinanceType.EXIT]: 'saida',
};

const categoryToPrisma: Record<UiFinanceCategory, FinanceCategory> = {
  venda: FinanceCategory.SALE,
  mercadoria: FinanceCategory.MERCHANDISE,
  embalagem: FinanceCategory.PACKAGING,
  frete: FinanceCategory.SHIPPING,
  outros: FinanceCategory.OTHER,
};

const categoryFromPrisma: Record<FinanceCategory, UiFinanceCategory> = {
  [FinanceCategory.SALE]: 'venda',
  [FinanceCategory.MERCHANDISE]: 'mercadoria',
  [FinanceCategory.PACKAGING]: 'embalagem',
  [FinanceCategory.SHIPPING]: 'frete',
  [FinanceCategory.OTHER]: 'outros',
};

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  private formatEntry(entry: {
    id: string;
    type: FinanceType;
    category: FinanceCategory;
    description: string;
    amount: Prisma.Decimal;
    entryDate: Date;
    orderId?: string | null;
  }) {
    return {
      id: entry.id,
      type: typeFromPrisma[entry.type],
      category: categoryFromPrisma[entry.category],
      description: entry.description,
      amount: Number(entry.amount),
      date: entry.entryDate.toISOString().slice(0, 10),
      orderId: entry.orderId ?? null,
    };
  }

  async findAll() {
    const entries = await this.prisma.financialEntry.findMany({
      orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
    });

    return entries.map((entry) => this.formatEntry(entry));
  }

  async create(dto: CreateFinanceEntryInput) {
    const numericAmount = Number(dto.amount);

    if (!dto.type || !typeToPrisma[dto.type]) {
      throw new BadRequestException('Tipo de movimentação inválido.');
    }

    if (!dto.category || !categoryToPrisma[dto.category]) {
      throw new BadRequestException('Categoria inválida.');
    }

    if (!dto.description || !dto.description.trim()) {
      throw new BadRequestException('Informe uma descrição.');
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      throw new BadRequestException('Informe um valor maior que zero.');
    }

    let validOrderId: string | null = null;
    if (dto.orderId && dto.orderId.trim()) {
      const cleanOrderId = dto.orderId.trim();
      const order = await this.prisma.order.findUnique({
        where: { id: cleanOrderId },
      });

      if (!order) {
        throw new NotFoundException('Pedido vinculado não encontrado.');
      }

      validOrderId = order.id;
    }

    const parsedDate =
      dto.date && /^\d{4}-\d{2}-\d{2}$/.test(dto.date)
        ? new Date(`${dto.date}T12:00:00.000Z`)
        : new Date();

    const created = await this.prisma.financialEntry.create({
      data: {
        type: typeToPrisma[dto.type],
        category: categoryToPrisma[dto.category],
        description: dto.description.trim(),
        amount: new Prisma.Decimal(numericAmount.toFixed(2)),
        entryDate: parsedDate,
        orderId: validOrderId,
      },
    });

    return this.formatEntry(created);
  }

  async remove(id: string) {
    if (!id || !id.trim()) {
      throw new BadRequestException('ID inválido.');
    }

    const existing = await this.prisma.financialEntry.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Movimentação não encontrada.');
    }

    await this.prisma.financialEntry.delete({
      where: { id },
    });

    return { deleted: true, id };
  }
}