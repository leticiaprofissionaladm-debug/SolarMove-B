import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({
    example: 'cliente@solarmove.com.br',
    description: 'E-mail cadastrado para envio do token de recuperação',
  })
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email: string;
}