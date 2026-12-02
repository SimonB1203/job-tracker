import { z } from 'zod';
import { applicationStatus } from '../db/schema.js';

// Réutilise les valeurs de l'enum défini dans le schéma de la base
export const statusSchema = z.enum(applicationStatus.enumValues);

// Date au format "2026-12-01"
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format attendu : AAAA-MM-JJ');

export const listApplicationsQuery = z.object({
  status: statusSchema.optional(),
});

// Les champs facultatifs acceptent aussi null, pour pouvoir les vider avec PATCH
export const createApplicationBody = z.object({
  companyId: z.number().int().positive(),
  position: z.string().trim().min(1).max(200),
  jobUrl: z.string().url().nullable().optional(),
  status: statusSchema.optional(),
  salary: z.string().trim().max(100).nullable().optional(),
  appliedAt: isoDate.nullable().optional(),
  followUpAt: isoDate.nullable().optional(),
});

export const updateApplicationBody = createApplicationBody.partial();

// Déplacement dans le kanban : nouvelle colonne + position dans la colonne
export const moveApplicationBody = z.object({
  status: statusSchema,
  sortOrder: z.number().int().min(0),
});
