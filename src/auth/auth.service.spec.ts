import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

jest.mock('@nestjs/common', () => {
  function HttpExceptionMock(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown>,
    status: number,
  ) {
    this.message =
      typeof response === 'string' ? response : JSON.stringify(response);
    this.name = 'HttpException';
    this.status = status;
  }
  HttpExceptionMock.prototype = Object.create(Error.prototype);
  HttpExceptionMock.prototype.constructor = HttpExceptionMock;

  function BadRequestException(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown> = 'Bad Request',
  ) {
    HttpExceptionMock.call(this, response, 400);
    this.name = 'BadRequestException';
  }
  BadRequestException.prototype = Object.create(HttpExceptionMock.prototype);
  BadRequestException.prototype.constructor = BadRequestException;

  function UnauthorizedException(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown> = 'Unauthorized',
  ) {
    HttpExceptionMock.call(this, response, 401);
    this.name = 'UnauthorizedException';
  }
  UnauthorizedException.prototype = Object.create(HttpExceptionMock.prototype);
  UnauthorizedException.prototype.constructor = UnauthorizedException;

  function NotFoundException(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown> = 'Not Found',
  ) {
    HttpExceptionMock.call(this, response, 404);
    this.name = 'NotFoundException';
  }
  NotFoundException.prototype = Object.create(HttpExceptionMock.prototype);
  NotFoundException.prototype.constructor = NotFoundException;

  function ConflictException(
    this: { message: string; name: string; status: number },
    response: string | Record<string, unknown> = 'Conflict',
  ) {
    HttpExceptionMock.call(this, response, 409);
    this.name = 'ConflictException';
  }
  ConflictException.prototype = Object.create(HttpExceptionMock.prototype);
  ConflictException.prototype.constructor = ConflictException;

  function LoggerMock() {
    return {
      log: () => {},
      error: () => {},
      warn: () => {},
      debug: () => {},
    };
  }

  function Injectable() {
    return () => {};
  }

  return {
    Injectable,
    BadRequestException,
    UnauthorizedException,
    NotFoundException,
    ConflictException,
    Logger: LoggerMock,
  };
});

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: function PrismaServiceMock() {},
}));

jest.mock('@nestjs/jwt', () => ({
  JwtService: function JwtServiceMock() {},
}));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (...args: any[]) => any;
const mockFn = () => jest.fn<AnyFn>();

describe('AuthService (Fluxos Críticos de Autenticação e Senha)', () => {
  let service: AuthService;
  const originalEnv = process.env;

  const prismaMock = {
    user: {
      findUnique: mockFn(),
      findFirst: mockFn(),
      create: mockFn(),
      update: mockFn(),
      updateMany: mockFn(),
    },
  };

  const jwtServiceMock = {
    signAsync: mockFn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.BREVO_API_KEY;
    delete process.env.MAIL_HOST;
    delete process.env.MAIL_USER;
    delete process.env.MAIL_PASS;

    service = new AuthService(
      prismaMock as unknown as PrismaService,
      jwtServiceMock as unknown as JwtService,
    );
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('deve cadastrar usuário normalizando e-mail e retornando access_token', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    prismaMock.user.create.mockResolvedValueOnce({
      id: 'user-1',
      name: 'Leticia Lima',
      email: 'leticia@example.com',
      phone: '21999999999',
      role: 'CUSTOMER',
    });
    jwtServiceMock.signAsync.mockResolvedValueOnce('jwt-token-123');

    const dto = {
      name: '  Leticia Lima  ',
      email: '  LETICIA@EXAMPLE.COM ',
      password: 'SenhaForte!123',
      phone: '21999999999',
    } as RegisterDto;

    const result = await service.register(dto);

    expect(prismaMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Leticia Lima',
          email: 'leticia@example.com',
          role: 'CUSTOMER',
        }),
      }),
    );
    expect(result.access_token).toBe('jwt-token-123');
    expect(result.user.email).toBe('leticia@example.com');
  });

  it('deve bloquear registro quando e-mail já estiver cadastrado', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({ id: 'user-existente' });

    await expect(
      service.register({
        name: 'Teste',
        email: 'duplicado@example.com',
        password: '123',
      } as RegisterDto),
    ).rejects.toThrow('E-mail já cadastrado.');

    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it('deve autenticar usuário ativo com senha válida e bloquear senha inválida', async () => {
    const hash = await bcrypt.hash('SenhaCorreta123', 4);

    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'user-1',
      name: 'Leticia Lima',
      email: 'leticia@example.com',
      phone: null,
      role: 'CUSTOMER',
      active: true,
      password: hash,
    });
    jwtServiceMock.signAsync.mockResolvedValueOnce('token-valido');

    const ok = await service.login({
      email: 'leticia@example.com',
      password: 'SenhaCorreta123',
    } as LoginDto);

    expect(ok.access_token).toBe('token-valido');

    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'user-1',
      name: 'Leticia Lima',
      email: 'leticia@example.com',
      phone: null,
      role: 'CUSTOMER',
      active: true,
      password: hash,
    });

    await expect(
      service.login({
        email: 'leticia@example.com',
        password: 'SenhaErrada',
      } as LoginDto),
    ).rejects.toThrow('E-mail ou senha inválidos.');
  });

  it('deve bloquear login de usuário inativo', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'user-inativo',
      email: 'inativo@example.com',
      active: false,
      password: 'hash',
    });

    await expect(
      service.login({
        email: 'inativo@example.com',
        password: 'qualquer',
      } as LoginDto),
    ).rejects.toThrow('E-mail ou senha inválidos.');
  });

  it('deve gerar hash SHA-256 e expiração em forgotPassword e retornar mensagem genérica', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'user-1',
      name: 'Leticia Lima',
      email: 'leticia@example.com',
      active: true,
    });
    prismaMock.user.update.mockResolvedValueOnce({});

    const res = await service.forgotPassword('leticia@example.com');

    expect(res.message).toBe(
      'Se este e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.',
    );
    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: expect.objectContaining({
          resetPasswordToken: expect.any(String),
          resetPasswordExpires: expect.any(Date),
        }),
      }),
    );

    const savedHash =
      prismaMock.user.update.mock.calls[0][0].data.resetPasswordToken;
    expect(savedHash).toHaveLength(64);
  });

  it('deve redefinir senha com token válido e limpar campos de recuperação', async () => {
    const rawToken = 'token-secreto-de-teste';
    const expectedHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');

    prismaMock.user.findFirst.mockResolvedValueOnce({
      id: 'user-1',
      resetPasswordToken: expectedHash,
      resetPasswordExpires: new Date(Date.now() + 10 * 60 * 1000),
    });
    prismaMock.user.updateMany.mockResolvedValueOnce({ count: 1 });

    const res = await service.resetPassword(rawToken, 'NovaSenha!456');

    expect(prismaMock.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          resetPasswordToken: expectedHash,
        }),
      }),
    );
    expect(prismaMock.user.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'user-1',
          resetPasswordToken: expectedHash,
        }),
        data: expect.objectContaining({
          resetPasswordToken: null,
          resetPasswordExpires: null,
          password: expect.any(String),
        }),
      }),
    );
    expect(res.message).toBe(
      'Senha redefinida com sucesso. Você já pode fazer login.',
    );
  });

  it('deve rejeitar resetPassword quando token for vazio ou expirado', async () => {
    await expect(service.resetPassword('   ', 'NovaSenha!456')).rejects.toThrow(
      'Token inválido ou expirado.',
    );

    prismaMock.user.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.resetPassword('token-invalido', 'NovaSenha!456'),
    ).rejects.toThrow('Link inválido ou expirado.');
  });
});