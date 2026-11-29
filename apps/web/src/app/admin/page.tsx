import { redirect } from 'next/navigation';
import React from 'react';
import { AdminAccessDenied } from '@/components/AdminAccessDenied';
import { AdminDashboard } from '@/components/AdminDashboard';
import { verifyAdminSession } from '@/lib/admin-auth';
import { fetchAdminDashboardData } from '@/lib/admin-data';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const auth = await verifyAdminSession();

  if (!auth.authenticated) {
    redirect('/admin/login');
  }

  if (!auth.isAdmin || !auth.profile) {
    return (
      <AdminAccessDenied
        userEmail={auth.userEmail}
        currentRole={auth.profile?.role ?? null}
        errorMessage={auth.error}
      />
    );
  }

  const initialData = await fetchAdminDashboardData();

  return (
    <AdminDashboard
      initialData={initialData}
      adminEmail={auth.profile.email}
    />
  );
}
