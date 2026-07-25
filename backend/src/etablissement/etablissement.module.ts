import { Module } from '@nestjs/common';
import { EtablissementController } from './etablissement.controller';

@Module({
  controllers: [EtablissementController],
})
export class EtablissementModule {}
