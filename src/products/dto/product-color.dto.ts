import { ApiProperty } from '@nestjs/swagger';
import { IsHexColor, IsNotEmpty, IsString } from 'class-validator';

export class ProductColorDto {
  @ApiProperty({
    example: 'Terracota',
    description: 'Nome da cor do produto',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: '#C86D51',
    description: 'Código hexadecimal da cor',
  })
  @IsHexColor()
  hex: string;
}