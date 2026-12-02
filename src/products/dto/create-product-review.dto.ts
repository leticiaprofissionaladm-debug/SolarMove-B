import {
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    Max,
    Min,
  } from 'class-validator';
  
  export class CreateProductReviewDto {
    @IsString()
    @IsNotEmpty({ message: 'Informe o nome do cliente.' })
    name: string;
  
    @IsInt({ message: 'A avaliação deve ser um número inteiro.' })
    @Min(1, { message: 'A avaliação mínima é 1.' })
    @Max(5, { message: 'A avaliação máxima é 5.' })
    rating: number;
  
    @IsString()
    @IsNotEmpty({ message: 'Escreva um comentário.' })
    text: string;
  
    @IsOptional()
    @IsString()
    imageUrl?: string;
  
    @IsOptional()
    @IsString()
    date?: string;
  }