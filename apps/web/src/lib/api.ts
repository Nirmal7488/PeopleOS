import { useTenantStore } from '@/store/tenant-store';

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, '') || 'http://localhost:3001';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Typed REST client for NestJS endpoints with session cookies and active tenant header.
 */
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${BACKEND_URL}/api${path.startsWith('/') ? path : `/${path}`}`;
  const headers = new Headers(options.headers);
  const activeOrgId = useTenantStore.getState().activeOrganizationId;

  if (activeOrgId && !headers.has('x-organization-id')) {
    headers.set('x-organization-id', activeOrgId);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const raw = await response.text();
  let parsed: unknown = null;
  if (raw) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = raw;
    }
  }

  if (!response.ok) {
    const message =
      typeof parsed === 'object' &&
      parsed !== null &&
      'message' in parsed
        ? Array.isArray((parsed as { message: unknown }).message)
          ? (parsed as { message: string[] }).message.join(', ')
          : String((parsed as { message: unknown }).message)
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return parsed as T;
}
