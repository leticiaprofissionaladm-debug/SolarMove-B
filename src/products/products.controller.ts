import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import {
  ApiBearerAuth,
  ApiTags,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';

import { memoryStorage } from 'multer';

import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateProductReviewDto } from './dto/create-product-review.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ProductsService } from './products.service';
import { CloudinaryService } from './cloudinary.service';

@ApiTags('Produtos')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  // LISTAR PRODUTOS
  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  // ENVIAR IMAGEM AO CLOUDINARY
  @Post('upload')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
      fileFilter: (req, file, callback) => {
        if (!file.mimetype.startsWith('image/')) {
          return callback(
            new BadRequestException('Envie somente arquivos de imagem.'),
            false,
          );
        }

        callback(null, true);
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  async uploadProductImage(
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Selecione uma imagem.');
    }

    const imageUrl =
      await this.cloudinaryService.uploadImage(file);

    return {
      message: 'Imagem enviada com sucesso!',
      url: imageUrl,
    };
  }

  // CADASTRAR PRODUTO
  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  createProduct(@Body() dto: CreateProductDto) {
    return this.productsService.createProduct(dto);
  }

  // CRIAR AVALIAÇÃO / COMENTÁRIO DO PRODUTO
  @Post(':id/reviews')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  createReview(
    @Param('id') id: string,
    @Body() dto: CreateProductReviewDto,
    @Req() req: { user?: { userId?: string; id?: string; sub?: string } },
  ) {
    const userId = req.user?.userId ?? req.user?.id ?? req.user?.sub;
    return this.productsService.createReview(id, dto, userId);
  }

  // EDITAR PRODUTO
  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  updateProduct(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.updateProduct(id, dto);
  }

  // ACESSO ADMINISTRATIVO
  @Get('admin')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  getAdminProducts() {
    return {
      message: 'Acesso autorizado para administradores da Solar Move.',
    };
  }

  // EXCLUIR PRODUTO (DESATIVAR)
  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  removeProduct(@Param('id') id: string) {
    return this.productsService.removeProduct(id);
  }
  // ENVIAR FOTO DO COMENTÁRIO AO CLOUDINARY (CLIENTE AUTENTICADO)
  @Post('reviews/upload')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
      fileFilter: (req, file, callback) => {
        if (!file.mimetype.startsWith('image/')) {
          return callback(
            new BadRequestException('Envie somente arquivos de imagem.'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  async uploadReviewImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Selecione uma imagem.');
    }

    const imageUrl = await this.cloudinaryService.uploadImage(file);
    return {
      message: 'Foto enviada com sucesso!',
      url: imageUrl,
    };
  }

  // EXCLUIR AVALIAÇÃO / COMENTÁRIO (DONO OU ADMIN)
  @Delete(':id/reviews/:reviewId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  removeReview(
    @Param('id') productId: string,
    @Param('reviewId') reviewId: string,
    @Req()
    req: {
      user?: {
        userId?: string;
        id?: string;
        sub?: string;
        role?: string;
      };
    },
  ) {
    const userId = req.user?.userId ?? req.user?.id ?? req.user?.sub;
    const role = req.user?.role;
    return this.productsService.removeReview(
      productId,
      reviewId,
      userId,
      role,
    );
  }
}