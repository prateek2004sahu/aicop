import { z } from 'zod';

export const incidentStatusEnum = z.enum([
  'Pending',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Escalated',
]);

export const incidentPriorityEnum = z.enum(['Low', 'Medium', 'High', 'Critical']);

export const assignIncidentSchema = z.object({
  assignedType: z.enum(['None', 'Police Officer', 'Agent', 'Department']),
  officerIds: z.array(z.number().int().positive()).optional().default([]),
  agentIds: z.array(z.number().int().positive()).optional().default([]),
  departmentName: z.string().trim().max(120).optional().nullable(),
});

export const updateIncidentStatusSchema = z.object({
  status: incidentStatusEnum,
  note: z.string().trim().max(500).optional().nullable(),
});
