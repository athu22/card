'use client';

import type {
  PaymentStatus,
  PaymentTransactionRecord,
  SubscriptionStatus,
} from '@smartcard/shared';
import { Plus, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { AdminCustomerRow } from '@/lib/admin-data';

interface AdminPaymentsSectionProps {
  transactions: PaymentTransactionRecord[];
  customers: AdminCustomerRow[];
  schemaReady: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (msg: { tone: 'success' | 'error'; text: string }) => void;
}

export function AdminPaymentsSection({
  transactions,
  customers,
  schemaReady,
  onRefresh,
  onNotify,
}: AdminPaymentsSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [userId, setUserId] = useState(customers[0]?.id || '');
  const [planName, setPlanName] = useState('Pro Monthly');
  const [amount, setAmount] = useState('499');
  const [currency, setCurrency] = useState('INR');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [subStatus, setSubStatus] = useState<SubscriptionStatus>('active');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (statusFilter !== 'all' && t.payment_status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.plan_name.toLowerCase().includes(q) ||
        (t.customer?.email || '').toLowerCase().includes(q) ||
        (t.customer?.full_name || '').toLowerCase().includes(q) ||
        (t.provider_ref || '').toLowerCase().includes(q)
      );
    });
  }, [transactions, search, statusFilter]);

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setBusyId('new');
    try {
      const res = await fetch('/api/admin/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          plan_name: planName,
          amount: Number(amount),
          currency,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          subscription_status: subStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Could not record payment.' });
        return;
      }
      setModalOpen(false);
      await onRefresh();
      onNotify({ tone: 'success', text: 'Payment transaction recorded.' });
    } finally {
      setBusyId(null);
    }
  };

  const handlePatch = async (
    id: string,
    patch: { payment_status?: PaymentStatus; subscription_status?: SubscriptionStatus }
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/payments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        await onRefresh();
        onNotify({ tone: 'success', text: 'Transaction status updated.' });
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search transactions by customer or plan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'paid', 'pending', 'failed', 'refunded'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize ${
                statusFilter === st
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {st}
            </button>
          ))}
          <button
            type="button"
            disabled={!schemaReady || customers.length === 0}
            onClick={() => {
              setUserId(customers[0]?.id || '');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Record Payment
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Plan & Method</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-4 py-3.5">Payment Status</th>
                <th className="px-4 py-3.5">Subscription Status</th>
                <th className="px-4 py-3.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                    No payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">
                        {tx.customer?.full_name || 'Customer'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {tx.customer?.email || tx.user_id}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-800">{tx.plan_name}</p>
                      <p className="text-[11px] uppercase text-slate-400">
                        {tx.payment_method}
                        {tx.provider_ref ? ` • ${tx.provider_ref}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-slate-900">
                      {tx.currency} {Number(tx.amount).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        disabled={busyId === tx.id}
                        value={tx.payment_status}
                        onChange={(e) =>
                          handlePatch(tx.id, {
                            payment_status: e.target.value as PaymentStatus,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold capitalize"
                      >
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="failed">Failed</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        disabled={busyId === tx.id}
                        value={tx.subscription_status}
                        onChange={(e) =>
                          handlePatch(tx.id, {
                            subscription_status: e.target.value as SubscriptionStatus,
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
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {new Date(tx.paid_at || tx.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                Record Payment Transaction
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTransaction} className="space-y-3">
              <select
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name || c.email} ({c.email})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Plan Name"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  placeholder="Amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={paymentStatus}
                  onChange={(e) =>
                    setPaymentStatus(e.target.value as PaymentStatus)
                  }
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
                <select
                  value={subStatus}
                  onChange={(e) =>
                    setSubStatus(e.target.value as SubscriptionStatus)
                  }
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="trial">Trial</option>
                  <option value="expired">Expired</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={busyId === 'new'}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                {busyId === 'new' ? 'Recording...' : 'Save Transaction'}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
