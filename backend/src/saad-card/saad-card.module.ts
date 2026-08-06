import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SecurityModule } from '../security/security.module';
import { SaadCardController } from './saad-card.controller';
import { SaadCardService } from './saad-card.service';

@Module({
  imports: [PrismaModule, SecurityModule],
  controllers: [SaadCardController],
  providers: [SaadCardService],
  exports: [SaadCardService],
})
export class SaadCardModule {}
