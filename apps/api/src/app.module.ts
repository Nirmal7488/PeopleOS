import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AttendanceModule } from './attendance/attendance.module';
import { EmployeesModule } from './employees/employees.module';
import { HealthController } from './health/health.controller';
import { OrganizationsModule } from './organizations/organizations.module';
import { PrismaModule } from './prisma/prisma.module';
import { QueueModule } from './queue/queue.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    StorageModule,
    ...(process.env.REDIS_URL ? [QueueModule] : []),
    OrganizationsModule,
    EmployeesModule,
    AttendanceModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
