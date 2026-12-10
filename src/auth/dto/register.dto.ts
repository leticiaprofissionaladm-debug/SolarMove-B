import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({
    example: 'Ana Silva',
    description: 'Nome completo do cliente',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'ana.silva@solarmove.com.br',
    description: 'E-mail para acesso à conta',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'SenhaForte123!',
    description: 'Senha da conta (mínimo de 8 caracteres)',
    minLength: 8,
  })
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({
    example: '21999999999',
    description: 'Telefone de contato (opcional)',
  })
  @IsOptional()
  @IsString()
  phone?: string;
}