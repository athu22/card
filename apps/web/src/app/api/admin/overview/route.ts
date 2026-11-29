import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-auth';
import { fetchAdminDashboardData } from '@/lib/admin-data';

export async function GET() {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const payload = await fetchAdminDashboardData();
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Admin overview error' },
      { status: 500 }
    );
  }
}
