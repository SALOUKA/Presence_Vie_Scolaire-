import { Module } from '@nestjs/common';
import { AnneesScolairesController } from './annees-scolaires.controller';

@Module({
  controllers: [AnneesScolairesController],
})
export class AnneesScolairesModule {}
