import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { OrdersModule } from './orders/orders.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { CartModule } from './carts/carts.module';
import { UsersModule } from './users/users.module';
import { FinanceModule } from './finance/finance.module';
import { HeroLooksModule } from './hero-looks/hero-looks.module';
import { ShippingModule } from './shipping/shipping.module';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    ProductsModule,
    CategoriesModule,
    ShippingModule,
    OrdersModule,
    CartModule,
    UsersModule,
    FinanceModule,
    HeroLooksModule,
  ],
})
export class AppModule {}