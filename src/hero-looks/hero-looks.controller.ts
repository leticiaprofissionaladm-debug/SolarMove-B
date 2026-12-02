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
  import { JwtAuthGuard } from '../auth/jwt-auth.guard';
  import { RolesGuard } from '../auth/roles.guard';
  import { Roles } from '../auth/decorators/roles.decorator';
  import { HeroLooksService, type HeroLookInput } from './hero-looks.service';
  
  @Controller('hero-looks')
  export class HeroLooksController {
    constructor(private readonly service: HeroLooksService) {}
  
    @Get()
    findAll() {
      return this.service.findAll();
    }
  
    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    create(@Body() body: HeroLookInput) {
      return this.service.create(body);
    }
  
    @Put(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    update(@Param('id') id: string, @Body() body: Partial<HeroLookInput>) {
      return this.service.update(id, body);
    }
  
    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    remove(@Param('id') id: string) {
      return this.service.remove(id);
    }
  }