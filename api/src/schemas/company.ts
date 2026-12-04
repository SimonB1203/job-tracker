import { z } from 'zod';

// Paramètre :id dans l'URL ("12" → 12)
export const idParams = z.object({
  id: z.coerce.number().int().positive(),
});

export const listCompaniesQuery = z.object({
  search: z.string().trim().optional(),
});

// Les champs facultatifs acceptent aussi null, pour pouvoir les vider avec PATCH
export const createCompanyBody = z.object({
  name: z.string().trim().min(1).max(200),
  website: z.string().url().nullable().optional(),
  location: z.string().trim().max(200).nullable().optional(),
});

// Pour PATCH : les mêmes champs, mais tous facultatifs
export const updateCompanyBody = createCompanyBody.partial();
