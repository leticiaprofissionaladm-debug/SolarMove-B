import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
} from 'class-validator';

export class ProductInventoryDto {
  @ApiProperty({
    example: 'Terracota',
    description: 'Cor da variante de estoque',
  })
  @IsString()
  @IsNotEmpty()
  color: string;

  @ApiProperty({
    example: 'M',
    description: 'Tamanho da variante de estoque',
  })
  @IsString()
  @IsNotEmpty()
  size: string;

  @ApiProperty({
    example: 10,
    description: 'Quantidade disponível em estoque (mínimo 0)',
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  quantity: number;
}