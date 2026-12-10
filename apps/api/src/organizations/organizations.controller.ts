import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ADMIN_ROLES, HR_ROLES } from '@peopleos/shared';
import { AuthGuard } from '../auth/auth.guard';
import { RequestAuthContext } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { requireOrganizationId } from '../common/tenant.util';
import {
  CreateBranchDto,
  CreateDepartmentDto,
  CreateDesignationDto,
  CreateOrganizationDto,
} from './organizations.dto';
import { OrganizationsService } from './organizations.service';

@Controller('organizations')
@UseGuards(AuthGuard, RolesGuard)
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  createOrganization(
    @CurrentUser() user: RequestAuthContext,
    @Body() dto: CreateOrganizationDto,
  ) {
    return this.organizationsService.createOrganization(user.userId, dto);
  }

  @Get('me')
  getMyContext(@CurrentUser() user: RequestAuthContext) {
    return this.organizationsService.getMyContext(user.userId);
  }

  @Get('structure')
  getStructure(@CurrentUser() user: RequestAuthContext) {
    return this.organizationsService.getStructure(requireOrganizationId(user));
  }

  @Post('branches')
  @Roles(...ADMIN_ROLES)
  createBranch(
    @CurrentUser() user: RequestAuthContext,
    @Body() dto: CreateBranchDto,
  ) {
    return this.organizationsService.createBranch(requireOrganizationId(user), dto);
  }

  @Post('departments')
  @Roles(...HR_ROLES)
  createDepartment(
    @CurrentUser() user: RequestAuthContext,
    @Body() dto: CreateDepartmentDto,
  ) {
    return this.organizationsService.createDepartment(requireOrganizationId(user), dto);
  }

  @Post('designations')
  @Roles(...HR_ROLES)
  createDesignation(
    @CurrentUser() user: RequestAuthContext,
    @Body() dto: CreateDesignationDto,
  ) {
    return this.organizationsService.createDesignation(requireOrganizationId(user), dto);
  }
}
