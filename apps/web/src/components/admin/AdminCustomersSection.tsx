'use client';

import {
  TEMPLATES,
  normalizeTemplateId,
  type CardStatus,
  type SubscriptionStatus,
} from '@smartcard/shared';
import {
  Award,
  Ban,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { AdminCardRow, AdminCustomerRow } from '@/lib/admin-data';
import { CardCommunitiesManagerModal } from './CardCommunitiesManagerModal';

interface AdminCustomersSectionProps {
  customers: AdminCustomerRow[];
  cards: AdminCardRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: { tone: 'success' | 'error'; text: string }) => void;
}

export function AdminCustomersSection({
  customers,
  cards,
  onRefresh,
  onNotify,
}: AdminCustomersSectionProps) {
  const [viewMode, setViewMode] = useState<'customers' | 'cards'>('customers');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CardStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [communitiesCard, setCommunitiesCard] = useState<AdminCardRow | null>(null);

  const [editingCustomer, setEditingCustomer] = useState<AdminCustomerRow | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editPlan, setEditPlan] = useState('free');
  const [editSubStatus, setEditSubStatus] = useState<SubscriptionStatus>('active');
  const [editExpiry, setEditExpiry] = useState('');
  const [editBlocked, setEditBlocked] = useState(false);

  const openEditModal = (customer: AdminCustomerRow) => {
    setEditingCustomer(customer);
    setEditName(customer.full_name || '');
    setEditPhone(customer.phone || '');
    setEditPlan(customer.plan || 'free');
    setEditSubStatus(customer.subscription_status || 'active');
    setEditExpiry(
      customer.subscription_expires_at
        ? customer.subscription_expires_at.slice(0, 10)
        : ''
    );
    setEditBlocked(Boolean(customer.is_blocked));
  };

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.full_name || '').toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.plan || '').toLowerCase().includes(q) ||
        c.cards.some(
          (card) =>
            card.full_name.toLowerCase().includes(q) ||
            (card.slug || '').toLowerCase().includes(q)
        )
    );
  }, [customers, search]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.full_name.toLowerCase().includes(q) ||
        (c.slug || '').toLowerCase().includes(q) ||
        (c.company || '').toLowerCase().includes(q) ||
        (c.owner?.email || '').toLowerCase().includes(q)
      );
    });
  }, [cards, search, statusFilter]);

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setBusyId(editingCustomer.id);
    try {
      const res = await fetch(`/api/admin/customers/${editingCustomer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: editName,
          phone: editPhone || null,
          plan: editPlan,
          subscription_status: editSubStatus,
          subscription_expires_at: editExpiry
            ? new Date(`${editExpiry}T23:59:59Z`).toISOString()
            : null,
          is_blocked: editBlocked,
          deactivate_cards: editBlocked,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Could not update customer.' });
        return;
      }
      setEditingCustomer(null);
      await onRefresh();
      onNotify({ tone: 'success', text: 'Customer updated successfully.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBlock = async (customer: AdminCustomerRow) => {
    const nextBlocked = !customer.is_blocked;
    setBusyId(customer.id);
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          is_blocked: nextBlocked,
          deactivate_cards: nextBlocked,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Failed to update block status.' });
        return;
      }
      await onRefresh();
      onNotify({
        tone: 'success',
        text: nextBlocked
          ? `${customer.email} blocked and active cards deactivated.`
          : `${customer.email} unblocked.`,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCardStatus = async (cardId: string, currentStatus: CardStatus) => {
    const nextStatus: CardStatus =
      currentStatus === 'published' ? 'deactivated' : 'published';
    setBusyId(cardId);
    try {
      const res = await fetch(`/api/admin/cards/${cardId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        await onRefresh();
        onNotify({
          tone: 'success',
          text: `Card ${nextStatus === 'published' ? 'activated' : 'deactivated'}.`,
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleChangeTemplate = async (cardId: string, templateId: string) => {
    setBusyId(cardId);
    try {
      const res = await fetch(`/api/admin/cards/${cardId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template_id: templateId }),
      });
      if (res.ok) {
        await onRefresh();
        onNotify({ tone: 'success', text: 'Card template updated.' });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCard = async (card: AdminCardRow) => {
    if (!confirm(`Delete card "${card.full_name}" (/card/${card.slug}) permanently?`)) {
      return;
    }
    setBusyId(card.id);
    try {
      const res = await fetch(`/api/admin/cards/${card.id}`, { method: 'DELETE' });
      if (res.ok) {
        await onRefresh();
        onNotify({ tone: 'success', text: 'Card deleted.' });
      }
    } finally {
      setBusyId(null);
    }
  };

  const copyCardUrl = async (slug: string) => {
    const url = `${window.location.origin}/card/${slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Sub-view switcher & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setViewMode('customers')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              viewMode === 'customers'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            Customers ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              viewMode === 'cards'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            All Cards ({cards.length})
          </button>
        </div>

        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search customers, emails, slugs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        {viewMode === 'cards' ? (
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'published', 'draft', 'deactivated'] as const).map((st) => (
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
          </div>
        ) : null}
      </div>

      {viewMode === 'customers' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Plan & Status</th>
                  <th className="px-4 py-3.5">Customer Cards & URLs</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                      No customers match your search.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer) => (
                    <tr key={customer.id} className="align-top hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-900">
                            {customer.full_name || 'Unnamed Customer'}
                          </p>
                          {customer.is_blocked ? (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700">
                              Blocked
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-slate-600">{customer.email}</p>
                        {customer.phone ? (
                          <p className="text-[11px] text-slate-400">{customer.phone}</p>
                        ) : null}
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 font-bold uppercase text-blue-700">
                          {customer.plan || 'free'}
                        </span>
                        <p className="mt-1 font-medium capitalize text-slate-600">
                          Status: {customer.subscription_status || 'active'}
                        </p>
                        {customer.subscription_expires_at ? (
                          <p className="text-[11px] text-slate-400">
                            Expires:{' '}
                            {new Date(customer.subscription_expires_at).toLocaleDateString()}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-3.5">
                        {customer.cards.length === 0 ? (
                          <span className="text-xs text-slate-400">No cards yet</span>
                        ) : (
                          <div className="space-y-2">
                            {customer.cards.map((c) => (
                              <div
                                key={c.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-800">
                                    {c.full_name}
                                  </p>
                                  {c.slug ? (
                                    <div className="flex items-center gap-1.5">
                                      <a
                                        href={`/card/${c.slug}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                                      >
                                        /card/{c.slug}
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                      <button
                                        type="button"
                                        onClick={() => copyCardUrl(c.slug!)}
                                        className="text-slate-400 hover:text-slate-700"
                                        title="Copy Card URL"
                                      >
                                        {copiedSlug === c.slug ? (
                                          <Check className="h-3 w-3 text-emerald-600" />
                                        ) : (
                                          <Copy className="h-3 w-3" />
                                        )}
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-slate-400">No slug</span>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  disabled={busyId === c.id}
                                  onClick={() => handleToggleCardStatus(c.id, c.status)}
                                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                                    c.status === 'published'
                                      ? 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                                      : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  }`}
                                >
                                  {c.status === 'published' ? (
                                    <>
                                      <PauseCircle className="h-3 w-3" />
                                      Deactivate
                                    </>
                                  ) : (
                                    <>
                                      <PlayCircle className="h-3 w-3" />
                                      Activate
                                    </>
                                  )}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(customer)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === customer.id}
                            onClick={() => handleToggleBlock(customer)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                              customer.is_blocked
                                ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                            }`}
                          >
                            {customer.is_blocked ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Unblock
                              </>
                            ) : (
                              <>
                                <Ban className="h-3.5 w-3.5" />
                                Block
                              </>
                            )}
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
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Card & Owner</th>
                  <th className="px-4 py-3.5">Public URL</th>
                  <th className="px-4 py-3.5">Template</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Metrics</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCards.map((card) => (
                  <tr key={card.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">{card.full_name}</p>
                      <p className="text-xs text-slate-500">
                        {card.job_title}
                        {card.company ? ` • ${card.company}` : ''}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Owner: {card.owner?.email || card.user_id}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      {card.slug ? (
                        <a
                          href={`/card/${card.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                        >
                          /card/{card.slug}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        disabled={busyId === card.id}
                        value={normalizeTemplateId(card.template_id)}
                        onChange={(e) => handleChangeTemplate(card.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        {TEMPLATES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                          card.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700'
                            : card.status === 'deactivated'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {card.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div>{card.views_count} views</div>
                      <div className="text-emerald-600">
                        {card.whatsapp_clicks_count} WhatsApp
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCommunitiesCard(card)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          <Award className="h-3.5 w-3.5" />
                          Communities
                        </button>
                        <button
                          type="button"
                          disabled={busyId === card.id}
                          onClick={() => handleToggleCardStatus(card.id, card.status)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                            card.status === 'published'
                              ? 'border border-amber-200 bg-amber-50 text-amber-700'
                              : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {card.status === 'published' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === card.id}
                          onClick={() => handleDeleteCard(card)}
                          className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {editingCustomer ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setEditingCustomer(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                Edit Customer
              </h3>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Full Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Phone
                </label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Plan
                  </label>
                  <select
                    value={editPlan}
                    onChange={(e) => setEditPlan(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                    <option value="business">Business</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Subscription Status
                  </label>
                  <select
                    value={editSubStatus}
                    onChange={(e) =>
                      setEditSubStatus(e.target.value as SubscriptionStatus)
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="trial">Trial</option>
                    <option value="expired">Expired</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Subscription Expiry Date
                </label>
                <input
                  type="date"
                  value={editExpiry}
                  onChange={(e) => setEditExpiry(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                <input
                  type="checkbox"
                  checked={editBlocked}
                  onChange={(e) => setEditBlocked(e.target.checked)}
                />
                Block this customer and deactivate published cards
              </label>

              <button
                type="submit"
                disabled={busyId === editingCustomer.id}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {busyId === editingCustomer.id ? 'Saving...' : 'Save Customer'}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {communitiesCard ? (
        <CardCommunitiesManagerModal
          cardId={communitiesCard.id}
          cardName={communitiesCard.full_name}
          cardSlug={communitiesCard.slug}
          onClose={() => setCommunitiesCard(null)}
          onNotify={onNotify}
        />
      ) : null}
    </div>
  );
}
