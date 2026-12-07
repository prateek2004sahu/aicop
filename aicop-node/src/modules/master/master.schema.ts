import { z } from 'zod';

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(32),
  description: z.string().trim().max(255).optional().nullable(),
  severityDefault: z.enum(['Low', 'Medium', 'High', 'Critical']).default('Medium'),
  isActive: z.boolean().default(true),
});

export const districtSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(32),
  stateName: z.string().trim().min(2).max(120).default('Telangana'),
  isActive: z.boolean().default(true),
});

export const divisionSchema = z.object({
  districtId: z.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(32),
  isActive: z.boolean().default(true),
});

export const subDivisionSchema = z.object({
  divisionId: z.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(32),
  isActive: z.boolean().default(true),
});

export const circleSchema = z.object({
  subDivisionId: z.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(32),
  isActive: z.boolean().default(true),
});

const optionalCoordinate = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? null : Number(v)),
    z.number().min(min).max(max).nullable().optional()
  );

export const policeStationSchema = z.object({
  circleId: z.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(32),
  address: z.string().trim().max(255).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  latitude: optionalCoordinate(-90, 90),
  longitude: optionalCoordinate(-180, 180),
  isActive: z.boolean().default(true),
});
