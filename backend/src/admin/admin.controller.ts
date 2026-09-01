import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/permissions.decorator';
import { PermissionsGuard } from '../rbac/permissions.guard';
import { AdminService } from './admin.service';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @RequirePermissions('admin.dashboard.read')
  @Get('dashboard')
  dashboard() {
    return this.admin.dashboard();
  }

  @RequirePermissions('users.read')
  @Get('users')
  users(@Query() query: ListUsersQueryDto) {
    return this.admin.listUsers(query);
  }

  @RequirePermissions('rbac.read')
  @Get('roles')
  roles() {
    return this.admin.listRoles();
  }

  @RequirePermissions('users.manage')
  @Patch('users/:userId/status')
  updateStatus(
    @Param('userId') userId: string,
    @Body() dto: UpdateUserStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.admin.updateUserStatus(userId, dto, request.auth.sub);
  }

  @RequirePermissions('rbac.assign')
  @Patch('users/:userId/role')
  updateRole(
    @Param('userId') userId: string,
    @Body() dto: UpdateUserRoleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.admin.updateUserRole(userId, dto, request.auth.sub);
  }

  @RequirePermissions('audit.read')
  @Get('audit-logs')
  auditLogs(@Query('limit') limit?: string) {
    return this.admin.listAuditLogs(limit ? Number(limit) : 50);
  }
}
