import { UseFormSetError, FieldValues, Path } from 'react-hook-form';
import { ApiErrorResponse } from '../types/api.types';

/**
 * Maps backend Zod 422 validation errors directly to react-hook-form fields
 */
export function mapServerErrorsToForm<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
): string | null {
  const err = error as { response?: { data?: ApiErrorResponse } };
  const errorData = err?.response?.data;

  if (errorData?.errors && Array.isArray(errorData.errors)) {
    errorData.errors.forEach((e) => {
      if (e.field && e.message) {
        setError(e.field as Path<T>, {
          type: 'server',
          message: e.message,
        });
      }
    });
    return errorData.message || 'Validation failed. Please review errors.';
  }

  return errorData?.message || (error as Error)?.message || 'An unexpected error occurred';
}
