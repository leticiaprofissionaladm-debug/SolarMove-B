import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsBoolean,
  IsOptional,
  IsArray,
  Min,
  ValidateNested,
} from 'class-validator';

import { Type } from 'class-transformer';
import { ProductColorDto } from './product-color.dto';
import { ProductImageDto } from './product-image.dto';
import { ProductInventoryDto } from './product-inventory.dto';

export class CreateProductDto {
  @ApiProperty({
    example: 'Top Move Fitness',
    description: 'Nome do produto',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    type: [ProductInventoryDto],
    description: 'Variantes e saldos de estoque do produto',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductInventoryDto)
  inventories: ProductInventoryDto[];

  @ApiProperty({
    example: 'top-move-fitness',
    description: 'Slug único para URL do produto',
  })
  @IsString()
  @IsNotEmpty()
  slug: string;

  @ApiProperty({
    example: 'Top de alta sustentação com tecido respirável.',
    description: 'Descrição detalhada do produto',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    example: 129.9,
    description: 'Preço base do produto (até 2 casas decimais)',
    minimum: 0,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price: number;

  @ApiProperty({
    example: 'cat_fitness_01',
    description: 'ID da categoria vinculada',
  })
  @IsString()
  @IsNotEmpty()
  categoryId: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Indica se o produto está ativo',
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({
    example: false,
    description: 'Indica se o produto é destaque',
  })
  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @ApiProperty({
    type: [ProductImageDto],
    description: 'Imagens do produto',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductImageDto)
  images: ProductImageDto[];

  @ApiProperty({
    type: [ProductColorDto],
    description: 'Cores disponíveis do produto',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductColorDto)
  colors: ProductColorDto[];
}