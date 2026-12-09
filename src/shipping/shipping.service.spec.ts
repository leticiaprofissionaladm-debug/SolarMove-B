import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ShippingService } from './shipping.service';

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

  function Injectable() {
    return () => {};
  }

  return {
    Injectable,
    BadRequestException,
  };
});

describe('ShippingService (Fluxos Críticos de Frete)', () => {
  let service: ShippingService;

  beforeEach(() => {
    service = new ShippingService();
  });

  it('deve normalizar CEP formatado e rejeitar CEP inválido', () => {
    expect(service.normalizeCep('22.221-140')).toBe('22221140');
    expect(service.normalizeCep('01310100')).toBe('01310100');

    expect(() => service.normalizeCep('123')).toThrow(
      'Informe um CEP válido com 8 dígitos.',
    );
    expect(() => service.normalizeCep('')).toThrow(
      'Informe um CEP válido com 8 dígitos.',
    );
  });

  it('deve incluir opção de motoboy (R$ 10) e sedex para CEP elegível próximo à base', async () => {
    const result = await service.quote('22220-050', [
      { quantity: 1, weightKg: 0.2 },
    ]);

    expect(result.originCep).toBe('22221140');
    expect(result.destinationCep).toBe('22220050');
    // 1 * 0.2 + 0.08 embalagem = 0.28 kg
    expect(result.totalWeightKg).toBe(0.28);
    expect(result.options.map((opt) => opt.id)).toEqual([
      'motoboy',
      'sedex',
    ]);

    const motoboy = result.options.find((opt) => opt.id === 'motoboy');
    expect(motoboy?.price).toBe(10);
  });

  it('deve retornar apenas sedex e aplicar peso padrão (0.4 kg) quando não há itens', async () => {
    const result = await service.quote('01310-100');

    expect(result.totalWeightKg).toBe(0.4);
    expect(result.options).toHaveLength(1);
    expect(result.options[0].id).toBe('sedex');
    expect(result.options[0].price).toBe(24.9);
  });

  it('deve aplicar acréscimo de peso extra no cálculo do sedex acima de 0.5 kg', async () => {
    // 3 itens * 0.3 kg = 0.9 + 0.08 embalagem = 0.98 kg -> extraKg = ceil((0.98 - 0.5)/0.5) = ceil(0.96) = 1 (+ R$ 5)
    const result = await service.quote('01310-100', [
      { quantity: 3, weightKg: 0.3 },
    ]);

    expect(result.totalWeightKg).toBe(0.98);
    const sedex = result.options.find((opt) => opt.id === 'sedex');
    expect(sedex?.price).toBe(29.9);
  });

  it('deve bloquear motoboy em resolveSelectedOption para CEP fora da faixa elegível', async () => {
    await expect(
      service.resolveSelectedOption('01310-100', 'motoboy', [{ quantity: 1 }]),
    ).rejects.toThrow(
      'A modalidade de frete escolhida não está disponível para este CEP.',
    );
  });

  it('deve resolver a opção sedex selecionada no backend', async () => {
    const selected = await service.resolveSelectedOption('22220-050', 'sedex', [
      { quantity: 1, weightKg: 0.2 },
    ]);

    expect(selected.id).toBe('sedex');
    expect(selected.price).toBe(16.9);
  });
});