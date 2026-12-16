import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateProductReviewDto } from './dto/create-product-review.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private buildSku(slug: string, color: string, size: string, providedSku?: string) {
    const cleanProvided = providedSku?.trim();
    if (cleanProvided) return cleanProvided;

    const norm = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    return `${norm(slug)}-${norm(color)}-${norm(size)}`;
  }

  // LISTAR PRODUTOS
  async findAll() {
    const products = await this.prisma.product.findMany({
      where: {
        active: true,
      },
      include: {
        category: true,
        images: {
          orderBy: {
            position: 'asc',
          },
        },
        colors: true,
        inventories: true,
        reviews: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return products.map(product => {
      const stock: Record<string, number> = {};

      for (const item of product.inventories) {
        stock[`${item.color}::${item.size}`] = item.quantity;
      }

      return {
        id: product.id,
        name: product.name,
        price: Number(product.price),
        description: product.description,
        category: product.category.name,
        image: product.images[0]?.url ?? '',
        images: product.images.map(image => image.url),
        colors: product.colors.map(color => ({
          name: color.name,
          hex: color.hex,
        })),
        sizes: [...new Set(product.inventories.map(item => item.size))],
        inventories: product.inventories.map(inv => ({
          id: inv.id,
          sku: inv.sku,
          color: inv.color,
          size: inv.size,
          quantity: inv.quantity,
        })),
        reviews: product.reviews.map(review => ({
          id: review.id,
          userId: review.userId,
          name: review.name,
          rating: review.rating,
          text: review.text,
          imageUrl: review.imageUrl ?? undefined,
          date: review.createdAt.toLocaleDateString('pt-BR'),
        })),
        stock,
      };
    });
  }

  // CRIAR AVALIAÇÃO / COMENTÁRIO DO PRODUTO
  async createReview(
    productId: string,
    dto: CreateProductReviewDto,
    userId?: string,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Produto não encontrado.');
    }

    if (userId) {
      const alreadyReviewed = await this.prisma.productReview.findFirst({
        where: { productId, userId },
      });

      if (alreadyReviewed) {
        throw new ConflictException(
          'Você já publicou uma avaliação para este produto.',
        );
      }
    }

    const review = await this.prisma.productReview.create({
      data: {
        productId,
        userId: userId ?? null,
        name: dto.name.trim(),
        rating: dto.rating,
        text: dto.text.trim(),
        imageUrl: dto.imageUrl ?? null,
      },
    });

    return {
      message: 'Comentário publicado com sucesso!',
      review: {
        id: review.id,
        userId: review.userId,
        name: review.name,
        rating: review.rating,
        text: review.text,
        imageUrl: review.imageUrl ?? undefined,
        date: review.createdAt.toLocaleDateString('pt-BR'),
      },
    };
  }

  // EXCLUIR AVALIAÇÃO / COMENTÁRIO (DONO OU ADMIN)
  async removeReview(
    productId: string,
    reviewId: string,
    userId?: string,
    role?: string,
  ) {
    const review = await this.prisma.productReview.findFirst({
      where: { id: reviewId, productId },
    });

    if (!review) {
      throw new NotFoundException('Comentário não encontrado.');
    }

    const isAdmin = role === 'ADMIN';
    const isOwner = Boolean(userId && review.userId === userId);

    if (!isAdmin && !isOwner) {
      throw new ForbiddenException(
        'Você não tem permissão para excluir este comentário.',
      );
    }

    await this.prisma.productReview.delete({
      where: { id: reviewId },
    });

    return { message: 'Comentário excluído com sucesso!' };
  }

  // CADASTRAR PRODUTO
  async createProduct(dto: CreateProductDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }

    const existingProduct = await this.prisma.product.findUnique({
      where: { slug: dto.slug },
    });

    if (existingProduct) {
      throw new ConflictException(
        'Já existe um produto com esse slug.',
      );
    }

    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        price: dto.price,
        active: dto.active ?? true,
        featured: dto.featured ?? false,
        categoryId: dto.categoryId,

        images: {
          create: dto.images.map((image, index) => ({
            url: image.url,
            position: index,
          })),
        },

        colors: {
          create: dto.colors.map(color => ({
            name: color.name,
            hex: color.hex,
          })),
        },

        inventories: {
          create: dto.inventories.map(item => ({
            color: item.color,
            size: item.size,
            quantity: item.quantity,
            sku: this.buildSku(
              dto.slug,
              item.color,
              item.size,
              (item as { sku?: string }).sku,
            ),
          })),
        },
      },
      include: {
        category: true,
        images: true,
        colors: true,
        inventories: true,
      },
    });

    return {
      message: 'Produto cadastrado com sucesso!',
      product,
    };
  }

  // ATUALIZAR PRODUTO
  async updateProduct(id: string, dto: UpdateProductDto) {
    const existingProduct = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      throw new NotFoundException('Produto não encontrado.');
    }

    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Categoria não encontrada.');
      }
    }

    if (dto.slug) {
      const existingSlug = await this.prisma.product.findFirst({
        where: {
          slug: dto.slug,
          NOT: { id },
        },
      });

      if (existingSlug) {
        throw new ConflictException(
          'Já existe outro produto com esse slug.',
        );
      }
    }

    const targetSlug = dto.slug ?? existingProduct.slug;

    return this.prisma.$transaction(
      async tx => {
        const product = await tx.product.update({
          where: { id },
          data: {
            ...(dto.name !== undefined && { name: dto.name }),
            ...(dto.slug !== undefined && { slug: dto.slug }),
            ...(dto.description !== undefined && {
              description: dto.description,
            }),
            ...(dto.price !== undefined && { price: dto.price }),
            ...(dto.active !== undefined && { active: dto.active }),
            ...(dto.featured !== undefined && {
              featured: dto.featured,
            }),
            ...(dto.categoryId !== undefined && {
              categoryId: dto.categoryId,
            }),
          },
        });

        if (dto.images !== undefined) {
          await tx.productImage.deleteMany({
            where: { productId: id },
          });

          if (dto.images.length) {
            await tx.productImage.createMany({
              data: dto.images.map((image, index) => ({
                url: image.url,
                position: index,
                productId: id,
              })),
            });
          }
        }

        if (dto.colors !== undefined) {
<<<<<<< HEAD
          const seenColors = new Set<string>();
          const uniqueColors = dto.colors
            .map(color => ({
              name: color.name.trim(),
              hex: color.hex.trim(),
            }))
            .filter(color => {
              if (!color.name) return false;
              const key = color.name.toLowerCase();
              if (seenColors.has(key)) return false;
              seenColors.add(key);
              return true;
            });

=======
>>>>>>> revisao-local
          await tx.productColor.deleteMany({
            where: { productId: id },
          });

<<<<<<< HEAD
          if (uniqueColors.length) {
            await tx.productColor.createMany({
              data: uniqueColors.map(color => ({
=======
          if (dto.colors.length) {
            await tx.productColor.createMany({
              data: dto.colors.map(color => ({
>>>>>>> revisao-local
                name: color.name,
                hex: color.hex,
                productId: id,
              })),
            });
          }
        }

        if (dto.inventories !== undefined) {
          await Promise.all(
            dto.inventories.map(item => {
              const sku = this.buildSku(
                targetSlug,
                item.color,
                item.size,
                (item as { sku?: string }).sku,
              );

              return tx.inventory.upsert({
                where: {
                  productId_color_size: {
                    productId: id,
                    color: item.color,
                    size: item.size,
                  },
                },
                update: {
                  quantity: item.quantity,
                  sku,
                },
                create: {
                  productId: id,
                  color: item.color,
                  size: item.size,
                  quantity: item.quantity,
                  sku,
                },
              });
            }),
          );
        }

        return {
          message: 'Produto atualizado com sucesso!',
          product,
        };
      },
      {
        timeout: 15000,
        maxWait: 10000,
      },
    );
  }

  // EXCLUIR PRODUTO (DESATIVAR)
  async removeProduct(id: string) {
    const existingProduct = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      throw new NotFoundException('Produto não encontrado.');
    }

    return this.prisma.product.update({
      where: { id },
      data: { active: false },
    });
  }
}