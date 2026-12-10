/**
 * 8-tier RBAC role definitions matching the PeopleOS Requirements specification.
 */
export const USER_ROLES = [
  'SYSTEM_ADMIN',
  'ORG_ADMIN',
  'HR_MANAGER',
  'HR_EXECUTIVE',
  'FINANCE_MANAGER',
  'PAYROLL_EXECUTIVE',
  'MANAGER',
  'EMPLOYEE',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  SYSTEM_ADMIN: 'System Administrator',
  ORG_ADMIN: 'Organization Administrator',
  HR_MANAGER: 'HR Manager',
  HR_EXECUTIVE: 'HR Executive',
  FINANCE_MANAGER: 'Finance Manager',
  PAYROLL_EXECUTIVE: 'Payroll Executive',
  MANAGER: 'Manager',
  EMPLOYEE: 'Employee',
};

export const ADMIN_ROLES: readonly UserRole[] = [
  'SYSTEM_ADMIN',
  'ORG_ADMIN',
];

export const HR_ROLES: readonly UserRole[] = [
  'SYSTEM_ADMIN',
  'ORG_ADMIN',
  'HR_MANAGER',
  'HR_EXECUTIVE',
];

export const PAYROLL_ROLES: readonly UserRole[] = [
  'SYSTEM_ADMIN',
  'ORG_ADMIN',
  'FINANCE_MANAGER',
  'PAYROLL_EXECUTIVE',
];
