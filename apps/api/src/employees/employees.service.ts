import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto, UpdateEmployeeDto } from './employees.dto';

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string, search?: string) {
    return this.prisma.employee.findMany({
      where: {
        organizationId,
        ...(search
          ? {
              OR: [
                { employeeCode: { contains: search, mode: 'insensitive' } },
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { workEmail: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        branch: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, organizationId },
      include: {
        branch: true,
        department: true,
        designation: true,
        shift: true,
        manager: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return employee;
  }

  async create(organizationId: string, actorUserId: string, dto: CreateEmployeeDto) {
    const duplicate = await this.prisma.employee.findFirst({
      where: {
        organizationId,
        OR: [{ employeeCode: dto.employeeCode }, { workEmail: dto.workEmail }],
      },
    });

    if (duplicate) {
      throw new ConflictException('Employee code or work email already exists in this organization');
    }

    return this.prisma.$transaction(async (tx) => {
      const employee = await tx.employee.create({
        data: {
          organizationId,
          employeeCode: dto.employeeCode,
          firstName: dto.firstName,
          lastName: dto.lastName,
          workEmail: dto.workEmail,
          phone: dto.phone,
          joiningDate: new Date(dto.joiningDate),
          employmentType: dto.employmentType ?? 'FULL_TIME',
          status: dto.status ?? 'ACTIVE',
          branchId: dto.branchId,
          departmentId: dto.departmentId,
          designationId: dto.designationId,
          managerId: dto.managerId,
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId,
          actorUserId,
          entityType: 'Employee',
          entityId: employee.id,
          action: 'CREATE',
          metadata: { employeeCode: employee.employeeCode },
        },
      });

      return employee;
    });
  }

  async update(organizationId: string, actorUserId: string, id: string, dto: UpdateEmployeeDto) {
    await this.findOne(organizationId, id);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.employee.update({
        where: { id },
        data: dto,
      });

      await tx.auditLog.create({
        data: {
          organizationId,
          actorUserId,
          entityType: 'Employee',
          entityId: id,
          action: 'UPDATE',
          metadata: { fields: Object.keys(dto) },
        },
      });

      return updated;
    });
  }
}
