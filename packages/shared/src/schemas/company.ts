import { z } from 'zod';

export const createOrganizationSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  industry: z.string().max(80).optional(),
  timezone: z.string().default('Asia/Kolkata'),
  currency: z.string().length(3).default('INR'),
});

export const createBranchSchema = z.object({
  name: z.string().min(2).max(100),
  code: z.string().min(2).max(20),
  city: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  isHeadquarters: z.boolean().default(false),
});

export const createDepartmentSchema = z.object({
  name: z.string().min(2).max(100),
  code: z.string().min(2).max(20),
  description: z.string().max(500).optional(),
});

export const createDesignationSchema = z.object({
  title: z.string().min(2).max(100),
  code: z.string().min(2).max(20),
  level: z.number().int().min(1).max(20).optional(),
});

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type CreateDesignationInput = z.infer<typeof createDesignationSchema>;
