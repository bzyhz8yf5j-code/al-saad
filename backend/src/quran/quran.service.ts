import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookmarkDto } from './dto/create-bookmark.dto';
import { CreateKhatmahDto } from './dto/create-khatmah.dto';
import { QuranAyahQueryDto } from './dto/quran-query.dto';
import { SaveReadingProgressDto } from './dto/save-reading-progress.dto';
import { UpdateKhatmahProgressDto } from './dto/update-khatmah-progress.dto';

@Injectable()
export class QuranService {
  constructor(private readonly prisma: PrismaService) {}

  listSurahs() {
    return this.prisma.quranSurah.findMany({ orderBy: { surahNumber: 'asc' } });
  }

  async getSurah(surahNumber: number, query: QuranAyahQueryDto) {
    const surah = await this.prisma.quranSurah.findUnique({ where: { surahNumber } });
    if (!surah) throw new NotFoundException('Surah not found');
    const ayahs = await this.prisma.quranAyah.findMany({
      where: {
        surahNumber,
        ayahNumber: {
          gte: query.from,
          lte: query.to,
        },
      },
      orderBy: { ayahNumber: 'asc' },
    });
    return { surah, ayahs };
  }

  getPage(pageNumber: number) {
    return this.prisma.quranAyah.findMany({
      where: { pageNumber },
      orderBy: [{ surahNumber: 'asc' }, { ayahNumber: 'asc' }],
    });
  }

  getReadingProgress(userId: string) {
    return this.prisma.quranReadingProgress.findUnique({ where: { userId } });
  }

  saveReadingProgress(userId: string, dto: SaveReadingProgressDto) {
    return this.prisma.quranReadingProgress.upsert({
      where: { userId },
      create: { userId, ...dto },
      update: { ...dto, lastReadAt: new Date() },
    });
  }

  listBookmarks(userId: string) {
    return this.prisma.quranBookmark.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  addBookmark(userId: string, dto: CreateBookmarkDto) {
    return this.prisma.quranBookmark.create({
      data: { userId, publicId: this.publicId('qbm'), ...dto },
    });
  }

  async deleteBookmark(userId: string, bookmarkId: string) {
    const result = await this.prisma.quranBookmark.updateMany({
      where: { id: bookmarkId, userId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (!result.count) throw new NotFoundException('Bookmark not found');
    return { deleted: true };
  }

  listKhatmahs(userId: string) {
    return this.prisma.quranKhatmah.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { wirdPlans: true },
    });
  }

  createKhatmah(userId: string, dto: CreateKhatmahDto) {
    return this.prisma.quranKhatmah.create({
      data: { userId, publicId: this.publicId('qkh'), ...dto },
    });
  }

  async addKhatmahProgress(userId: string, khatmahId: string, dto: UpdateKhatmahProgressDto) {
    const khatmah = await this.prisma.quranKhatmah.findFirst({ where: { id: khatmahId, userId } });
    if (!khatmah) throw new NotFoundException('Khatmah not found');

    const currentPage = dto.toPage ?? khatmah.currentPage;
    const progressRate = Math.min(100, Number(((currentPage / 604) * 100).toFixed(2)));
    const completed = progressRate >= 100;

    return this.prisma.$transaction(async (tx) => {
      await tx.quranKhatmahProgress.create({ data: { khatmahId, ...dto } });
      return tx.quranKhatmah.update({
        where: { id: khatmahId },
        data: {
          currentSurah: dto.surahNumber,
          currentAyah: dto.toAyah,
          currentPage,
          progressRate,
          status: completed ? 'COMPLETED' : 'ACTIVE',
          completedAt: completed ? new Date() : null,
        },
      });
    });
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
