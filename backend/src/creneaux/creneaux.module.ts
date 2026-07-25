import { Module } from '@nestjs/common';
import { CreneauxController } from './creneaux.controller';

@Module({
  controllers: [CreneauxController],
})
export class CreneauxModule {}
