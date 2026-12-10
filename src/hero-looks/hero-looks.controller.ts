import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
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
import { HeroLooksService, type HeroLookInput } from './hero-looks.service';

@ApiTags('Hero Looks')
@Controller('hero-looks')
export class HeroLooksController {
  constructor(private readonly service: HeroLooksService) {}

  @Get()
  @ApiOperation({ summary: 'Listar Hero Looks (público)' })
  @ApiResponse({ status: 200, description: 'Lista de Hero Looks retornada.' })
  findAll() {
    return this.service.findAll();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar Hero Look (ADMIN)' })
  @ApiResponse({ status: 201, description: 'Hero Look criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos na requisição.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  create(@Body() body: HeroLookInput) {
    return this.service.create(body);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar Hero Look por ID (ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do Hero Look' })
  @ApiResponse({ status: 200, description: 'Hero Look atualizado.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos na requisição.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  @ApiResponse({ status: 404, description: 'Hero Look não encontrado.' })
  update(@Param('id') id: string, @Body() body: Partial<HeroLookInput>) {
    return this.service.update(id, body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover Hero Look por ID (ADMIN)' })
  @ApiParam({ name: 'id', description: 'ID do Hero Look' })
  @ApiResponse({ status: 200, description: 'Hero Look removido.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Acesso restrito ao perfil ADMIN.' })
  @ApiResponse({ status: 404, description: 'Hero Look não encontrado.' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}