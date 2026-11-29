'use client';

import {
  COMMUNITY_SUGGESTIONS,
  type CommunityLayoutOption,
  type CommunityMembership,
} from '@smartcard/shared';
import {
  ArrowDown,
  ArrowUp,
  Award,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';

interface CardCommunitiesManagerModalProps {
  cardId: string;
  cardName: string;
  cardSlug: string | null;
  onClose: () => void;
  onNotify: (msg: { tone: 'success' | 'error'; text: string }) => void;
}

export function CardCommunitiesManagerModal({
  cardId,
  cardName,
  cardSlug,
  onClose,
  onNotify,
}: CardCommunitiesManagerModalProps) {
  const [loading, setLoading] = useState(true);
  const [communities, setCommunities] = useState<CommunityMembership[]>([]);
  const [sectionTitle, setSectionTitle] = useState('Communities & Associations');
  const [sectionLayout, setSectionLayout] = useState<CommunityLayoutOption>('grid');
  const [sectionEnabled, setSectionEnabled] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Add / Edit form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [chapterName, setChapterName] = useState('');
  const [memberName, setMemberName] = useState('');
  const [membershipId, setMembershipId] = useState('');
  const [showMembershipId, setShowMembershipId] = useState(false);
  const [designation, setDesignation] = useState('Member');
  const [startYear, setStartYear] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [description, setDescription] = useState('');
  const [isVisible, setIsVisible] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [existingImages, setExistingImages] = useState<Array<{ name: string; url: string }>>([]);
  const [showExistingPicker, setShowExistingPicker] = useState(false);

  const loadCommunities = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/cards/${cardId}/communities`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Failed to load communities' });
        return;
      }
      setCommunities(json.communities ?? []);
      if (json.settings) {
        setSectionTitle(json.settings.communities_title || 'Communities & Associations');
        setSectionLayout(json.settings.communities_layout === 'scroll' ? 'scroll' : 'grid');
        setSectionEnabled(json.settings.section_enabled !== false);
      }
    } catch {
      onNotify({ tone: 'error', text: 'Network error loading communities' });
    } finally {
      setLoading(false);
    }
  }, [cardId, onNotify]);

  useEffect(() => {
    loadCommunities();
  }, [loadCommunities]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setShortCode('');
    setLogoUrl('');
    setChapterName('');
    setMemberName(cardName);
    setMembershipId('');
    setShowMembershipId(false);
    setDesignation('Member');
    setStartYear('');
    setWebsiteUrl('');
    setDescription('');
    setIsVisible(true);
  };

  const openAdd = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (item: CommunityMembership) => {
    setEditingId(item.id);
    setName(item.name);
    setShortCode(item.short_code || '');
    setLogoUrl(item.logo_url || '');
    setChapterName(item.chapter_name || '');
    setMemberName(item.member_name || '');
    setMembershipId(item.membership_id || '');
    setShowMembershipId(Boolean(item.show_membership_id));
    setDesignation(item.designation || '');
    setStartYear(item.start_year ? String(item.start_year) : '');
    setWebsiteUrl(item.website_url || '');
    setDescription(item.description || '');
    setIsVisible(item.is_visible);
    setShowForm(true);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`/api/cards/${cardId}/communities/upload`, {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Logo upload failed' });
        return;
      }
      setLogoUrl(json.url);
      onNotify({ tone: 'success', text: 'Logo uploaded successfully' });
    } catch {
      onNotify({ tone: 'error', text: 'Network error uploading logo' });
    } finally {
      setUploading(false);
    }
  };

  const handleLoadExisting = async () => {
    try {
      const res = await fetch(`/api/cards/${cardId}/communities/upload`);
      const json = await res.json();
      if (res.ok) {
        setExistingImages(json.images ?? []);
        setShowExistingPicker(true);
      }
    } catch {
      onNotify({ tone: 'error', text: 'Could not load existing images' });
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        short_code: shortCode.trim(),
        logo_url: logoUrl.trim(),
        chapter_name: chapterName.trim(),
        member_name: memberName.trim(),
        membership_id: membershipId.trim(),
        show_membership_id: showMembershipId,
        designation: designation.trim(),
        start_year: startYear.trim() ? Number(startYear.trim()) : null,
        website_url: websiteUrl.trim(),
        description: description.trim(),
        is_visible: isVisible,
      };

      const res = await fetch(
        editingId
          ? `/api/cards/${cardId}/communities/${editingId}`
          : `/api/cards/${cardId}/communities`,
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Could not save membership' });
        return;
      }
      onNotify({
        tone: 'success',
        text: editingId ? 'Membership updated.' : 'Membership added.',
      });
      setShowForm(false);
      await loadCommunities();
    } catch {
      onNotify({ tone: 'error', text: 'Network error saving membership' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await fetch(`/api/cards/${cardId}/communities`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          communities_title: sectionTitle,
          communities_layout: sectionLayout,
          section_enabled: sectionEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify({ tone: 'error', text: json.error || 'Could not update settings' });
        return;
      }
      onNotify({ tone: 'success', text: 'Community section settings saved.' });
    } catch {
      onNotify({ tone: 'error', text: 'Network error saving settings' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleReorder = async (index: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= communities.length) return;
    const next = [...communities];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setCommunities(next);

    await fetch(`/api/cards/${cardId}/communities`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds: next.map((c) => c.id) }),
    });
  };

  const handleToggleVisible = async (item: CommunityMembership) => {
    const res = await fetch(`/api/cards/${cardId}/communities/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_visible: !item.is_visible }),
    });
    if (res.ok) {
      await loadCommunities();
    }
  };

  const handleDelete = async (item: CommunityMembership) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    const res = await fetch(`/api/cards/${cardId}/communities/${item.id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onNotify({ tone: 'success', text: 'Membership deleted.' });
      await loadCommunities();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Communities & Associations — {cardName}
              </h3>
              <p className="text-xs text-slate-500">
                Manage memberships, logos, order, and visibility
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {cardSlug ? (
              <a
                href={`/card/${cardSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Preview
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Settings Bar */}
        <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                Section Title
              </label>
              <input
                type="text"
                value={sectionTitle}
                onChange={(e) => setSectionTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                Layout
              </label>
              <select
                value={sectionLayout}
                onChange={(e) =>
                  setSectionLayout(e.target.value === 'scroll' ? 'scroll' : 'grid')
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="grid">Grid</option>
                <option value="scroll">Horizontal Scroll</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={sectionEnabled}
                onChange={(e) => setSectionEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Enable section on public card
            </label>
            <button
              type="button"
              disabled={savingSettings}
              onClick={handleSaveSettings}
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>

        {/* Add / Edit Form */}
        {showForm ? (
          <form
            onSubmit={handleSaveItem}
            className="mb-5 rounded-2xl border border-blue-200 bg-blue-50/30 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-slate-900">
                {editingId ? 'Edit Membership' : 'New Community Membership'}
              </h4>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>

            {!editingId ? (
              <div className="flex flex-wrap gap-1.5">
                {COMMUNITY_SUGGESTIONS.map((s) => (
                  <button
                    key={s.short_code}
                    type="button"
                    onClick={() => {
                      setShortCode(s.short_code);
                      setName(s.name);
                      if (s.website_url) setWebsiteUrl(s.website_url);
                    }}
                    className="rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-50"
                  >
                    + {s.short_code}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Logo Upload Row */}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-1">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Preview"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <ImageIcon className="h-5 w-5 text-slate-400" />
                )}
              </div>
              <div className="flex-1 space-y-1.5 min-w-[200px]">
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Logo'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleUploadFile}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleLoadExisting}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Pick Existing
                  </button>
                </div>
                <input
                  type="url"
                  placeholder="Or paste HTTPS logo URL"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            {showExistingPicker ? (
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Existing Uploaded Images
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowExistingPicker(false)}
                    className="text-xs text-slate-500"
                  >
                    Close
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {existingImages.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => {
                        setLogoUrl(img.url);
                        setShowExistingPicker(false);
                      }}
                      className="h-14 w-14 overflow-hidden rounded-lg border border-slate-200 p-1 hover:border-blue-500"
                    >
                      <img
                        src={img.url}
                        alt={img.name}
                        className="h-full w-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Community / Association Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                placeholder="Short Code (e.g. BNI, CREDAI)"
                value={shortCode}
                onChange={(e) => setShortCode(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                placeholder="Chapter / Branch Name"
                value={chapterName}
                onChange={(e) => setChapterName(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                placeholder="Designation (e.g. Member, President)"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                placeholder="Member Name (Optional)"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="number"
                min={1900}
                max={2100}
                placeholder="Start Year (e.g. 2022)"
                value={startYear}
                onChange={(e) => setStartYear(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                placeholder="Website URL (e.g. https://www.bni.com)"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                placeholder="Membership ID (Private by default)"
                value={membershipId}
                onChange={(e) => setMembershipId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <textarea
              rows={2}
              placeholder="Membership description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
            />

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showMembershipId}
                  onChange={(e) => setShowMembershipId(e.target.checked)}
                />
                Show Membership ID publicly
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                />
                Visible on card
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingId ? 'Update Membership' : 'Add Membership'}
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={openAdd}
            className="mb-4 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-blue-300 bg-blue-50/40 py-3 text-xs font-bold text-blue-700 hover:bg-blue-50"
          >
            <Plus className="h-4 w-4" />
            Add Community / Association
          </button>
        )}

        {/* Memberships List */}
        {loading ? (
          <p className="py-8 text-center text-xs text-slate-500">Loading memberships...</p>
        ) : communities.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No communities added for this card yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {communities.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-1">
                    {item.logo_url ? (
                      <img
                        src={item.logo_url}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="text-[10px] font-black text-blue-700">
                        {(item.short_code || item.name.slice(0, 3)).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-slate-900">
                      {item.short_code ? `${item.short_code} — ${item.name}` : item.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {[item.chapter_name, item.designation, item.start_year ? `Since ${item.start_year}` : null]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleReorder(idx, 'up')}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === communities.length - 1}
                    onClick={() => handleReorder(idx, 'down')}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleVisible(item)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                    title={item.is_visible ? 'Hide' : 'Show'}
                  >
                    {item.is_visible ? (
                      <Eye className="h-3.5 w-3.5 text-blue-600" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
