import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateFinanceEntryInput, FinanceService } from './finance.service';

@ApiTags('Financeiro')
@ApiBearerAuth()
@Controller('finance')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('entries')
  @ApiOperation({ summary: 'Listar movimentações financeiras (ADMIN)' })
  @ApiResponse({ status: 200, description: 'Lista de movimentações retornada.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito a administradores.' })
  findAll() {
    return this.financeService.findAll();
  }

  @Post('entries')
  @ApiOperation({ summary: 'Criar movimentação financeira (ADMIN)' })
  @ApiResponse({ status: 201, description: 'Movimentação criada com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos na requisição.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito a administradores.' })
  @ApiResponse({ status: 404, description: 'Pedido (orderId) não encontrado.' })
  create(@Body() body: CreateFinanceEntryInput) {
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('Informe os dados da movimentação financeira.');
    }
    return this.financeService.create(body);
  }

  @Delete('entries/:id')
  @ApiOperation({ summary: 'Excluir movimentação financeira por ID (ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID da movimentação financeira' })
  @ApiResponse({ status: 200, description: 'Movimentação removida com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito a administradores.' })
  @ApiResponse({ status: 404, description: 'Movimentação não encontrada.' })
  remove(@Param('id') id: string) {
    return this.financeService.remove(id);
  }
}