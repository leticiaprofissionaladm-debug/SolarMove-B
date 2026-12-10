import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateProductReviewDto {
  @ApiProperty({
    example: 'Camila Rocha',
    description: 'Nome do cliente que envia a avaliação',
  })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome do cliente.' })
  name: string;

  @ApiProperty({
    example: 5,
    description: 'Nota da avaliação de 1 a 5',
    minimum: 1,
    maximum: 5,
  })
  @IsInt({ message: 'A avaliação deve ser um número inteiro.' })
  @Min(1, { message: 'A avaliação mínima é 1.' })
  @Max(5, { message: 'A avaliação máxima é 5.' })
  rating: number;

  @ApiProperty({
    example: 'Tecido firme, confortável e não fica transparente no treino.',
    description: 'Comentário do cliente sobre o produto',
  })
  @IsString()
  @IsNotEmpty({ message: 'Escreva um comentário.' })
  text: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/v1/review.jpg',
    description: 'URL opcional da foto enviada no comentário',
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({
    example: '2026-12-10',
    description: 'Data opcional da avaliação',
  })
  @IsOptional()
  @IsString()
  date?: string;
}