import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class QuoteShippingItemDto {
  @ApiPropertyOptional({ example: 1, description: 'Quantidade do item' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional({ example: 0.25, description: 'Peso unitário em kg' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  weightKg?: number;
}

export class QuoteShippingDto {
  @ApiProperty({
    example: '22221140',
    description: 'CEP de destino com 8 dígitos (com ou sem traço)',
  })
  @IsString()
  cep!: string;

  @ApiPropertyOptional({
    type: [QuoteShippingItemDto],
    description: 'Itens para estimativa de peso',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuoteShippingItemDto)
  items?: QuoteShippingItemDto[];
}