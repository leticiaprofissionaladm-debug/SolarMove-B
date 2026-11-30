import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { CreateFinanceEntryInput, FinanceService } from './finance.service';

@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('entries')
  findAll() {
    return this.financeService.findAll();
  }

  @Post('entries')
  create(@Body() body: CreateFinanceEntryInput) {
    return this.financeService.create(body);
  }

  @Delete('entries/:id')
  remove(@Param('id') id: string) {
    return this.financeService.remove(id);
  }
}