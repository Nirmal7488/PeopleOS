import { UserRole } from '@peopleos/shared';

export interface RequestAuthContext {
  userId: string;
  email: string;
  name: string;
  organizationId: string | null;
  role: UserRole | null;
}

export interface AuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  authUser?: RequestAuthContext;
}
