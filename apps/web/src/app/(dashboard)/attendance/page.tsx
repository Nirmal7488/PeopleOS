'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { useTenantStore } from '@/store/tenant-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface AttendanceRow {
  id: string;
  date: string;
  status: string;
  source: string;
  checkInAt?: string | null;
  checkOutAt?: string | null;
  workedMinutes?: number | null;
  employee: {
    employeeCode: string;
    firstName: string;
    lastName: string;
  };
}

export default function AttendancePage() {
  const { data: session } = useSession();
  const activeOrganizationId = useTenantStore((s) => s.activeOrganizationId);
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: records, isLoading } = useQuery({
    queryKey: ['attendance', activeOrganizationId],
    queryFn: () => apiRequest<AttendanceRow[]>('/attendance'),
    enabled: Boolean(session?.user && activeOrganizationId),
  });

  const checkInMutation = useMutation({
    mutationFn: () =>
      apiRequest('/attendance/check-in', { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => {
      setFeedback('Checked in successfully.');
      queryClient.invalidateQueries({ queryKey: ['attendance', activeOrganizationId] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : 'Check-in failed'),
  });

  const checkOutMutation = useMutation({
    mutationFn: () =>
      apiRequest('/attendance/check-out', { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => {
      setFeedback('Checked out successfully.');
      queryClient.invalidateQueries({ queryKey: ['attendance', activeOrganizationId] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : 'Check-out failed'),
  });

  if (!session?.user || !activeOrganizationId) {
    return (
      <p className="text-sm text-slate-600">
        Sign in and select an organization to view attendance records.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Attendance Management</h1>
          <p className="text-sm text-slate-500">
            Track daily check-ins, check-outs, and worked hours across your organization.
          </p>
        </div>

        <div className="flex gap-2">
          <Button onClick={() => checkInMutation.mutate()} disabled={checkInMutation.isPending}>
            Check In
          </Button>
          <Button
            variant="outline"
            onClick={() => checkOutMutation.mutate()}
            disabled={checkOutMutation.isPending}
          >
            Check Out
          </Button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700">
          {feedback}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Attendance Records</CardTitle>
          <CardDescription>Tenant-isolated attendance history.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading attendance records...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Employee</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Source</th>
                    <th className="py-3 pr-4">Worked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records?.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {row.employee.employeeCode} — {row.employee.firstName} {row.employee.lastName}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{row.date.slice(0, 10)}</td>
                      <td className="py-3 pr-4">{row.status}</td>
                      <td className="py-3 pr-4 text-slate-500">{row.source}</td>
                      <td className="py-3 pr-4 text-slate-600">
                        {row.workedMinutes != null ? `${(row.workedMinutes / 60).toFixed(2)} hrs` : '—'}
                      </td>
                    </tr>
                  ))}
                  {!records?.length && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        No attendance records found yet.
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
