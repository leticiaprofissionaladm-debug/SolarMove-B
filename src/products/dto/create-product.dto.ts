import {
    IsString,
    IsNotEmpty,
    IsNumber,
    IsBoolean,
    IsOptional,
    IsArray,
    IsUUID,
    Min,
    ValidateNested,
  } from 'class-validator';
  
  import { Type } from 'class-transformer';
  import { ProductColorDto } from './product-color.dto';
  import { ProductImageDto } from './product-image.dto';
  import { ProductInventoryDto } from './product-inventory.dto';

  export class CreateProductDto {
    @IsString()
    @IsNotEmpty()
    name: string;
    @IsArray()

  @ValidateNested({ each: true })
  @Type(() => ProductInventoryDto)
  inventories: ProductInventoryDto[];
  
    @IsString()
    @IsNotEmpty()
    slug: string;
  
    @IsString()
    @IsNotEmpty()
    description: string;
  
    @Type(() => Number)
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    price: number;
  
    @IsString()
    @IsNotEmpty()
    categoryId: string;
  
    @IsOptional()
    @IsBoolean()
    active?: boolean;
  
    @IsOptional()
    @IsBoolean()
    featured?: boolean;
  
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ProductImageDto)
    images: ProductImageDto[];
  
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ProductColorDto)
    colors: ProductColorDto[];
  }