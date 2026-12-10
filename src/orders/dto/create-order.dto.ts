import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateOrderItemDto {
  @ApiProperty({
    example: 'cmxhkcggl0001gqpov98tbmab',
    description: 'ID do produto',
  })
  @IsString()
  productId!: string;

  @ApiProperty({
    example: 1,
    description: 'Quantidade do item (mínimo 1)',
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiPropertyOptional({
    example: 'Preto',
    description: 'Cor da variante escolhida',
  })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({
    example: 'P',
    description: 'Tamanho da variante escolhida',
  })
  @IsOptional()
  @IsString()
  size?: string;

  @ApiPropertyOptional({
    example: 0.25,
    description: 'Peso unitário em kg',
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  weightKg?: number;
}

export class CreateOrderDto {
  @ApiProperty({
    type: [CreateOrderItemDto],
    description: 'Lista de itens do pedido (ao menos 1 item)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];

  @ApiPropertyOptional({
    enum: ['motoboy', 'sedex'],
    example: 'sedex',
    description: 'Modalidade de envio',
  })
  @IsOptional()
  @IsIn(['motoboy', 'sedex'])
  shippingMethod?: 'motoboy' | 'sedex';

  @ApiPropertyOptional({
    example: 19.9,
    description: 'Valor do frete informado no payload',
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  shipping?: number;

  @ApiPropertyOptional({
    example: '12345678901',
    description: 'CPF do cliente',
  })
  @IsOptional()
  @IsString()
  cpf?: string;

  @ApiPropertyOptional({
    example: '12345678901',
    description: 'CPF alternativo do cliente',
  })
  @IsOptional()
  @IsString()
  customerCpf?: string;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    example: { zipCode: '22221140', street: 'Rua Exemplo', number: '100' },
    description: 'Endereço de entrega',
  })
  @IsOptional()
  @IsObject()
  shippingAddress?: Record<string, unknown>;
}