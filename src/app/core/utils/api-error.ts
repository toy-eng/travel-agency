import { HttpErrorResponse } from '@angular/common/http';
import type { ApiErrorResponse } from '../models/api-error.model';

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<ApiErrorResponse>;

  return (
    candidate.success === false &&
    typeof candidate.message === 'string' &&
    candidate.message.trim().length > 0 &&
    typeof candidate.code === 'string'
  );
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse && isApiErrorResponse(error.error)) {
    return error.error.message;
  }

  return fallback;
}
