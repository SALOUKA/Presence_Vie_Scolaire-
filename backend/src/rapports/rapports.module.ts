import { Module } from '@nestjs/common';
import { RapportsController } from './rapports.controller';

@Module({
  controllers: [RapportsController],
})
export class RapportsModule {}
