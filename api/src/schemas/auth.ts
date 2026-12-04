import { z } from 'zod';

// L'e-mail est normalisé (espaces retirés, minuscules) : "Simon@Mail.ch" = "simon@mail.ch"
const email = z.string().trim().toLowerCase().email().max(254);

export const registerBody = z.object({
  email,
  password: z.string().min(8, 'Au moins 8 caractères').max(200),
  name: z.string().trim().min(1).max(100).optional(),
});

export const loginBody = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string(),
});
