import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { HR_ROLES } from '@peopleos/shared';
import { AuthGuard } from '../auth/auth.guard';
import { RequestAuthContext } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { requireOrganizationId } from '../common/tenant.util';
import { CheckInDto, ManualAttendanceDto } from './attendance.dto';
import { AttendanceService } from './attendance.service';

@Controller('attendance')
@UseGuards(AuthGuard, RolesGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get()
  findRecords(
    @CurrentUser() user: RequestAuthContext,
    @Query('employeeId') employeeId?: string,
    @Query('date') date?: string,
  ) {
    return this.attendanceService.findRecords(requireOrganizationId(user), employeeId, date);
  }

  @Post('check-in')
  checkIn(@CurrentUser() user: RequestAuthContext, @Body() dto: CheckInDto) {
    return this.attendanceService.checkIn(requireOrganizationId(user), user.userId, dto);
  }

  @Post('check-out')
  checkOut(@CurrentUser() user: RequestAuthContext, @Body() dto: CheckInDto) {
    return this.attendanceService.checkOut(requireOrganizationId(user), user.userId, dto.employeeId);
  }

  @Post('manual')
  @Roles(...HR_ROLES)
  createManualEntry(@CurrentUser() user: RequestAuthContext, @Body() dto: ManualAttendanceDto) {
    return this.attendanceService.createManualEntry(
      requireOrganizationId(user),
      user.userId,
      dto,
    );
  }
}
