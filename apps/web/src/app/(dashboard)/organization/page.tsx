'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createBranchSchema, createDepartmentSchema, createOrganizationSchema } from '@peopleos/shared';
import { apiRequest } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { useTenantStore } from '@/store/tenant-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface StructureResponse {
  branches: { id: string; name: string; code: string; city?: string | null }[];
  departments: { id: string; name: string; code: string }[];
  designations: { id: string; title: string; code: string }[];
}

export default function OrganizationPage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { activeOrganizationId, setActiveOrganizationId } = useTenantStore();

  const [orgName, setOrgName] = useState('');
  const [orgSlug, setOrgSlug] = useState('');
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data: structure, isLoading } = useQuery({
    queryKey: ['organization', 'structure', activeOrganizationId],
    queryFn: () => apiRequest<StructureResponse>('/organizations/structure'),
    enabled: Boolean(session?.user && activeOrganizationId),
  });

  const createOrg = useMutation({
    mutationFn: (payload: { name: string; slug: string }) =>
      apiRequest<{ id: string }>('/organizations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (org) => {
      setActiveOrganizationId(org.id);
      setOrgName('');
      setOrgSlug('');
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : 'Failed to create organization'),
  });

  const createBranch = useMutation({
    mutationFn: (payload: { name: string; code: string }) =>
      apiRequest('/organizations/branches', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setBranchName('');
      setBranchCode('');
      queryClient.invalidateQueries({ queryKey: ['organization', 'structure'] });
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : 'Failed to add branch'),
  });

  const createDepartment = useMutation({
    mutationFn: (payload: { name: string; code: string }) =>
      apiRequest('/organizations/departments', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setDeptName('');
      setDeptCode('');
      queryClient.invalidateQueries({ queryKey: ['organization', 'structure'] });
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : 'Failed to add department'),
  });

  if (!session?.user) {
    return <p className="text-sm text-slate-600">Please sign in to manage your organization.</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Organization Management</h1>
        <p className="text-sm text-slate-500">
          Configure your tenant workspace, branches, and departments.
        </p>
      </div>

      {formError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {formError}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Create New Organization</CardTitle>
          <CardDescription>Creates a new isolated tenant with you as Organization Admin.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-3 sm:grid-cols-3"
            onSubmit={(e) => {
              e.preventDefault();
              setFormError(null);
              const parsed = createOrganizationSchema.safeParse({ name: orgName, slug: orgSlug });
              if (!parsed.success) {
                setFormError(parsed.error.errors[0]?.message || 'Invalid organization input');
                return;
              }
              createOrg.mutate({ name: parsed.data.name, slug: parsed.data.slug });
            }}
          >
            <Input
              placeholder="Organization name"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
            <Input
              placeholder="url-slug (e.g. acme-corp)"
              value={orgSlug}
              onChange={(e) => setOrgSlug(e.target.value)}
            />
            <Button type="submit" disabled={createOrg.isPending}>
              {createOrg.isPending ? 'Creating...' : 'Create Organization'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {activeOrganizationId && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Branches</CardTitle>
              <CardDescription>Physical or remote office locations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setFormError(null);
                  const parsed = createBranchSchema.safeParse({ name: branchName, code: branchCode });
                  if (!parsed.success) {
                    setFormError(parsed.error.errors[0]?.message || 'Invalid branch input');
                    return;
                  }
                  createBranch.mutate({ name: parsed.data.name, code: parsed.data.code });
                }}
              >
                <Input
                  placeholder="Branch name"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                />
                <Input
                  placeholder="Code"
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                  className="w-28"
                />
                <Button type="submit" disabled={createBranch.isPending}>
                  Add
                </Button>
              </form>

              {isLoading ? (
                <p className="text-sm text-slate-500">Loading branches...</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {structure?.branches.map((branch) => (
                    <li key={branch.id} className="flex justify-between py-2">
                      <span className="font-medium text-slate-800">{branch.name}</span>
                      <span className="text-slate-500">{branch.code}</span>
                    </li>
                  ))}
                  {!structure?.branches.length && (
                    <li className="py-2 text-slate-500">No branches added yet.</li>
                  )}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Departments</CardTitle>
              <CardDescription>Functional teams across your organization.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setFormError(null);
                  const parsed = createDepartmentSchema.safeParse({ name: deptName, code: deptCode });
                  if (!parsed.success) {
                    setFormError(parsed.error.errors[0]?.message || 'Invalid department input');
                    return;
                  }
                  createDepartment.mutate({ name: parsed.data.name, code: parsed.data.code });
                }}
              >
                <Input
                  placeholder="Department name"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                />
                <Input
                  placeholder="Code"
                  value={deptCode}
                  onChange={(e) => setDeptCode(e.target.value)}
                  className="w-28"
                />
                <Button type="submit" disabled={createDepartment.isPending}>
                  Add
                </Button>
              </form>

              {isLoading ? (
                <p className="text-sm text-slate-500">Loading departments...</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {structure?.departments.map((dept) => (
                    <li key={dept.id} className="flex justify-between py-2">
                      <span className="font-medium text-slate-800">{dept.name}</span>
                      <span className="text-slate-500">{dept.code}</span>
                    </li>
                  ))}
                  {!structure?.departments.length && (
                    <li className="py-2 text-slate-500">No departments added yet.</li>
                  )}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
