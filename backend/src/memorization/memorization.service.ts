import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMemorizationPlanDto } from './dto/create-plan.dto';
import { CreateReviewScheduleDto } from './dto/create-review.dto';
import { GradeMemorizationSessionDto } from './dto/grade-session.dto';
import { ScheduleMemorizationSessionDto } from './dto/schedule-session.dto';
import { UpdateMemorizationPlanStatusDto } from './dto/update-plan-status.dto';

@Injectable()
export class MemorizationService {
  constructor(private readonly prisma: PrismaService) {}

  listPlans(userId: string) {
    return this.prisma.quranMemorizationPlan.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        sessions: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        reviewItems: {
          where: { isCompleted: false },
          orderBy: { scheduledDate: 'asc' },
          take: 10,
        },
      },
    });
  }

  createPlan(userId: string, dto: CreateMemorizationPlanDto) {
    return this.prisma.quranMemorizationPlan.create({
      data: {
        userId,
        publicId: this.publicId('qmp'),
        title: dto.title.trim(),
        startSurah: dto.startSurah,
        startAyah: dto.startAyah ?? 1,
        endSurah: dto.endSurah,
        endAyah: dto.endAyah,
        targetMonths: dto.targetMonths,
        targetEndDate: dto.targetEndDate ? new Date(dto.targetEndDate) : undefined,
      },
    });
  }

  async updatePlanStatus(
    userId: string,
    planId: string,
    dto: UpdateMemorizationPlanStatusDto,
  ) {
    const plan = await this.prisma.quranMemorizationPlan.findFirst({
      where: { id: planId, userId },
    });

    if (!plan) throw new NotFoundException('Memorization plan not found');

    return this.prisma.quranMemorizationPlan.update({
      where: { id: planId },
      data: {
        status: dto.status,
        completedAt: dto.status === 'COMPLETED' ? new Date() : null,
      },
    });
  }

  listSessions(userId: string) {
    return this.prisma.quranMemorizationSession.findMany({
      where: { userId },
      orderBy: [{ scheduledAt: 'desc' }, { createdAt: 'desc' }],
    });
  }

  scheduleSession(userId: string, dto: ScheduleMemorizationSessionDto) {
    return this.prisma.quranMemorizationSession.create({
      data: {
        publicId: this.publicId('qms'),
        userId,
        planId: dto.planId,
        teacherId: dto.teacherId,
        sessionType: dto.sessionType,
        surahNumber: dto.surahNumber,
        fromAyah: dto.fromAyah,
        toAyah: dto.toAyah,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        durationMinutes: dto.durationMinutes,
        studentNotes: dto.studentNotes?.trim(),
      },
    });
  }

  async gradeSession(
    teacherId: string,
    sessionId: string,
    dto: GradeMemorizationSessionDto,
  ) {
    const session = await this.prisma.quranMemorizationSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) throw new NotFoundException('Memorization session not found');

    const finalGrade = Number(
      (
        dto.accuracyScore * 0.4 +
        dto.fluencyScore * 0.3 +
        dto.tajweedScore * 0.3
      ).toFixed(2),
    );

    return this.prisma.quranMemorizationSession.update({
      where: { id: sessionId },
      data: {
        teacherId,
        status: 'COMPLETED',
        completedAt: new Date(),
        accuracyScore: dto.accuracyScore,
        fluencyScore: dto.fluencyScore,
        tajweedScore: dto.tajweedScore,
        finalGrade,
        mistakesCount: dto.mistakesCount ?? 0,
        promptsCount: dto.promptsCount ?? 0,
        teacherNotes: dto.teacherNotes?.trim(),
      },
    });
  }

  listReviews(userId: string) {
    return this.prisma.quranReviewSchedule.findMany({
      where: { userId },
      orderBy: [{ isCompleted: 'asc' }, { scheduledDate: 'asc' }],
    });
  }

  createReview(userId: string, dto: CreateReviewScheduleDto) {
    return this.prisma.quranReviewSchedule.create({
      data: {
        publicId: this.publicId('qrv'),
        userId,
        planId: dto.planId,
        surahNumber: dto.surahNumber,
        fromAyah: dto.fromAyah,
        toAyah: dto.toAyah,
        scheduledDate: new Date(dto.scheduledDate),
        priority: dto.priority ?? 'NORMAL',
        repetition: dto.repetition ?? 1,
        notes: dto.notes?.trim(),
      },
    });
  }

  async completeReview(userId: string, reviewId: string) {
    const result = await this.prisma.quranReviewSchedule.updateMany({
      where: { id: reviewId, userId, isCompleted: false },
      data: { isCompleted: true, completedAt: new Date() },
    });

    if (!result.count) throw new NotFoundException('Review item not found');

    return { completed: true };
  }

  teacherQueue(teacherId: string) {
    return this.prisma.quranMemorizationSession.findMany({
      where: {
        teacherId,
        status: 'SCHEDULED',
      },
      orderBy: { scheduledAt: 'asc' },
    });
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
