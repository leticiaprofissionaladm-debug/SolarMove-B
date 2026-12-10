import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'cliente@solarmove.com.br',
    description: 'E-mail cadastrado do usuário',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'SenhaForte123!',
    description: 'Senha do usuário (mínimo de 8 caracteres)',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  password: string;
}