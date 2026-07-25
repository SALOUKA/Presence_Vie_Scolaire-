import { Module } from '@nestjs/common';
import { JustificatifsController } from './justificatifs.controller';

@Module({
  controllers: [JustificatifsController],
})
export class JustificatifsModule {}
