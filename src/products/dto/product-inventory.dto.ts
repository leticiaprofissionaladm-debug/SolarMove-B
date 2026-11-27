import {
    IsInt,
    IsNotEmpty,
    IsString,
    Min,
  } from 'class-validator';
  
  export class ProductInventoryDto {
    @IsString()
    @IsNotEmpty()
    color: string;
  
    @IsString()
    @IsNotEmpty()
    size: string;
  
    @IsInt()
    @Min(0)
    quantity: number;
  }