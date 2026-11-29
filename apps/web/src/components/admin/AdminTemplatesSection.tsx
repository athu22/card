'use client';

import type {
  ButtonStyleOption,
  FontFamilyOption,
  ManagedTemplateRecord,
  TemplateTier,
} from '@smartcard/shared';
import { Edit3, Plus, Power, Upload, X } from 'lucide-react';
import React, { useState } from 'react';

interface AdminTemplatesSectionProps {
  templates: ManagedTemplateRecord[];
  schemaReady: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (msg: { tone: 'success' | 'error'; text: string }) => void;
}

const EMPTY_FORM: Partial<ManagedTemplateRecord> = {
  id: '',
  name: '',
  category: 'Business',
  tier: 'free',
  description: '',
  preview_image_url: '',
  preview_bg: '#F8FAFC',
  preview_surface: '#FFFFFF',
  preview_accent: '#2563EB',
  preview_text: '#0F172A',
  is_dark: false,
  default_font: 'sans',
  default_button_style: 'rounded',
  layout_variant: 'classic',
  is_active: true,
};

export function AdminTemplatesSection({
  templates,
  schemaReady,
  onRefresh,
  onNotify,
}: AdminTemplatesSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<ManagedTemplateRecord>>(EMPTY_FORM);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sort_order: templates.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (tpl: ManagedTemplateRecord) => {
    setEditingId(tpl.id);
    setForm({ ...tpl, preview_image_url: tpl.preview_image_url || '' });
    setModalOpen(true);
  };

  const handleUploadPreview = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/templates/upload', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Upload failed' });
        return;
      }
      setForm((prev) => ({ ...prev, preview_image_url: json.url }));
      onNotify({ tone: 'success', text: 'Template preview image uploaded.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name?.trim()) return;
    setBusyId(editingId || 'new');
    try {
      const url = editingId
        ? `/api/admin/templates/${encodeURIComponent(editingId)}`
        : '/api/admin/templates';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Could not save template.' });
        return;
      }
      setModalOpen(false);
      await onRefresh();
      onNotify({
        tone: 'success',
        text: editingId ? 'Template updated.' : 'Template created.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickPatch = async (
    tpl: ManagedTemplateRecord,
    patch: Partial<ManagedTemplateRecord>
  ) => {
    setBusyId(tpl.id);
    try {
      const res = await fetch(`/api/admin/templates/${encodeURIComponent(tpl.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Update failed.' });
        return;
      }
      await onRefresh();
      onNotify({ tone: 'success', text: `Updated ${tpl.name}.` });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Template Management ({templates.length})
          </h2>
          <p className="text-xs text-slate-500">
            Add, edit, upload preview images, toggle Free/Premium, or activate/deactivate templates.
          </p>
        </div>
        <button
          type="button"
          disabled={!schemaReady}
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add Template
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm ${
              tpl.is_active ? 'border-slate-200' : 'border-slate-200 opacity-70'
            }`}
          >
            {tpl.preview_image_url ? (
              <img
                src={tpl.preview_image_url}
                alt={tpl.name}
                className="h-32 w-full object-cover"
              />
            ) : (
              <div
                style={{ backgroundColor: tpl.preview_bg }}
                className="flex h-32 flex-col justify-between p-4"
              >
                <div className="flex items-center justify-between">
                  <div
                    style={{ backgroundColor: tpl.preview_accent }}
                    className="h-8 w-8 rounded-xl"
                  />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-white ${
                      tpl.tier === 'premium' ? 'bg-violet-600' : 'bg-blue-600'
                    }`}
                  >
                    {tpl.tier}
                  </span>
                </div>
                <p style={{ color: tpl.preview_text }} className="text-sm font-bold">
                  {tpl.name}
                </p>
              </div>
            )}

            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900">{tpl.name}</h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      tpl.is_active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {tpl.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                  {tpl.category} • {tpl.tier.toUpperCase()}
                </p>
                <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                  {tpl.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={!schemaReady || busyId === tpl.id}
                  onClick={() => openEdit(tpl)}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  <Edit3 className="h-3 w-3" />
                  Edit
                </button>
                <button
                  type="button"
                  disabled={!schemaReady || busyId === tpl.id}
                  onClick={() =>
                    handleQuickPatch(tpl, {
                      tier: tpl.tier === 'premium' ? 'free' : 'premium',
                    })
                  }
                  className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 disabled:opacity-50"
                >
                  {tpl.tier === 'premium' ? 'Set Free' : 'Set Premium'}
                </button>
                <button
                  type="button"
                  disabled={!schemaReady || busyId === tpl.id}
                  onClick={() =>
                    handleQuickPatch(tpl, { is_active: !tpl.is_active })
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                    tpl.is_active
                      ? 'border border-amber-200 bg-amber-50 text-amber-700'
                      : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <Power className="h-3 w-3" />
                  {tpl.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Template Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingId ? `Edit Template: ${form.name}` : 'Add New Template'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Template Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name || ''}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Category *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.category || ''}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Tier
                  </label>
                  <select
                    value={form.tier || 'free'}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, tier: e.target.value as TemplateTier }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="free">Free</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Default Font
                  </label>
                  <select
                    value={form.default_font || 'sans'}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        default_font: e.target.value as FontFamilyOption,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="sans">Sans</option>
                    <option value="serif">Serif</option>
                    <option value="mono">Mono</option>
                    <option value="display">Display</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Button Style
                  </label>
                  <select
                    value={form.default_button_style || 'rounded'}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        default_button_style: e.target.value as ButtonStyleOption,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="rounded">Rounded</option>
                    <option value="pill">Pill</option>
                    <option value="sharp">Sharp</option>
                    <option value="outline">Outline</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description || ''}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-600">
                    Template Preview Image
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-blue-600 hover:underline">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleUploadPreview}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  placeholder="https://... or upload image above"
                  value={form.preview_image_url || ''}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, preview_image_url: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Bg Color
                  </label>
                  <input
                    type="color"
                    value={form.preview_bg || '#F8FAFC'}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, preview_bg: e.target.value }))
                    }
                    className="h-9 w-full rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Accent Color
                  </label>
                  <input
                    type="color"
                    value={form.preview_accent || '#2563EB'}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, preview_accent: e.target.value }))
                    }
                    className="h-9 w-full rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Text Color
                  </label>
                  <input
                    type="color"
                    value={form.preview_text || '#0F172A'}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, preview_text: e.target.value }))
                    }
                    className="h-9 w-full rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(form.is_dark)}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, is_dark: e.target.checked }))
                    }
                  />
                  Dark Theme
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.is_active !== false}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, is_active: e.target.checked }))
                    }
                  />
                  Active Template
                </label>
              </div>

              <button
                type="submit"
                disabled={Boolean(busyId)}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {busyId ? 'Saving...' : editingId ? 'Update Template' : 'Create Template'}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
