'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreateEmployeeInput, createEmployeeSchema } from '@peopleos/shared';
import { apiRequest } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { useTenantStore } from '@/store/tenant-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface EmployeeRow {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  status: string;
  joiningDate: string;
  department?: { name: string } | null;
}

export default function EmployeesPage() {
  const { data: session } = useSession();
  const activeOrganizationId = useTenantStore((s) => s.activeOrganizationId);
  const queryClient = useQueryClient();

  const [employeeCode, setEmployeeCode] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);

  const { data: employees, isLoading } = useQuery({
    queryKey: ['employees', activeOrganizationId],
    queryFn: () => apiRequest<EmployeeRow[]>('/employees'),
    enabled: Boolean(session?.user && activeOrganizationId),
  });

  const createEmployee = useMutation({
    mutationFn: (payload: CreateEmployeeInput) =>
      apiRequest<EmployeeRow>('/employees', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setEmployeeCode('');
      setFirstName('');
      setLastName('');
      setWorkEmail('');
      queryClient.invalidateQueries({ queryKey: ['employees', activeOrganizationId] });
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Failed to create employee'),
  });

  if (!session?.user || !activeOrganizationId) {
    return (
      <p className="text-sm text-slate-600">
        Sign in and select an organization to view the employee directory.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Employee Directory</h1>
        <p className="text-sm text-slate-500">
          Onboard employees and track lifecycle records for your organization.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Add Employee</CardTitle>
          <CardDescription>Validated with shared Zod schema before API submission.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              const parsed = createEmployeeSchema.safeParse({
                employeeCode,
                firstName,
                lastName,
                workEmail,
                joiningDate,
              });
              if (!parsed.success) {
                setError(parsed.error.errors[0]?.message || 'Invalid employee details');
                return;
              }
              createEmployee.mutate(parsed.data);
            }}
          >
            <Input
              placeholder="Code (EMP-001)"
              value={employeeCode}
              onChange={(e) => setEmployeeCode(e.target.value)}
            />
            <Input
              placeholder="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <Input
              placeholder="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
            <Input
              type="email"
              placeholder="Work email"
              value={workEmail}
              onChange={(e) => setWorkEmail(e.target.value)}
            />
            <Input
              type="date"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
            />
            <Button type="submit" disabled={createEmployee.isPending}>
              {createEmployee.isPending ? 'Saving...' : 'Add Employee'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Employees ({employees?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading employees...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Code</th>
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 pr-4">Email</th>
                    <th className="py-3 pr-4">Department</th>
                    <th className="py-3 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees?.map((emp) => (
                    <tr key={emp.id}>
                      <td className="py-3 pr-4 font-medium text-slate-900">{emp.employeeCode}</td>
                      <td className="py-3 pr-4">
                        {emp.firstName} {emp.lastName}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{emp.workEmail}</td>
                      <td className="py-3 pr-4 text-slate-600">{emp.department?.name || '—'}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          {emp.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!employees?.length && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        No employees found for this organization yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
