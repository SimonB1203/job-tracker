import { z } from 'zod';

export const noteBody = z.object({
  content: z.string().trim().min(1).max(10_000),
});
