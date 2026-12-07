import { z } from 'zod';

export const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(255).optional().nullable(),
  permissionIds: z.array(z.number().int().positive()).default([]),
});

export const updateRoleSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(255).optional().nullable(),
  permissionIds: z.array(z.number().int().positive()).optional(),
});

export const createPermissionSchema = z.object({
  code: z.string().trim().min(3).max(100).regex(/^[a-z0-9._-]+$/i, 'Invalid permission code'),
  name: z.string().trim().min(2).max(120),
  module: z.string().trim().min(2).max(60),
  description: z.string().trim().min(4).max(255),
});
