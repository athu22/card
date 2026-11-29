'use client';

import {
  normalizeUrl,
  sanitizePublicCommunities,
  type BusinessCard,
  type PublicCommunityMembership,
} from '@smartcard/shared';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  X,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { normalizeWebImageSrc } from './CardMedia';

function CommunityLogoBadge({
  item,
  accentColor,
}: {
  item: PublicCommunityMembership;
  accentColor: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = normalizeWebImageSrc(item.logo_url);
  const fallbackLabel = (
    item.short_code?.trim() ||
    item.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') ||
    'CM'
  ).slice(0, 5);

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xs">
      {src && !failed ? (
        <img
          src={src}
          alt={item.name}
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
          loading="lazy"
        />
      ) : (
        <div
          style={{ backgroundColor: `${accentColor}14`, color: accentColor }}
          className="flex h-full w-full items-center justify-center rounded-xl text-[11px] font-black tracking-tight"
        >
          {fallbackLabel}
        </div>
      )}
    </div>
  );
}

function CommunityCardItem({
  item,
  accentColor,
  compact = false,
  onSelect,
}: {
  item: PublicCommunityMembership;
  accentColor: string;
  compact?: boolean;
  onSelect: (item: PublicCommunityMembership) => void;
}) {
  const validWebsite = item.website_url ? normalizeUrl(item.website_url) : '';

  const content = (
    <div
      className={`group flex flex-col items-center text-center rounded-2xl border border-slate-100 bg-white/95 p-3 shadow-xs transition hover:border-slate-200 hover:shadow-sm ${
        compact ? 'w-40 shrink-0 snap-start' : 'w-full'
      }`}
    >
      <div className="relative">
        <CommunityLogoBadge item={item} accentColor={accentColor} />
        {validWebsite ? (
          <span
            className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-slate-100 bg-white text-slate-500 shadow-xs transition group-hover:text-slate-800"
            title="Visit official website"
          >
            <ExternalLink className="h-2.5 w-2.5" />
          </span>
        ) : null}
      </div>

      {item.short_code ? (
        <span
          style={{ color: accentColor }}
          className="mt-2 text-[10px] font-black uppercase tracking-wider"
        >
          {item.short_code}
        </span>
      ) : null}

      <h4
        className={`${
          item.short_code ? 'mt-0.5' : 'mt-2'
        } text-xs font-extrabold text-slate-900 leading-snug line-clamp-2`}
      >
        {item.name}
      </h4>

      {item.chapter_name ? (
        <p className="mt-0.5 flex items-center justify-center gap-1 text-[10px] font-medium text-slate-500 line-clamp-1">
          <MapPin className="h-2.5 w-2.5 shrink-0 opacity-70" />
          <span className="truncate">{item.chapter_name}</span>
        </p>
      ) : null}

      {item.designation ? (
        <span
          style={{ backgroundColor: `${accentColor}12`, color: accentColor }}
          className="mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold"
        >
          {item.designation}
        </span>
      ) : null}

      {item.start_year ? (
        <span className="mt-1 text-[9px] font-semibold text-slate-400">
          Since {item.start_year}
        </span>
      ) : null}

      {item.show_membership_id && item.membership_id ? (
        <span className="mt-1 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-mono font-semibold text-slate-600">
          ID: {item.membership_id}
        </span>
      ) : null}
    </div>
  );

  if (validWebsite && !item.description) {
    return (
      <a
        href={validWebsite}
        target="_blank"
        rel="noopener noreferrer"
        className={compact ? 'shrink-0 snap-start' : 'block'}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        if (item.description || item.member_name) {
          onSelect(item);
        } else if (validWebsite) {
          window.open(validWebsite, '_blank', 'noopener,noreferrer');
        }
      }}
      className={compact ? 'shrink-0 snap-start text-left' : 'block w-full text-left'}
    >
      {content}
    </button>
  );
}

export function CommunitiesSection({
  card,
  accentColor,
}: {
  card: BusinessCard;
  accentColor: string;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [showAllModal, setShowAllModal] = useState(false);
  const [selectedCommunity, setSelectedCommunity] =
    useState<PublicCommunityMembership | null>(null);

  if (card.visible_sections?.communities === false) {
    return null;
  }

  const communities = sanitizePublicCommunities(card.communities);
  if (communities.length === 0) {
    return null;
  }

  const title = card.communities_title?.trim() || 'Communities & Associations';
  const layout = card.communities_layout === 'scroll' ? 'scroll' : 'grid';
  const visibleGridItems = layout === 'grid' ? communities.slice(0, 4) : communities;
  const hasMore = communities.length > 4;

  const scrollBy = (direction: 'left' | 'right') => {
    scrollRef.current?.scrollBy({
      left: direction === 'left' ? -220 : 220,
      behavior: 'smooth',
    });
  };

  return (
    <>
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <Award className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
            <h3 className="text-xs font-black tracking-tight text-slate-900 truncate">
              {title}
            </h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
              {communities.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {layout === 'scroll' && communities.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => scrollBy('left')}
                  aria-label="Scroll communities left"
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 active:scale-95"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollBy('right')}
                  aria-label="Scroll communities right"
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 active:scale-95"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </>
            ) : null}

            {hasMore ? (
              <button
                type="button"
                onClick={() => setShowAllModal(true)}
                className="flex items-center gap-0.5 text-[11px] font-bold hover:underline"
                style={{ color: accentColor }}
              >
                <span>View All</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            ) : null}
          </div>
        </div>

        {layout === 'scroll' ? (
          <div
            ref={scrollRef}
            className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {communities.map((item) => (
              <CommunityCardItem
                key={item.id}
                item={item}
                accentColor={accentColor}
                compact
                onSelect={setSelectedCommunity}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {visibleGridItems.map((item) => (
              <CommunityCardItem
                key={item.id}
                item={item}
                accentColor={accentColor}
                onSelect={setSelectedCommunity}
              />
            ))}
          </div>
        )}

        {layout === 'grid' && hasMore ? (
          <button
            type="button"
            onClick={() => setShowAllModal(true)}
            className="w-full rounded-xl border border-slate-200 bg-white/90 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            View All Communities ({communities.length})
          </button>
        ) : null}
      </div>

      {/* View All Communities Modal */}
      {showAllModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setShowAllModal(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4" style={{ color: accentColor }} />
                <h3 className="text-sm font-black text-slate-900">{title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {communities.map((item) => (
                <CommunityCardItem
                  key={item.id}
                  item={item}
                  accentColor={accentColor}
                  onSelect={(picked) => {
                    setShowAllModal(false);
                    setSelectedCommunity(picked);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Community Detail Modal */}
      {selectedCommunity ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedCommunity(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCommunity(null)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex justify-center">
              <CommunityLogoBadge
                item={selectedCommunity}
                accentColor={accentColor}
              />
            </div>
            {selectedCommunity.short_code ? (
              <p
                style={{ color: accentColor }}
                className="mt-2 text-xs font-black uppercase tracking-wider"
              >
                {selectedCommunity.short_code}
              </p>
            ) : null}
            <h3 className="mt-1 text-base font-black text-slate-900">
              {selectedCommunity.name}
            </h3>
            {selectedCommunity.chapter_name ? (
              <p className="mt-1 text-xs font-semibold text-slate-500">
                {selectedCommunity.chapter_name}
              </p>
            ) : null}
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
              {selectedCommunity.designation ? (
                <span
                  style={{ backgroundColor: `${accentColor}14`, color: accentColor }}
                  className="rounded-full px-3 py-1 text-xs font-bold"
                >
                  {selectedCommunity.designation}
                </span>
              ) : null}
              {selectedCommunity.start_year ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  <Calendar className="h-3 w-3" />
                  Since {selectedCommunity.start_year}
                </span>
              ) : null}
            </div>
            {selectedCommunity.member_name ? (
              <p className="mt-2 text-xs font-semibold text-slate-700">
                Member: {selectedCommunity.member_name}
              </p>
            ) : null}
            {selectedCommunity.show_membership_id &&
            selectedCommunity.membership_id ? (
              <p className="mt-1 text-xs font-mono text-slate-500">
                Membership ID: {selectedCommunity.membership_id}
              </p>
            ) : null}
            {selectedCommunity.description ? (
              <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                {selectedCommunity.description}
              </p>
            ) : null}
            {selectedCommunity.website_url ? (
              <a
                href={normalizeUrl(selectedCommunity.website_url)}
                target="_blank"
                rel="noopener noreferrer"
                style={{ backgroundColor: accentColor }}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
              >
                <span>Visit Official Website</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
