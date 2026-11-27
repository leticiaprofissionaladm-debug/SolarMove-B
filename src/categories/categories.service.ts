
import {
    Injectable,
    ConflictException,
    BadRequestException,
  } from '@nestjs/common';
  
  import { PrismaService } from '../prisma/prisma.service';
  
  @Injectable()
  export class CategoriesService {
    constructor(private readonly prisma: PrismaService) {}
  
    async findAll() {
      return this.prisma.category.findMany({
        orderBy: {
          name: 'asc',
        },
      });
    }
  
    async create(name: string) {
      const categoryName = name?.trim();
  
      if (!categoryName) {
        throw new BadRequestException('O nome da categoria é obrigatório.');
      }
  
      const existing = await this.prisma.category.findFirst({
        where: {
          name: {
            equals: categoryName,
          },
        },
      });
  
      if (existing) {
        throw new ConflictException('Essa categoria já existe.');
      }
  
      const slug = categoryName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    
    return this.prisma.category.create({
      data: {
        name: categoryName,
        slug,
      },
    });
}
  }
  