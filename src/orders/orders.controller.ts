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

  // Cliente cria pedido (com suporte obrigatório a Idempotency-Key)
  @Post()
  @ApiOperation({ summary: 'Criar pedido (com Idempotency-Key obrigatória)' })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'Chave única para evitar criação duplicada de pedidos',
  })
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

  // Cliente consulta seus pedidos
  @Get('my')
  @ApiOperation({ summary: 'Listar pedidos do cliente autenticado' })
  findMine(@Req() req: AuthenticatedRequest) {
    return this.ordersService.findMine(req.user.sub);
  }

  // Administrador consulta todos os pedidos
  @Get()
  @ApiOperation({ summary: 'Listar todos os pedidos (visão administrativa)' })
  findAll(@Req() req: AuthenticatedRequest) {
    this.checkAdmin(req);
    return this.ordersService.findAll();
  }

  // Consultar um pedido
  @Get(':id')
  @ApiOperation({ summary: 'Consultar detalhes de um pedido' })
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

  // Administrador atualiza o status do pedido
  @Patch(':id/status')
  @ApiOperation({ summary: 'Atualizar status logístico do pedido' })
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: OrderStatus,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAdmin(req);
    return this.ordersService.updateStatus(id, status);
  }

  // Administrador atualiza o pagamento
  @Patch(':id/payment')
  @ApiOperation({ summary: 'Atualizar status de pagamento do pedido' })
  updatePaymentStatus(
    @Param('id') id: string,
    @Body('status') status: PaymentStatus,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAdmin(req);
    return this.ordersService.updatePaymentStatus(id, status);
  }

  // Administrador exclui um pedido
  @Delete(':id')
  @ApiOperation({ summary: 'Excluir pedido' })
  remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAdmin(req);
    return this.ordersService.remove(id);
  }
}