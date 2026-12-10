import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserRole } from '@peopleos/shared';
import { fromNodeHeaders } from 'better-auth/node';
import { PrismaService } from '../prisma/prisma.service';
import { auth } from './auth.config';
import { AuthenticatedRequest } from './auth.types';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });

    if (!session?.user) {
      throw new UnauthorizedException('Authentication required');
    }

    const requestedOrgId = request.headers['x-organization-id'];
    const orgId = typeof requestedOrgId === 'string' ? requestedOrgId : undefined;

    const membership = await this.prisma.organizationMember.findFirst({
      where: {
        userId: session.user.id,
        isActive: true,
        ...(orgId ? { organizationId: orgId } : {}),
      },
      orderBy: { createdAt: 'asc' },
    });

    request.authUser = {
      userId: session.user.id,
      email: session.user.email,
      name: session.user.name,
      organizationId: membership?.organizationId ?? null,
      role: (membership?.role as UserRole | undefined) ?? null,
    };

    return true;
  }
}
