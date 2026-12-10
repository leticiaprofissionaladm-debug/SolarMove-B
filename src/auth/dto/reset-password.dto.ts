import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'token-recuperacao-123456',
    description: 'Token recebido para redefinição de senha',
  })
  @IsString()
  @IsNotEmpty({ message: 'Token é obrigatório.' })
  token: string;

  @ApiProperty({
    example: 'NovaSenha123!',
    description: 'Nova senha (mínimo de 6 caracteres)',
    minLength: 6,
  })
  @IsString()
  @MinLength(6, { message: 'A nova senha deve ter pelo menos 6 caracteres.' })
  newPassword: string;
}