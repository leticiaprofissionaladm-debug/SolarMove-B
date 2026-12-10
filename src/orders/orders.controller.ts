import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { OrdersService } from './orders.service';

type AuthenticatedRequest = {
  user: {
    sub: string;
    email: string;
    role: 'ADMIN' | 'CUSTOMER';
  };
};

type CreateOrderBody = {
  items?: {
    productId: string;
    quantity: number;
    color?: string;
    size?: string;
    weightKg?: number;
  }[];
  shippingMethod?: 'motoboy' | 'sedex';
  shipping?: number;
  cpf?: string;
  customerCpf?: string;
  shippingAddress?: Record<string, unknown>;
};

@ApiTags('Pedidos')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(AuthGuard('jwt'))
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  private checkAdmin(req: AuthenticatedRequest) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Acesso permitido somente para administradores.',
      );
    }
  }

  @Post()
  @ApiOperation({ summary: 'Criar pedido (com Idempotency-Key obrigatória)' })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'Chave única para evitar criação duplicada de pedidos',
  })
  @ApiResponse({ status: 201, description: 'Pedido criado com sucesso.' })
  @ApiResponse({
    status: 400,
    description: 'Idempotency-Key ausente, payload inválido ou estoque insuficiente.',
  })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 404, description: 'Produto ou variante não encontrada.' })
  @ApiResponse({ status: 409, description: 'Conflito de idempotência ou concorrência.' })
  create(
    @Req() req: AuthenticatedRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: CreateOrderBody,
  ) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException(
        'O corpo da requisição deve ser um objeto JSON válido com itens do pedido.',
      );
    }

    const key = (idempotencyKey ?? xIdempotencyKey)?.trim();
    if (!key) {
      throw new BadRequestException(
        'O cabeçalho Idempotency-Key é obrigatório para criar pedidos.',
      );
    }

    return this.ordersService.create(req.user.sub, body, key);
  }

  @Get('my')
  @ApiOperation({ summary: 'Listar pedidos do cliente autenticado' })
  @ApiResponse({ status: 200, description: 'Lista de pedidos do cliente retornada.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  findMine(@Req() req: AuthenticatedRequest) {
    return this.ordersService.findMine(req.user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os pedidos (ADMIN)' })
  @ApiResponse({ status: 200, description: 'Lista completa de pedidos retornada.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  findAll(@Req() req: AuthenticatedRequest) {
    this.checkAdmin(req);
    return this.ordersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar detalhes de um pedido (dono ou ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do pedido' })
  @ApiResponse({ status: 200, description: 'Detalhes do pedido retornados.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Pedido pertence a outro cliente.' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado.' })
  findOne(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.ordersService.findOne(
      id,
      req.user.sub,
      req.user.role === 'ADMIN',
    );
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Atualizar status logístico do pedido (ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do pedido' })
  @ApiResponse({ status: 200, description: 'Status do pedido atualizado.' })
  @ApiResponse({ status: 400, description: 'Transição de status inválida.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado.' })
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: OrderStatus,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAdmin(req);
    return this.ordersService.updateStatus(id, status);
  }

  @Patch(':id/payment')
  @ApiOperation({ summary: 'Atualizar status de pagamento do pedido (ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do pedido' })
  @ApiResponse({ status: 200, description: 'Status de pagamento atualizado.' })
  @ApiResponse({ status: 400, description: 'Status de pagamento incompatível.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado.' })
  updatePaymentStatus(
    @Param('id') id: string,
    @Body('status') status: PaymentStatus,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAdmin(req);
    return this.ordersService.updatePaymentStatus(id, status);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir/cancelar pedido preservando histórico (ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do pedido' })
  @ApiResponse({ status: 200, description: 'Pedido processado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado.' })
  remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAdmin(req);
    return this.ordersService.remove(id);
  }
  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancelar próprio pedido (dono do pedido)' })
  @ApiParam({ name: 'id', description: 'ID do pedido' })
  @ApiResponse({ status: 200, description: 'Pedido cancelado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Pedido não pode mais ser cancelado.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Pedido pertence a outro usuário.' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado.' })
  async cancelMine(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const order = await this.ordersService.findOne(
      id,
      req.user.sub,
      req.user.role === 'ADMIN',
    );

    if (
      order.status !== OrderStatus.PENDING &&
      order.status !== OrderStatus.CONFIRMED
    ) {
      throw new BadRequestException(
        'Este pedido não pode mais ser cancelado.',
      );
    }

    return this.ordersService.updateStatus(id, OrderStatus.CANCELLED);
  }
}