import { IsHexColor, IsNotEmpty, IsString } from 'class-validator';

export class ProductColorDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsHexColor()
  hex: string;
}