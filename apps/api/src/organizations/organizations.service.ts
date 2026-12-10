import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateBranchDto,
  CreateDepartmentDto,
  CreateDesignationDto,
  CreateOrganizationDto,
} from './organizations.dto';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async createOrganization(userId: string, dto: CreateOrganizationDto) {
    const existing = await this.prisma.organization.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException('Organization slug is already taken');
    }

    return this.prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          name: dto.name,
          slug: dto.slug,
          industry: dto.industry,
          timezone: dto.timezone || 'Asia/Kolkata',
          currency: dto.currency || 'INR',
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: organization.id,
          userId,
          role: 'ORG_ADMIN',
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId: organization.id,
          actorUserId: userId,
          entityType: 'Organization',
          entityId: organization.id,
          action: 'CREATE',
          metadata: { name: organization.name, slug: organization.slug },
        },
      });

      return organization;
    });
  }

  async getMyContext(userId: string) {
    return this.prisma.organizationMember.findMany({
      where: { userId, isActive: true },
      include: { organization: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getStructure(organizationId: string) {
    const [branches, departments, designations, shifts] = await Promise.all([
      this.prisma.branch.findMany({ where: { organizationId }, orderBy: { name: 'asc' } }),
      this.prisma.department.findMany({ where: { organizationId }, orderBy: { name: 'asc' } }),
      this.prisma.designation.findMany({ where: { organizationId }, orderBy: { title: 'asc' } }),
      this.prisma.shift.findMany({ where: { organizationId }, orderBy: { name: 'asc' } }),
    ]);

    return { branches, departments, designations, shifts };
  }

  async createBranch(organizationId: string, dto: CreateBranchDto) {
    return this.prisma.branch.create({
      data: { ...dto, organizationId },
    });
  }

  async createDepartment(organizationId: string, dto: CreateDepartmentDto) {
    return this.prisma.department.create({
      data: { ...dto, organizationId },
    });
  }

  async createDesignation(organizationId: string, dto: CreateDesignationDto) {
    return this.prisma.designation.create({
      data: { ...dto, organizationId },
    });
  }
}
