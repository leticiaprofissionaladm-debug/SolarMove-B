import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  UsersService,
  CreateCustomerDto,
  UpdateCustomerDto,
} from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Usuários')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Listar clientes cadastrados (ADMIN)' })
  @ApiResponse({ status: 200, description: 'Lista de clientes retornada.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  findAll() {
    return this.usersService.findAllCustomers();
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Cadastrar novo cliente pelo painel (ADMIN)' })
  @ApiResponse({ status: 201, description: 'Cliente cadastrado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos ou e-mail já em uso.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  create(@Body() body: CreateCustomerDto) {
    return this.usersService.createCustomer(body);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Atualizar dados de cliente por ID (ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do usuário/cliente' })
  @ApiResponse({ status: 200, description: 'Dados do cliente atualizados.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos na requisição.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado.' })
  update(@Param('id') id: string, @Body() body: UpdateCustomerDto) {
    return this.usersService.updateCustomer(id, body);
  }
}