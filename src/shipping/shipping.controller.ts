import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger'
import { QuoteShippingDto } from './dto/quote-shipping.dto'
import { ShippingService } from './shipping.service'

@ApiTags('Shipping')
@Controller('shipping')
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  @Get('quote')
  @ApiOperation({ summary: 'Cotar frete por CEP via query string' })
  @ApiQuery({
    name: 'cep',
    required: true,
    example: '22221140',
    description: 'CEP de destino com 8 dígitos',
  })
  quoteByQuery(@Query('cep') cep: string) {
    return this.shippingService.quote(cep)
  }

  @Post('quote')
  @ApiOperation({ summary: 'Cotar frete por CEP e itens via body' })
  quoteByBody(@Body() body: QuoteShippingDto) {
    return this.shippingService.quote(body.cep, body.items)
  }
}