import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class ProductImageDto {
  @IsString()
  @IsNotEmpty()
  @IsUrl({ require_protocol: true })
  url: string;
}