import { z } from 'zod';

const policeRanks = [
  'DGP',
  'Addl. DGP',
  'IGP / IG',
  'DIG',
  'SP / SSP',
  'Addl. SP',
  'DSP / ASP',
  'Inspector / CI',
  'SI',
  'ASI',
  'Head Constable',
  'Police Constable',
] as const;

const jurisdictionLevels = [
  'STATE',
  'DISTRICT',
  'DIVISION',
  'SUB_DIVISION',
  'CIRCLE',
  'STATION',
] as const;

export const createUserSchema = z.object({
  username: z.string().trim().min(3).max(80),
  email: z.string().trim().email(),
  password: z.string().min(6).max(100),
  fullName: z.string().trim().min(2).max(150),
  mobile: z.string().trim().min(8).max(20),
  roleId: z.number().int().positive(),
  rankTitle: z.enum(policeRanks).nullable().optional(),
  badgePis: z.string().trim().max(50).nullable().optional(),
  department: z.string().trim().max(100).nullable().optional(),
  supervisorName: z.string().trim().max(150).nullable().optional(),
  joiningDate: z.string().nullable().optional(),
  photoUrl: z.string().trim().max(500).nullable().optional(),
  jurisdictionLevel: z.enum(jurisdictionLevels).default('STATION'),
  districtId: z.number().int().positive().nullable().optional(),
  divisionId: z.number().int().positive().nullable().optional(),
  subDivisionId: z.number().int().positive().nullable().optional(),
  circleId: z.number().int().positive().nullable().optional(),
  policeStationId: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const updateUserSchema = createUserSchema
  .omit({ password: true })
  .partial();

export const resetPasswordSchema = z.object({
  newPassword: z.string().min(6).max(100),
});

export const toggleStatusSchema = z.object({
  isActive: z.boolean(),
});
