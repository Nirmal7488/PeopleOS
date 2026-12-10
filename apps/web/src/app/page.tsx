'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2, Clock, ShieldCheck, Users } from 'lucide-react';
import { ROLE_LABELS, UserRole } from '@peopleos/shared';
import { apiRequest } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { useTenantStore } from '@/store/tenant-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface MembershipItem {
  id: string;
  role: UserRole;
  organizationId: string;
  organization: {
    id: string;
    name: string;
    slug: string;
    currency: string;
    timezone: string;
  };
}

export default function HomePage() {
  const { data: session, isPending } = useSession();
  const { activeOrganizationId, setActiveOrganizationId } = useTenantStore();

  const { data: memberships } = useQuery({
    queryKey: ['organizations', 'me'],
    queryFn: () => apiRequest<MembershipItem[]>('/organizations/me'),
    enabled: Boolean(session?.user),
  });

  useEffect(() => {
    if (memberships?.length && !activeOrganizationId) {
      setActiveOrganizationId(memberships[0].organizationId);
    }
  }, [memberships, activeOrganizationId, setActiveOrganizationId]);

  if (isPending) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading workspace...</div>;
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-3xl py-12 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          Multi-Tenant HRMS & Payroll Platform
        </span>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          PeopleOS Workforce Operating System
        </h1>
        <p className="mt-4 text-lg text-slate-600">
          Centralize organization structure, employee lifecycle, attendance tracking, and payroll
          operations in one modular platform.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/signup">
            <Button size="lg" className="gap-2">
              Create Workspace
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="lg">
              Sign in
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const activeMembership =
    memberships?.find((m) => m.organizationId === activeOrganizationId) ?? memberships?.[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {session.user.name || session.user.email}
          </h1>
          <p className="text-sm text-slate-500">
            {activeMembership
              ? `${activeMembership.organization.name} · ${ROLE_LABELS[activeMembership.role]}`
              : 'Create or select an organization to get started.'}
          </p>
        </div>

        {memberships && memberships.length > 0 && (
          <select
            value={activeMembership?.organizationId ?? ''}
            onChange={(e) => setActiveOrganizationId(e.target.value)}
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            {memberships.map((m) => (
              <option key={m.id} value={m.organizationId}>
                {m.organization.name} ({ROLE_LABELS[m.role]})
              </option>
            ))}
          </select>
        )}
      </div>

      {!activeMembership ? (
        <Card>
          <CardHeader>
            <CardTitle>Set Up Your Organization</CardTitle>
            <CardDescription>
              You do not belong to an organization yet. Create your company workspace to unlock
              employees, attendance, and payroll modules.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/organization">
              <Button className="gap-2">
                <Building2 className="h-4 w-4" />
                Create Organization
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          <Link href="/organization">
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
                <Building2 className="h-8 w-8 text-blue-600" />
                <CardTitle className="mt-2">Organization Structure</CardTitle>
                <CardDescription>
                  Manage company profile, branches, departments, and designations.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/employees">
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
                <Users className="h-8 w-8 text-emerald-600" />
                <CardTitle className="mt-2">Employee Directory</CardTitle>
                <CardDescription>
                  Onboard employees, assign departments and roles, and track lifecycle status.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/attendance">
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
                <Clock className="h-8 w-8 text-violet-600" />
                <CardTitle className="mt-2">Attendance Tracking</CardTitle>
                <CardDescription>
                  Record daily check-ins, check-outs, and manual attendance adjustments.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>
      )}
    </div>
  );
}
