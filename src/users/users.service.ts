import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';

export class CreateCustomerDto {
  @IsString({ message: 'O nome deve ser um texto.' })
  @IsNotEmpty({ message: 'Informe o nome da cliente.' })
  @MaxLength(120, { message: 'O nome deve ter no máximo 120 caracteres.' })
  name!: string;

  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  @MaxLength(180, { message: 'O e-mail deve ter no máximo 180 caracteres.' })
  email!: string;

  @IsOptional()
  @IsString({ message: 'O telefone deve ser um texto.' })
  @MaxLength(30, { message: 'O telefone deve ter no máximo 30 caracteres.' })
  phone?: string | null;

  @IsString({ message: 'A senha deve ser um texto.' })
  @MinLength(8, { message: 'A senha deve ter pelo menos 8 caracteres.' })
  @MaxLength(100, { message: 'A senha deve ter no máximo 100 caracteres.' })
  password!: string;
}

export class UpdateCustomerDto {
  @IsOptional()
  @IsString({ message: 'O nome deve ser um texto.' })
  @MaxLength(120, { message: 'O nome deve ter no máximo 120 caracteres.' })
  name?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  @MaxLength(180, { message: 'O e-mail deve ter no máximo 180 caracteres.' })
  email?: string;

  @IsOptional()
  @IsString({ message: 'O telefone deve ser um texto.' })
  @MaxLength(30, { message: 'O telefone deve ter no máximo 30 caracteres.' })
  phone?: string | null;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllCustomers() {
    return this.prisma.user.findMany({
      where: {
        role: 'CUSTOMER',
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        orders: {
          select: {
            id: true,
            total: true,
            status: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async createCustomer(dto: CreateCustomerDto) {
    if (!dto || typeof dto !== 'object') {
      throw new BadRequestException('Informe dados válidos para cadastro.');
    }

    const cleanName = dto.name?.trim() ?? '';
    const cleanEmail = dto.email?.trim().toLowerCase() ?? '';
    const cleanPhone = dto.phone ? dto.phone.trim() : '';
    const rawPassword = dto.password ?? '';

    if (!cleanName) {
      throw new BadRequestException('Informe o nome da cliente.');
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new BadRequestException('Informe um e-mail válido.');
    }

    if (rawPassword.length < 8) {
      throw new BadRequestException(
        'A senha inicial deve ter pelo menos 8 caracteres.',
      );
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existingUser) {
      throw new ConflictException('Este e-mail já está cadastrado.');
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 12);

    return this.prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        password: hashedPassword,
        phone: cleanPhone || null,
        role: 'CUSTOMER',
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    });
  }

  async updateCustomer(id: string, dto: UpdateCustomerDto) {
    if (!dto || typeof dto !== 'object') {
      throw new BadRequestException('Informe dados válidos para atualização.');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existing || existing.role !== 'CUSTOMER') {
      throw new NotFoundException('Cliente não encontrada.');
    }

    const data: {
      name?: string;
      email?: string;
      phone?: string | null;
    } = {};

    if (dto.name !== undefined) {
      const cleanName = dto.name.trim();
      if (!cleanName) {
        throw new BadRequestException('O nome da cliente não pode ficar vazio.');
      }
      data.name = cleanName;
    }

    if (dto.email !== undefined) {
      const cleanEmail = dto.email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        throw new BadRequestException('Informe um e-mail válido.');
      }

      if (cleanEmail !== existing.email.trim().toLowerCase()) {
        const emailInUse = await this.prisma.user.findUnique({
          where: { email: cleanEmail },
        });

        if (emailInUse && emailInUse.id !== id) {
          throw new ConflictException(
            'Este e-mail já está em uso por outra conta.',
          );
        }

        data.email = cleanEmail;
      }
    }

    if (dto.phone !== undefined) {
      const cleanPhone = dto.phone ? dto.phone.trim() : '';
      data.phone = cleanPhone || null;
    }

    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    });
  }
}