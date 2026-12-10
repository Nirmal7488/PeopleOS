import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CheckInDto, ManualAttendanceDto } from './attendance.dto';

function toUtcDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async findRecords(organizationId: string, employeeId?: string, date?: string) {
    return this.prisma.attendanceRecord.findMany({
      where: {
        organizationId,
        ...(employeeId ? { employeeId } : {}),
        ...(date ? { date: toUtcDateOnly(new Date(date)) } : {}),
      },
      include: {
        employee: {
          select: { id: true, employeeCode: true, firstName: true, lastName: true },
        },
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  }

  private async resolveEmployeeId(organizationId: string, userId: string, requestedEmployeeId?: string) {
    if (requestedEmployeeId) {
      const emp = await this.prisma.employee.findFirst({
        where: { id: requestedEmployeeId, organizationId },
      });
      if (!emp) {
        throw new NotFoundException('Employee not found in this organization');
      }
      return emp.id;
    }

    const linkedEmployee = await this.prisma.employee.findFirst({
      where: { organizationId, userId },
    });
    if (!linkedEmployee) {
      throw new NotFoundException('No employee profile linked to your user account');
    }
    return linkedEmployee.id;
  }

  async checkIn(organizationId: string, userId: string, dto: CheckInDto) {
    const employeeId = await this.resolveEmployeeId(organizationId, userId, dto.employeeId);
    const now = new Date();
    const today = toUtcDateOnly(now);

    const existing = await this.prisma.attendanceRecord.findUnique({
      where: { employeeId_date: { employeeId, date: today } },
    });

    if (existing?.checkInAt) {
      throw new ConflictException('Check-in already recorded for today');
    }

    return this.prisma.attendanceRecord.upsert({
      where: { employeeId_date: { employeeId, date: today } },
      create: {
        organizationId,
        employeeId,
        date: today,
        checkInAt: now,
        status: 'PRESENT',
        source: 'WEB',
        notes: dto.notes,
      },
      update: {
        checkInAt: now,
        status: 'PRESENT',
        notes: dto.notes ?? existing?.notes,
      },
    });
  }

  async checkOut(organizationId: string, userId: string, employeeIdInput?: string) {
    const employeeId = await this.resolveEmployeeId(organizationId, userId, employeeIdInput);
    const now = new Date();
    const today = toUtcDateOnly(now);

    const existing = await this.prisma.attendanceRecord.findUnique({
      where: { employeeId_date: { employeeId, date: today } },
    });

    if (!existing?.checkInAt) {
      throw new BadRequestException('Cannot check out without an active check-in for today');
    }
    if (existing.checkOutAt) {
      throw new ConflictException('Check-out already recorded for today');
    }

    const workedMinutes = Math.max(
      0,
      Math.round((now.getTime() - existing.checkInAt.getTime()) / 60000),
    );

    return this.prisma.attendanceRecord.update({
      where: { id: existing.id },
      data: {
        checkOutAt: now,
        workedMinutes,
      },
    });
  }

  async createManualEntry(organizationId: string, actorUserId: string, dto: ManualAttendanceDto) {
    const employee = await this.prisma.employee.findFirst({
      where: { id: dto.employeeId, organizationId },
    });
    if (!employee) {
      throw new NotFoundException('Employee not found in this organization');
    }

    const targetDate = toUtcDateOnly(new Date(dto.date));
    const checkInAt = dto.checkInAt ? new Date(dto.checkInAt) : null;
    const checkOutAt = dto.checkOutAt ? new Date(dto.checkOutAt) : null;

    if (checkInAt && checkOutAt && checkOutAt <= checkInAt) {
      throw new BadRequestException('Check-out time must be after check-in time');
    }

    const workedMinutes =
      checkInAt && checkOutAt
        ? Math.round((checkOutAt.getTime() - checkInAt.getTime()) / 60000)
        : null;

    return this.prisma.$transaction(async (tx) => {
      const record = await tx.attendanceRecord.upsert({
        where: { employeeId_date: { employeeId: employee.id, date: targetDate } },
        create: {
          organizationId,
          employeeId: employee.id,
          date: targetDate,
          status: dto.status,
          source: 'MANUAL',
          checkInAt,
          checkOutAt,
          workedMinutes,
          notes: dto.notes,
        },
        update: {
          status: dto.status,
          source: 'MANUAL',
          checkInAt,
          checkOutAt,
          workedMinutes,
          notes: dto.notes,
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId,
          actorUserId,
          entityType: 'AttendanceRecord',
          entityId: record.id,
          action: 'MANUAL_UPSERT',
          metadata: { employeeId: employee.id, date: dto.date, status: dto.status },
        },
      });

      return record;
    });
  }
}
