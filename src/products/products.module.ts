
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { CloudinaryService } from './cloudinary.service';

import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/roles.guard';

@Module({
  imports: [AuthModule, ConfigModule],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    CloudinaryService,
    RolesGuard,
  ],
  exports: [
    ProductsService,
    CloudinaryService,
  ],
})
export class ProductsModule {}
