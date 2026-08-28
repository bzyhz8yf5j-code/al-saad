import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateBookmarkDto } from './dto/create-bookmark.dto';
import { CreateKhatmahDto } from './dto/create-khatmah.dto';
import { QuranAyahQueryDto } from './dto/quran-query.dto';
import { SaveReadingProgressDto } from './dto/save-reading-progress.dto';
import { UpdateBookmarkNoteDto } from './dto/update-bookmark-note.dto';
import { UpdateKhatmahProgressDto } from './dto/update-khatmah-progress.dto';
import { UpdateKhatmahStatusDto } from './dto/update-khatmah-status.dto';
import { QuranService } from './quran.service';

@Controller('quran')
export class QuranController {
  constructor(private readonly quran: QuranService) {}

  @Get('surahs')
  listSurahs() { return this.quran.listSurahs(); }

  @Get('surahs/:surahNumber')
  getSurah(@Param('surahNumber', ParseIntPipe) surahNumber: number, @Query() query: QuranAyahQueryDto) {
    return this.quran.getSurah(surahNumber, query);
  }

  @Get('pages/:pageNumber')
  getPage(@Param('pageNumber', ParseIntPipe) pageNumber: number) { return this.quran.getPage(pageNumber); }

  @UseGuards(JwtAuthGuard)
  @Get('me/progress')
  progress(@Req() request: AuthenticatedRequest) { return this.quran.getReadingProgress(request.auth.sub); }

  @UseGuards(JwtAuthGuard)
  @Put('me/progress')
  saveProgress(@Req() request: AuthenticatedRequest, @Body() dto: SaveReadingProgressDto) {
    return this.quran.saveReadingProgress(request.auth.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/bookmarks')
  bookmarks(@Req() request: AuthenticatedRequest) { return this.quran.listBookmarks(request.auth.sub); }

  @UseGuards(JwtAuthGuard)
  @Post('me/bookmarks')
  addBookmark(@Req() request: AuthenticatedRequest, @Body() dto: CreateBookmarkDto) {
    return this.quran.addBookmark(request.auth.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Put('me/bookmarks/:bookmarkId')
  updateBookmarkNote(
    @Req() request: AuthenticatedRequest,
    @Param('bookmarkId') bookmarkId: string,
    @Body() dto: UpdateBookmarkNoteDto,
  ) {
    return this.quran.updateBookmarkNote(request.auth.sub, bookmarkId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('me/bookmarks/:bookmarkId')
  deleteBookmark(@Req() request: AuthenticatedRequest, @Param('bookmarkId') bookmarkId: string) {
    return this.quran.deleteBookmark(request.auth.sub, bookmarkId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/wird/today')
  todayWird(@Req() request: AuthenticatedRequest) {
    return this.quran.getTodayWird(request.auth.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('me/wird/today/complete')
  completeTodayWird(@Req() request: AuthenticatedRequest) {
    return this.quran.completeTodayWird(request.auth.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/khatmahs')
  khatmahs(@Req() request: AuthenticatedRequest) { return this.quran.listKhatmahs(request.auth.sub); }

  @UseGuards(JwtAuthGuard)
  @Post('me/khatmahs')
  createKhatmah(@Req() request: AuthenticatedRequest, @Body() dto: CreateKhatmahDto) {
    return this.quran.createKhatmah(request.auth.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Put('me/khatmahs/:khatmahId/status')
  updateKhatmahStatus(
    @Req() request: AuthenticatedRequest,
    @Param('khatmahId') khatmahId: string,
    @Body() dto: UpdateKhatmahStatusDto,
  ) {
    return this.quran.updateKhatmahStatus(request.auth.sub, khatmahId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('me/khatmahs/:khatmahId/progress')
  addKhatmahProgress(
    @Req() request: AuthenticatedRequest,
    @Param('khatmahId') khatmahId: string,
    @Body() dto: UpdateKhatmahProgressDto,
  ) {
    return this.quran.addKhatmahProgress(request.auth.sub, khatmahId, dto);
  }
}
