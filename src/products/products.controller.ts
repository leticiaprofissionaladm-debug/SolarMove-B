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
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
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

  @Get()
  @ApiOperation({ summary: 'Listar produtos ativos (público)' })
  @ApiResponse({ status: 200, description: 'Lista de produtos retornada.' })
  findAll() {
    return this.productsService.findAll();
  }

  @Post('upload')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Enviar imagem de produto ao Cloudinary (ADMIN)' })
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
  @ApiResponse({ status: 201, description: 'Imagem enviada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Arquivo ausente, inválido ou maior que 5MB.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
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

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Cadastrar novo produto (ADMIN)' })
  @ApiResponse({ status: 201, description: 'Produto cadastrado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos na requisição.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  createProduct(@Body() dto: CreateProductDto) {
    return this.productsService.createProduct(dto);
  }

  @Post(':id/reviews')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Criar avaliação/comentário em um produto' })
  @ApiParam({ name: 'id', description: 'ID do produto' })
  @ApiResponse({ status: 201, description: 'Avaliação criada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou nota fora de 1 a 5.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
  createReview(
    @Param('id') id: string,
    @Body() dto: CreateProductReviewDto,
    @Req() req: { user?: { userId?: string; id?: string; sub?: string } },
  ) {
    const userId = req.user?.userId ?? req.user?.id ?? req.user?.sub;
    return this.productsService.createReview(id, dto, userId);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Atualizar produto por ID (ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do produto' })
  @ApiResponse({ status: 200, description: 'Produto atualizado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos na requisição.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
  updateProduct(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.updateProduct(id, dto);
  }

  @Get('admin')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Verificar acesso administrativo de produtos (ADMIN)' })
  @ApiResponse({ status: 200, description: 'Acesso administrativo autorizado.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  getAdminProducts() {
    return {
      message: 'Acesso autorizado para administradores da Solar Move.',
    };
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Desativar/remover produto por ID (ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do produto' })
  @ApiResponse({ status: 200, description: 'Produto removido/desativado.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
  removeProduct(@Param('id') id: string) {
    return this.productsService.removeProduct(id);
  }

  @Post('reviews/upload')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Enviar foto de avaliação ao Cloudinary (autenticado)' })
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
  @ApiResponse({ status: 201, description: 'Foto da avaliação enviada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Arquivo ausente, inválido ou maior que 5MB.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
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

  @Delete(':id/reviews/:reviewId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Excluir avaliação de produto (autor ou ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do produto' })
  @ApiParam({ name: 'reviewId', description: 'ID da avaliação' })
  @ApiResponse({ status: 200, description: 'Avaliação removida com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Sem permissão para excluir esta avaliação.' })
  @ApiResponse({ status: 404, description: 'Produto ou avaliação não encontrada.' })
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