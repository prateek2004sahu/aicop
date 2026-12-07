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

export const createOfficerSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  badgePis: z.string().trim().min(2).max(50),
  rankTitle: z.enum(policeRanks),
  mobile: z.string().trim().regex(/^[0-9]{10}$/, 'Mobile must be a 10-digit number'),
  email: z.string().trim().email(),
  department: z.string().trim().min(2).max(100).default('Law & Order'),
  joiningDate: z.string().nullable().optional(),
  supervisorName: z.string().trim().min(2).max(150),
  districtId: z.number().int().positive(),
  divisionId: z.number().int().positive(),
  subDivisionId: z.number().int().positive(),
  circleId: z.number().int().positive(),
  policeStationId: z.number().int().positive(),
  username: z.string().trim().min(3).max(80),
  password: z.string().min(6).max(100).default('Admin@123'),
  isActive: z.boolean().default(true),
  photoUrl: z.string().trim().max(500).optional().or(z.literal('')).nullable(),
});

export const updateOfficerSchema = createOfficerSchema.omit({ password: true }).partial();
