'use client';

import type {
  CustomerSubscriptionRecord,
  SubscriptionPlanRecord,
  SubscriptionStatus,
} from '@smartcard/shared';
import { CalendarPlus, Edit3, Plus, Power, X } from 'lucide-react';
import React, { useState } from 'react';
import type { AdminCustomerRow } from '@/lib/admin-data';

interface AdminSubscriptionsSectionProps {
  plans: SubscriptionPlanRecord[];
  subscriptions: CustomerSubscriptionRecord[];
  customers: AdminCustomerRow[];
  schemaReady: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (msg: { tone: 'success' | 'error'; text: string }) => void;
}

export function AdminSubscriptionsSection({
  plans,
  subscriptions,
  customers,
  schemaReady,
  onRefresh,
  onNotify,
}: AdminSubscriptionsSectionProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planName, setPlanName] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [planPrice, setPlanPrice] = useState('499');
  const [planCurrency, setPlanCurrency] = useState('INR');
  const [planDuration, setPlanDuration] = useState('30');
  const [planFeatures, setPlanFeatures] = useState('');

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignCustomerId, setAssignCustomerId] = useState(customers[0]?.id || '');
  const [assignPlanId, setAssignPlanId] = useState(plans[0]?.id || '');
  const [assignStatus, setAssignStatus] = useState<SubscriptionStatus>('active');

  const openCreatePlan = () => {
    setEditingPlanId(null);
    setPlanName('');
    setPlanDesc('');
    setPlanPrice('499');
    setPlanCurrency('INR');
    setPlanDuration('30');
    setPlanFeatures('All Premium Templates, Custom Branding, Lead Capture');
    setPlanModalOpen(true);
  };

  const openEditPlan = (plan: SubscriptionPlanRecord) => {
    setEditingPlanId(plan.id);
    setPlanName(plan.name);
    setPlanDesc(plan.description || '');
    setPlanPrice(String(plan.price));
    setPlanCurrency(plan.currency);
    setPlanDuration(String(plan.duration_days));
    setPlanFeatures((plan.features || []).join(', '));
    setPlanModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId(editingPlanId || 'new-plan');
    try {
      const url = editingPlanId
        ? `/api/admin/plans/${editingPlanId}`
        : '/api/admin/plans';
      const method = editingPlanId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: planName,
          description: planDesc,
          price: Number(planPrice),
          currency: planCurrency,
          duration_days: Number(planDuration),
          features: planFeatures
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Could not save plan.' });
        return;
      }
      setPlanModalOpen(false);
      await onRefresh();
      onNotify({
        tone: 'success',
        text: editingPlanId ? 'Plan updated.' : 'Plan created.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePlanActive = async (plan: SubscriptionPlanRecord) => {
    setBusyId(plan.id);
    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !plan.is_active }),
      });
      if (res.ok) {
        await onRefresh();
        onNotify({ tone: 'success', text: `Plan ${plan.is_active ? 'disabled' : 'activated'}.` });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAssignSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenPlan = plans.find((p) => p.id === assignPlanId) || plans[0];
    if (!assignCustomerId || !chosenPlan) return;
    setBusyId('assign');
    try {
      const res = await fetch('/api/admin/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: assignCustomerId,
          plan_id: chosenPlan.id,
          plan_name: chosenPlan.name,
          plan_slug: chosenPlan.slug,
          duration_days: chosenPlan.duration_days,
          status: assignStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Could not assign subscription.' });
        return;
      }
      setAssignModalOpen(false);
      await onRefresh();
      onNotify({ tone: 'success', text: 'Customer subscription assigned.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateSubscription = async (
    subId: string,
    payload: { status?: SubscriptionStatus; extend_days?: number }
  ) => {
    setBusyId(subId);
    try {
      const res = await fetch(`/api/admin/subscriptions/${subId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await onRefresh();
        onNotify({ tone: 'success', text: 'Subscription updated.' });
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Plans Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Subscription Plans ({plans.length})
            </h2>
            <p className="text-xs text-slate-500">
              Create plans, set pricing, and configure billing duration in days.
            </p>
          </div>
          <button
            type="button"
            disabled={!schemaReady}
            onClick={openCreatePlan}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Create Plan
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-slate-900">{plan.name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      plan.is_active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {plan.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-blue-600">
                  {plan.currency} {Number(plan.price).toLocaleString()}
                  <span className="text-xs font-semibold text-slate-400">
                    {' '}
                    / {plan.duration_days} days
                  </span>
                </p>
                {plan.description ? (
                  <p className="mt-2 text-xs text-slate-600">{plan.description}</p>
                ) : null}
                {plan.features && plan.features.length > 0 ? (
                  <ul className="mt-3 space-y-1 text-xs text-slate-600">
                    {plan.features.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => openEditPlan(plan)}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busyId === plan.id}
                  onClick={() => handleTogglePlanActive(plan)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Power className="h-3.5 w-3.5" />
                  {plan.is_active ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Subscriptions & Expiry */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Customer Subscriptions & Expiry ({subscriptions.length})
            </h2>
            <p className="text-xs text-slate-500">
              Assign plans, extend expiry dates, or expire/cancel active subscriptions.
            </p>
          </div>
          <button
            type="button"
            disabled={!schemaReady || customers.length === 0 || plans.length === 0}
            onClick={() => {
              setAssignCustomerId(customers[0]?.id || '');
              setAssignPlanId(plans[0]?.id || '');
              setAssignModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <CalendarPlus className="h-4 w-4" />
            Assign Subscription
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Plan</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Expiry Date</th>
                  <th className="px-4 py-3.5 text-right">Manage Expiry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subscriptions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                      No subscription records yet. Click &quot;Assign Subscription&quot; above.
                    </td>
                  </tr>
                ) : (
                  subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">
                          {sub.customer?.full_name || 'Customer'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {sub.customer?.email || sub.user_id}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800">
                        {sub.plan_name}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          disabled={busyId === sub.id}
                          value={sub.status}
                          onChange={(e) =>
                            handleUpdateSubscription(sub.id, {
                              status: e.target.value as SubscriptionStatus,
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold capitalize"
                        >
                          <option value="active">Active</option>
                          <option value="trial">Trial</option>
                          <option value="expired">Expired</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {sub.expires_at
                          ? new Date(sub.expires_at).toLocaleDateString()
                          : 'No expiry'}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === sub.id}
                            onClick={() =>
                              handleUpdateSubscription(sub.id, {
                                extend_days: 30,
                                status: 'active',
                              })
                            }
                            className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            +30 Days
                          </button>
                          <button
                            type="button"
                            disabled={busyId === sub.id}
                            onClick={() =>
                              handleUpdateSubscription(sub.id, {
                                extend_days: 365,
                                status: 'active',
                              })
                            }
                            className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-100"
                          >
                            +1 Year
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create / Edit Plan Modal */}
      {planModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setPlanModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingPlanId ? 'Edit Subscription Plan' : 'Create Subscription Plan'}
              </h3>
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSavePlan} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Plan Name (e.g. Pro Monthly)"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Plan description..."
                value={planDesc}
                onChange={(e) => setPlanDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-500">
                    Price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={planPrice}
                    onChange={(e) => setPlanPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-500">
                    Currency
                  </label>
                  <input
                    type="text"
                    required
                    value={planCurrency}
                    onChange={(e) => setPlanCurrency(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-500">
                    Days
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planDuration}
                    onChange={(e) => setPlanDuration(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <input
                type="text"
                placeholder="Features (comma-separated)"
                value={planFeatures}
                onChange={(e) => setPlanFeatures(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={Boolean(busyId)}
                className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                {busyId ? 'Saving...' : editingPlanId ? 'Update Plan' : 'Create Plan'}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {/* Assign Subscription Modal */}
      {assignModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setAssignModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                Assign Subscription
              </h3>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAssignSubscription} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Customer
                </label>
                <select
                  value={assignCustomerId}
                  onChange={(e) => setAssignCustomerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name || c.email} ({c.email})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Plan
                </label>
                <select
                  value={assignPlanId}
                  onChange={(e) => setAssignPlanId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.currency} {p.price} ({p.duration_days}d)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Status
                </label>
                <select
                  value={assignStatus}
                  onChange={(e) =>
                    setAssignStatus(e.target.value as SubscriptionStatus)
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="trial">Trial</option>
                  <option value="expired">Expired</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={busyId === 'assign'}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                {busyId === 'assign' ? 'Assigning...' : 'Assign Plan'}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
