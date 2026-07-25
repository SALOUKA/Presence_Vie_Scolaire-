import { Module } from '@nestjs/common';
import { ElevesController } from './eleves.controller';

@Module({
  controllers: [ElevesController],
})
export class ElevesModule {}
