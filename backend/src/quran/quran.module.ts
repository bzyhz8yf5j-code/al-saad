import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SecurityModule } from '../security/security.module';
import { QuranController } from './quran.controller';
import { QuranService } from './quran.service';

@Module({
  imports: [PrismaModule, SecurityModule],
  controllers: [QuranController],
  providers: [QuranService],
})
export class QuranModule {}
