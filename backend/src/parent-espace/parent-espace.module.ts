import { Module } from '@nestjs/common';
import { ParentEspaceController } from './parent-espace.controller';

@Module({
  controllers: [ParentEspaceController],
})
export class ParentEspaceModule {}
