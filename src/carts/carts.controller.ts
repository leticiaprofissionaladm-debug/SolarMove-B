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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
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

  @Get()
  @ApiOperation({ summary: 'Consultar carrinho do cliente autenticado' })
  @ApiResponse({ status: 200, description: 'Carrinho retornado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  findMine(@Req() req: AuthenticatedRequest) {
    return this.cartService.findMine(this.getUserId(req));
  }

  @Post('items')
  @ApiOperation({ summary: 'Adicionar item/variante ao carrinho' })
  @ApiResponse({ status: 201, description: 'Item adicionado ao carrinho.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou estoque insuficiente.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 404, description: 'Produto ou variante não encontrada.' })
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

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Atualizar quantidade de um item do carrinho' })
  @ApiParam({ name: 'itemId', description: 'ID do item no carrinho' })
  @ApiResponse({ status: 200, description: 'Quantidade do item atualizada.' })
  @ApiResponse({ status: 400, description: 'Quantidade inválida ou estoque insuficiente.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 404, description: 'Item do carrinho não encontrado.' })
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

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remover item do carrinho' })
  @ApiParam({ name: 'itemId', description: 'ID do item no carrinho' })
  @ApiResponse({ status: 200, description: 'Item removido do carrinho.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 404, description: 'Item do carrinho não encontrado.' })
  removeItem(
    @Req() req: AuthenticatedRequest,
    @Param('itemId') itemId: string,
  ) {
    return this.cartService.removeItem(this.getUserId(req), itemId);
  }

  @Delete()
  @ApiOperation({ summary: 'Esvaziar carrinho do cliente autenticado' })
  @ApiResponse({ status: 200, description: 'Carrinho esvaziado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  clear(@Req() req: AuthenticatedRequest) {
    return this.cartService.clear(this.getUserId(req));
  }
}