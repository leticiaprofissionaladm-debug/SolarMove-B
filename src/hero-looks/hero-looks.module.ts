import { Module } from '@nestjs/common';
import { HeroLooksController } from './hero-looks.controller';
import { HeroLooksService } from './hero-looks.service';

@Module({
  controllers: [HeroLooksController],
  providers: [HeroLooksService],
})
export class HeroLooksModule {}