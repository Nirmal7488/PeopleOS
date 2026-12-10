import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { HR_ROLES } from '@peopleos/shared';
import { AuthGuard } from '../auth/auth.guard';
import { RequestAuthContext } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { requireOrganizationId } from '../common/tenant.util';
import { CreateEmployeeDto, UpdateEmployeeDto } from './employees.dto';
import { EmployeesService } from './employees.service';

@Controller('employees')
@UseGuards(AuthGuard, RolesGuard)
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  findAll(@CurrentUser() user: RequestAuthContext, @Query('search') search?: string) {
    return this.employeesService.findAll(requireOrganizationId(user), search);
  }

  @Get(':id')
  findOne(@CurrentUser() user: RequestAuthContext, @Param('id') id: string) {
    return this.employeesService.findOne(requireOrganizationId(user), id);
  }

  @Post()
  @Roles(...HR_ROLES)
  create(@CurrentUser() user: RequestAuthContext, @Body() dto: CreateEmployeeDto) {
    return this.employeesService.create(requireOrganizationId(user), user.userId, dto);
  }

  @Patch(':id')
  @Roles(...HR_ROLES)
  update(
    @CurrentUser() user: RequestAuthContext,
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeDto,
  ) {
    return this.employeesService.update(requireOrganizationId(user), user.userId, id, dto);
  }
}
