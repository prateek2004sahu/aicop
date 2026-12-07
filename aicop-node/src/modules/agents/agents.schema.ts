import { z } from 'zod';

export const createAgentSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  mobile: z.string().trim().regex(/^[0-9]{10}$/, 'Mobile must be a 10-digit number'),
  email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  gender: z.enum(['Male', 'Female', 'Other']),
  dob: z.string().nullable().optional(),
  address: z.string().trim().min(2).max(255),
  districtId: z.number().int().positive(),
  divisionId: z.number().int().positive(),
  subDivisionId: z.number().int().positive(),
  circleId: z.number().int().positive(),
  policeStationId: z.number().int().positive(),
  status: z.enum(['Active', 'Inactive', 'Pending']).default('Active'),
  isNomination: z.boolean().default(false),
  nominationNotes: z.string().trim().max(500).optional().nullable(),
});

export const updateAgentSchema = createAgentSchema.partial();

export const reviewNominationSchema = z.object({
  decision: z.enum(['Approved', 'Rejected']),
  notes: z.string().trim().max(500).optional().nullable(),
});
