import { Module } from '@nestjs/common';
import { AutorisationsSortieController } from './autorisations-sortie.controller';

@Module({
  controllers: [AutorisationsSortieController],
})
export class AutorisationsSortieModule {}
