import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { MemorizationController } from './memorization.controller';
import { MemorizationService } from './memorization.service';

@Module({
  imports: [PrismaModule],
  controllers: [MemorizationController],
  providers: [MemorizationService],
  exports: [MemorizationService],
})
export class MemorizationModule {}
