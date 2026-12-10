import { z } from 'zod';

export const ATTENDANCE_STATUSES = ['PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE', 'HOLIDAY', 'WEEKEND'] as const;
export const ATTENDANCE_SOURCES = ['WEB', 'MANUAL', 'BIOMETRIC', 'API'] as const;

export const checkInSchema = z.object({
  employeeId: z.string().uuid().optional(),
  notes: z.string().max(300).optional(),
});

export const manualAttendanceSchema = z.object({
  employeeId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  status: z.enum(ATTENDANCE_STATUSES),
  checkInAt: z.string().datetime().optional(),
  checkOutAt: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
});

export type CheckInInput = z.infer<typeof checkInSchema>;
export type ManualAttendanceInput = z.infer<typeof manualAttendanceSchema>;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];
export type AttendanceSource = (typeof ATTENDANCE_SOURCES)[number];
