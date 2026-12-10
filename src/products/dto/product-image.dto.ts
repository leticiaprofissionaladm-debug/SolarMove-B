import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class ProductImageDto {
  @ApiProperty({
    example: 'https://res.cloudinary.com/demo/image/upload/v1/top-move.jpg',
    description: 'URL pública da imagem do produto',
  })
  @IsString()
  @IsNotEmpty()
  @IsUrl({ require_protocol: true })
  url: string;
}