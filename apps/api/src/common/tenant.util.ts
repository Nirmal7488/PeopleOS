import { ForbiddenException } from '@nestjs/common';
import { RequestAuthContext } from '../auth/auth.types';

/**
 * Ensures the request has an active organization context for multi-tenant isolation.
 */
export function requireOrganizationId(user?: RequestAuthContext): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Active organization membership is required');
  }
  return user.organizationId;
}
