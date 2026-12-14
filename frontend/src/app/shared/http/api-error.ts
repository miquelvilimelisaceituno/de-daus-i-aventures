import { HttpErrorResponse } from '@angular/common/http';

export const CONNECTION_ERROR =
  'No s’ha pogut connectar amb el servidor. Comprova la connexió i torna-ho a provar';

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) return CONNECTION_ERROR;
  if (error.status < 400 || error.status >= 500) return fallback;

  const body = error.error as ApiErrorBody | null;
  if (error.status === 400 && body?.fields) {
    const firstField = Object.values(body?.fields ?? {}).flat()[0];
    return firstField ?? body?.general?.[0] ?? fallback;
  }
  return typeof body?.error === 'string' ? body.error : fallback;
}

interface ApiErrorBody {
  error?: unknown;
  fields?: Record<string, string[] | undefined>;
  general?: string[];
}