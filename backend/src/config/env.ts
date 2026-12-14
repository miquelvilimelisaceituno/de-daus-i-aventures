import { config } from 'dotenv';
import { z } from 'zod';

config({
  path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
  quiet: true,
});

const FIREBASE_VARS = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'] as const;

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'Ha de ser una URL de PostgreSQL'),
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:4200')
      .transform((value) => value.split(',').map((origin) => origin.trim()).filter(Boolean)),

    FIREBASE_PROJECT_ID: z.string().min(1).optional(),
    FIREBASE_CLIENT_EMAIL: z.email().optional(),
    FIREBASE_PRIVATE_KEY: z
      .string()
      .min(1)
      .transform((key) => key.replace(/\\n/g, '\n'))
      .optional(),
    ANTHROPIC_API_KEY: z.string().min(1).optional(),
    ANTHROPIC_MODEL: z.string().min(1).default('claude-haiku-5-5'),
  })
  .superRefine((vars, ctx) => {
    if (vars.NODE_ENV === 'test') return;
    for (const key of FIREBASE_VARS) {
      if (!vars[key]) {
        ctx.addIssue({ code: 'custom', path: [key], message: 'Obligatòria fora dels tests' });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Variables d'entorn no vàlides:\n" + z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
