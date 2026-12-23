export interface ApiErrorShape {
  message?: string;
  response?: {
    status?: number;
    data?: {
      detail?: string;
    };
  };
}

/** Extract a human-readable error message from an unknown thrown value or Axios error. */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const apiErr = err as ApiErrorShape;
    const detail = apiErr.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }
    if (typeof apiErr.message === 'string' && apiErr.message.trim()) {
      return apiErr.message;
    }
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return fallback;
}

/** Extract an HTTP status code from an unknown thrown value if present. */
export function getApiErrorStatus(err: unknown): number | undefined {
  if (err && typeof err === 'object') {
    return (err as ApiErrorShape).response?.status;
  }
  return undefined;
}
