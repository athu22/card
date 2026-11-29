'use client';

import {
  CreditCard,
  LayoutDashboard,
  Layers,
  LogOut,
  Palette,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import type { AdminDashboardPayload } from '@/lib/admin-data';
import { createClient } from '@/lib/supabase/client';
import { AdminCustomersSection } from './admin/AdminCustomersSection';
import { AdminPaymentsSection } from './admin/AdminPaymentsSection';
import { AdminSubscriptionsSection } from './admin/AdminSubscriptionsSection';
import { AdminTemplatesSection } from './admin/AdminTemplatesSection';

type AdminTab =
  | 'dashboard'
  | 'customers'
  | 'templates'
  | 'subscriptions'
  | 'payments';

export function AdminDashboard({
  initialData,
  adminEmail,
}: {
  initialData: AdminDashboardPayload;
  adminEmail: string;
}) {
  const router = useRouter();
  const [data, setData] = useState<AdminDashboardPayload>(initialData);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  );

  const notify = (msg: { tone: 'success' | 'error'; text: string }) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const refreshData = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as AdminDashboardPayload;
        setData(json);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace('/admin/login');
  };

  const { stats } = data;

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'customers', label: 'Customers & Cards', icon: Users },
    { id: 'templates', label: 'Templates', icon: Palette },
    { id: 'subscriptions', label: 'Subscriptions', icon: Layers },
    { id: 'payments', label: 'Payments', icon: CreditCard },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">
                SmartCard Pro — Super Admin
              </h1>
              <p className="text-xs text-slate-500">Signed in as {adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={refreshData}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-slate-100 px-4 sm:px-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {!data.schemaReady ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
            Run{' '}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
              supabase/migrations/0003_super_admin_panel.sql
            </code>{' '}
            in Supabase SQL Editor to enable Template, Subscription Plan, Customer Block, and
            Payment Transaction persistence.
          </div>
        ) : null}

        {toast ? (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
              toast.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {toast.text}
          </div>
        ) : null}

        {activeTab === 'dashboard' ? (
          <div className="space-y-6">
            {/* Primary 6 KPIs */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: 'Total Customers', value: stats.totalCustomers, tone: 'text-slate-900' },
                { label: 'Total Cards', value: stats.totalCards, tone: 'text-slate-900' },
                { label: 'Published Cards', value: stats.publishedCards, tone: 'text-emerald-600' },
                { label: 'Inactive Cards', value: stats.inactiveCards, tone: 'text-amber-600' },
                {
                  label: 'Total Revenue',
                  value: `INR ${stats.totalRevenue.toLocaleString()}`,
                  tone: 'text-blue-600',
                },
                {
                  label: 'Active Subscriptions',
                  value: stats.activeSubscriptions,
                  tone: 'text-violet-600',
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                  <p className={`mt-1 text-2xl font-extrabold ${kpi.tone}`}>{kpi.value}</p>
                </div>
              ))}
            </div>

            {/* Engagement Snapshot */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Platform Traffic & Engagement
                </p>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-blue-50/70 p-4">
                    <p className="text-xs font-semibold text-slate-600">Total Website Views</p>
                    <p className="mt-1 text-2xl font-extrabold text-blue-600">
                      {stats.totalViews}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 p-4">
                    <p className="text-xs font-semibold text-slate-600">WhatsApp Clicks</p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-600">
                      {stats.totalWhatsappClicks}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quick Navigation
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('customers')}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    Manage Customers & Cards →
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('templates')}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    Manage Templates →
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('subscriptions')}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    Manage Subscriptions →
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('payments')}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    View Payments →
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'customers' ? (
          <AdminCustomersSection
            customers={data.customers}
            cards={data.cards}
            onRefresh={refreshData}
            onNotify={notify}
          />
        ) : null}

        {activeTab === 'templates' ? (
          <AdminTemplatesSection
            templates={data.templates}
            schemaReady={data.schemaReady}
            onRefresh={refreshData}
            onNotify={notify}
          />
        ) : null}

        {activeTab === 'subscriptions' ? (
          <AdminSubscriptionsSection
            plans={data.plans}
            subscriptions={data.subscriptions}
            customers={data.customers}
            schemaReady={data.schemaReady}
            onRefresh={refreshData}
            onNotify={notify}
          />
        ) : null}

        {activeTab === 'payments' ? (
          <AdminPaymentsSection
            transactions={data.transactions}
            customers={data.customers}
            schemaReady={data.schemaReady}
            onRefresh={refreshData}
            onNotify={notify}
          />
        ) : null}
      </main>
    </div>
  );
}
