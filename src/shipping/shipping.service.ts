import { BadRequestException, Injectable } from '@nestjs/common'
import { QuoteShippingItemDto } from './dto/quote-shipping.dto'

export interface ShippingOption {
  id: 'motoboy' | 'sedex'
  label: string
  price: number
  deliveryDays: string
  note: string
}

export interface ShippingQuoteResult {
  originCep: string
  destinationCep: string
  totalWeightKg: number
  options: ShippingOption[]
}

@Injectable()
export class ShippingService {
  // Base atual da loja: Rua Pereira da Silva, 800 - Laranjeiras, Rio de Janeiro - RJ
  private readonly ORIGIN_CEP = '22221140'
  private readonly MOTOBOY_PRICE = 10

  // Faixas de CEP próximas a Laranjeiras onde R$ 10 costuma fazer sentido
  private readonly MOTOBOY_CEP_RANGES: Array<{
    label: string
    min: number
    max: number
  }> = [
    {
      label: 'Flamengo',
      min: 22210000,
      max: 22219999,
    },
    {
      label: 'Catete, Glória e Largo do Machado',
      min: 22220000,
      max: 22229999,
    },
    {
      label: 'Laranjeiras e trechos próximos de Cosme Velho',
      min: 22240000,
      max: 22244999,
    },
  ]

  public normalizeCep(rawCep: string): string {
    const digits = String(rawCep || '').replace(/\D/g, '')
    if (digits.length !== 8) {
      throw new BadRequestException('Informe um CEP válido com 8 dígitos.')
    }
    return digits
  }

  private calculateTotalWeightKg(items?: QuoteShippingItemDto[]): number {
    if (!Array.isArray(items) || items.length === 0) {
      return 0.4
    }

    const itemsWeight = items.reduce((acc, item) => {
      const qty = Math.max(1, Number(item.quantity) || 1)
      const unitWeight =
        typeof item.weightKg === 'number' && item.weightKg > 0
          ? item.weightKg
          : 0.25
      return acc + qty * unitWeight
    }, 0)

    const packagingWeight = 0.08
    return Number((itemsWeight + packagingWeight).toFixed(2))
  }

  private isEligibleForMotoboy(cepDigits: string): boolean {
    const cepNum = Number(cepDigits)
    return this.MOTOBOY_CEP_RANGES.some(
      range => cepNum >= range.min && cepNum <= range.max
    )
  }

  // Estimativa inicial de SEDEX enquanto a API oficial dos Correios ainda não está conectada.
  // Quando criar sua integração com os Correios, substitua a lógica interna deste método.
  private quoteSedexEstimate(
    cepDigits: string,
    weightKg: number
  ): Omit<ShippingOption, 'id'> {
    const prefix = Number(cepDigits.slice(0, 2))
    const extraKg = Math.max(0, Math.ceil((weightKg - 0.5) / 0.5))

    let basePrice = 29.9
    let deliveryDays = '3 a 6 dias úteis'
    let regionLabel = 'Demais regiões do Brasil'

    // Rio de Janeiro (20000-28999)
    if (prefix >= 20 && prefix <= 28) {
      basePrice = prefix >= 20 && prefix <= 23 ? 16.9 : 21.9
      deliveryDays = '1 a 3 dias úteis'
      regionLabel = 'Estado do Rio de Janeiro'
    }
    // SP, MG, ES (01000-19999 / 29000-39999)
    else if (
      (prefix >= 1 && prefix <= 19) ||
      (prefix >= 29 && prefix <= 39)
    ) {
      basePrice = 24.9
      deliveryDays = '2 a 5 dias úteis'
      regionLabel = 'Sudeste'
    }
    // Sul e Centro-Oeste (40000-79999)
    else if (prefix >= 40 && prefix <= 79) {
      basePrice = 34.9
      deliveryDays = '3 a 7 dias úteis'
      regionLabel = 'Sul / Centro-Oeste'
    }
    // Demais faixas nacionais
    else {
      basePrice = 44.9
      deliveryDays = '4 a 9 dias úteis'
      regionLabel = 'Norte / Nordeste / Sul'
    }

    const price = Number((basePrice + extraKg * 5).toFixed(2))

    return {
      label: 'Correios SEDEX',
      price,
      deliveryDays,
      note: `Envio nacional (${regionLabel}) — estimativa inicial sujeita à tabela dos Correios.`,
    }
  }

  public async quote(
    rawCep: string,
    items?: QuoteShippingItemDto[]
  ): Promise<ShippingQuoteResult> {
    const destinationCep = this.normalizeCep(rawCep)
    const totalWeightKg = this.calculateTotalWeightKg(items)
    const options: ShippingOption[] = []

    if (this.isEligibleForMotoboy(destinationCep)) {
      options.push({
        id: 'motoboy',
        label: 'Motoboy local (Laranjeiras e arredores)',
        price: this.MOTOBOY_PRICE,
        deliveryDays: 'Até 1 dia útil',
        note: 'Disponível apenas para CEPs próximos à base em Laranjeiras.',
      })
    }

    const sedex = this.quoteSedexEstimate(destinationCep, totalWeightKg)
    options.push({
      id: 'sedex',
      ...sedex,
    })

    return {
      originCep: this.ORIGIN_CEP,
      destinationCep,
      totalWeightKg,
      options,
    }
  }

  // Use este método no serviço de pedidos para travar o frete no backend
  public async resolveSelectedOption(
    rawCep: string,
    method: 'motoboy' | 'sedex',
    items?: QuoteShippingItemDto[]
  ): Promise<ShippingOption> {
    const result = await this.quote(rawCep, items)
    const selected = result.options.find(opt => opt.id === method)

    if (!selected) {
      throw new BadRequestException(
        'A modalidade de frete escolhida não está disponível para este CEP.'
      )
    }

    return selected
  }
}