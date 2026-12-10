import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@peopleos/shared';

export const ROLES_KEY = 'roles';

/**
 * Restricts a controller or route handler to users holding one of the specified roles.
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
