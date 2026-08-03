import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { IsString, MaxLength } from 'class-validator';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from './permissions.decorator';
import { PermissionsGuard } from './permissions.guard';
import { RbacService } from './rbac.service';

class AssignRoleDto {
  @IsString()
  @MaxLength(50)
  roleCode!: string;
}

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/rbac')
export class RbacController {
  constructor(private readonly rbac: RbacService) {}

  @RequirePermissions('rbac.read')
  @Get('roles')
  roles() {
    return this.rbac.listRoles();
  }

  @RequirePermissions('rbac.read')
  @Get('permissions')
  permissions() {
    return this.rbac.listPermissions();
  }

  @RequirePermissions('rbac.assign')
  @Post('users/:userId/roles')
  assignRole(
    @Param('userId') userId: string,
    @Body() dto: AssignRoleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.rbac.assignRole(userId, dto.roleCode, request.auth.sub);
  }
}
