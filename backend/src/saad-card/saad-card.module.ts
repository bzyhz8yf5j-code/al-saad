import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SaadCardController } from './saad-card.controller';
import { SaadCardService } from './saad-card.service';

@Module({
  imports: [PrismaModule],
  controllers: [SaadCardController],
  providers: [SaadCardService],
  exports: [SaadCardService],
})
export class SaadCardModule {}
