import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CartService } from './carts.service';

type AuthenticatedRequest = {
  user?: {
    sub?: string;
    userId?: string;
    id?: string;
    role?: 'ADMIN' | 'CUSTOMER';
  };
};

@ApiTags('Carrinho')
@ApiBearerAuth()
@Controller('cart')
@UseGuards(AuthGuard('jwt'))
export class CartController {
  constructor(private readonly cartService: CartService) {}

  private getUserId(req: AuthenticatedRequest): string {
    const userId = req.user?.sub ?? req.user?.userId ?? req.user?.id;
    if (!userId) {
      throw new BadRequestException('Usuário autenticado não identificado.');
    }
    return userId;
  }

  // Consultar carrinho do cliente
  @Get()
  @ApiOperation({ summary: 'Consultar carrinho do cliente autenticado' })
  findMine(@Req() req: AuthenticatedRequest) {
    return this.cartService.findMine(this.getUserId(req));
  }

  // Adicionar produto ao carrinho
  @Post('items')
  @ApiOperation({ summary: 'Adicionar produto ao carrinho' })
  addItem(
    @Req() req: AuthenticatedRequest,
    @Body()
    body: {
      productId: string;
      quantity: number;
      color: string;
      size: string;
    },
  ) {
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('Informe os dados do produto.');
    }
    return this.cartService.addItem(this.getUserId(req), body);
  }

  // Atualizar quantidade
  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Atualizar quantidade de um item do carrinho' })
  updateItem(
    @Req() req: AuthenticatedRequest,
    @Param('itemId') itemId: string,
    @Body('quantity') quantity: number,
  ) {
    return this.cartService.updateItem(
      this.getUserId(req),
      itemId,
      Number(quantity),
    );
  }

  // Remover produto
  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remover item do carrinho' })
  removeItem(
    @Req() req: AuthenticatedRequest,
    @Param('itemId') itemId: string,
  ) {
    return this.cartService.removeItem(this.getUserId(req), itemId);
  }

  // Esvaziar carrinho
  @Delete()
  @ApiOperation({ summary: 'Esvaziar carrinho do cliente' })
  clear(@Req() req: AuthenticatedRequest) {
    return this.cartService.clear(this.getUserId(req));
  }
}