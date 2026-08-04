import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMemorizationPlanDto } from './dto/create-plan.dto';
import { CreateReviewScheduleDto } from './dto/create-review.dto';
import { GradeMemorizationSessionDto } from './dto/grade-session.dto';
import { ScheduleMemorizationSessionDto } from './dto/schedule-session.dto';
import { UpdateMemorizationPlanStatusDto } from './dto/update-plan-status.dto';
import { MemorizationService } from './memorization.service';

@UseGuards(JwtAuthGuard)
@Controller('memorization')
export class MemorizationController {
  constructor(private readonly memorization: MemorizationService) {}

  @Get('me/plans')
  listPlans(@Req() request: AuthenticatedRequest) {
    return this.memorization.listPlans(request.auth.sub);
  }

  @Post('me/plans')
  createPlan(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMemorizationPlanDto,
  ) {
    return this.memorization.createPlan(request.auth.sub, dto);
  }

  @Patch('me/plans/:planId/status')
  updatePlanStatus(
    @Req() request: AuthenticatedRequest,
    @Param('planId') planId: string,
    @Body() dto: UpdateMemorizationPlanStatusDto,
  ) {
    return this.memorization.updatePlanStatus(request.auth.sub, planId, dto);
  }

  @Get('me/sessions')
  listSessions(@Req() request: AuthenticatedRequest) {
    return this.memorization.listSessions(request.auth.sub);
  }

  @Post('me/sessions')
  scheduleSession(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ScheduleMemorizationSessionDto,
  ) {
    return this.memorization.scheduleSession(request.auth.sub, dto);
  }

  @Get('me/reviews')
  listReviews(@Req() request: AuthenticatedRequest) {
    return this.memorization.listReviews(request.auth.sub);
  }

  @Post('me/reviews')
  createReview(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateReviewScheduleDto,
  ) {
    return this.memorization.createReview(request.auth.sub, dto);
  }

  @Patch('me/reviews/:reviewId/complete')
  completeReview(
    @Req() request: AuthenticatedRequest,
    @Param('reviewId') reviewId: string,
  ) {
    return this.memorization.completeReview(request.auth.sub, reviewId);
  }

  @Get('teacher/queue')
  teacherQueue(@Req() request: AuthenticatedRequest) {
    return this.memorization.teacherQueue(request.auth.sub);
  }

  @Patch('teacher/sessions/:sessionId/grade')
  gradeSession(
    @Req() request: AuthenticatedRequest,
    @Param('sessionId') sessionId: string,
    @Body() dto: GradeMemorizationSessionDto,
  ) {
    return this.memorization.gradeSession(request.auth.sub, sessionId, dto);
  }
}
