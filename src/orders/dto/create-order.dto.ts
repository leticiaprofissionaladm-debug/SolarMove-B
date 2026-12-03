import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator'

export class CreateOrderItemDto {
  @IsString()
  productId!: string

  @IsInt()
  @Min(1)
  quantity!: number

  @IsOptional()
  @IsString()
  color?: string

  @IsOptional()
  @IsString()
  size?: string

  @IsOptional()
  @IsNumber()
  @Min(0)
  weightKg?: number
}

export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[]

  @IsOptional()
  @IsIn(['motoboy', 'sedex'])
  shippingMethod?: 'motoboy' | 'sedex'

  @IsOptional()
  @IsNumber()
  @Min(0)
  shipping?: number

  @IsOptional()
  @IsString()
  cpf?: string

  @IsOptional()
  @IsString()
  customerCpf?: string

  @IsOptional()
  @IsObject()
  shippingAddress?: Record<string, unknown>
}