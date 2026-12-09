import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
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

  // Cliente cria pedido (com suporte a Idempotency-Key)
  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: CreateOrderBody,
  ) {
    if (!body || typeof body !== 'object') {
      throw new BadRequestException(
        'O corpo da requisição deve ser um objeto JSON válido com itens do pedido.',
      );
    }

    const key = (idempotencyKey ?? xIdempotencyKey)?.trim() || undefined;
    return this.ordersService.create(req.user.sub, body, key);
  }

  // Cliente consulta seus pedidos
  @Get('my')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.ordersService.findMine(req.user.sub);
  }

  // Administrador consulta todos os pedidos
  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    this.checkAdmin(req);
    return this.ordersService.findAll();
  }

  // Consultar um pedido
  @Get(':id')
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
  remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    this.checkAdmin(req);
    return this.ordersService.remove(id);
  }
}