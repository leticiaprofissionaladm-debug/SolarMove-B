import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type HeroLookInput = {
  name: string;
  piece: string;
  imageUrl: string;
  color?: string;
  position?: number;
};

@Injectable()
export class HeroLooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.heroLook.findMany({
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async create(data: HeroLookInput) {
    const count = await this.prisma.heroLook.count();
    return this.prisma.heroLook.create({
      data: {
        name: data.name.trim(),
        piece: data.piece.trim(),
        imageUrl: data.imageUrl.trim(),
        color: data.color?.trim() || '#9BAA70',
        position: data.position ?? count,
      },
    });
  }

  async update(id: string, data: Partial<HeroLookInput>) {
    const existing = await this.prisma.heroLook.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Look não encontrado.');
    }

    return this.prisma.heroLook.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.piece !== undefined && { piece: data.piece.trim() }),
        ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl.trim() }),
        ...(data.color !== undefined && { color: data.color.trim() }),
        ...(data.position !== undefined && { position: data.position }),
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.heroLook.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Look não encontrado.');
    }

    await this.prisma.heroLook.delete({ where: { id } });
    return { message: 'Look removido com sucesso!' };
  }
}