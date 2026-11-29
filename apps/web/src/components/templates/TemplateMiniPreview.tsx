import type { TemplateDefinition } from '@smartcard/shared';
import React from 'react';

export function TemplateMiniPreview({
  template,
}: {
  template: TemplateDefinition;
}) {
  const isCentered =
    template.layoutVariant === 'executive' ||
    template.layoutVariant === 'healthcare' ||
    template.layoutVariant === 'restaurant';

  const buttonRadius =
    template.defaultButtonStyle === 'pill'
      ? 'rounded-full'
      : template.defaultButtonStyle === 'sharp'
      ? 'rounded'
      : 'rounded-lg';

  return (
    <div
      style={{ backgroundColor: template.previewBg }}
      className="relative flex h-44 flex-col justify-between overflow-hidden border-b border-slate-200/60 p-4"
    >
      {/* Top header accent strip */}
      <div
        style={{
          background: template.isDark
            ? `linear-gradient(135deg, ${template.previewSurface}, ${template.previewAccent}55)`
            : `linear-gradient(135deg, ${template.previewAccent}22, ${template.previewAccent}44)`,
        }}
        className="absolute inset-x-0 top-0 h-14"
      />

      <div className="relative z-10 flex items-start justify-between">
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm ${
            template.tier === 'premium' ? 'bg-violet-600' : 'bg-blue-600'
          }`}
        >
          {template.tier}
        </span>
        <span
          style={{
            color: template.previewText,
            backgroundColor: template.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)',
          }}
          className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
        >
          {template.defaultFont} • {template.defaultButtonStyle}
        </span>
      </div>

      {/* Mini card body */}
      <div
        style={{ backgroundColor: template.previewSurface }}
        className={`relative z-10 mt-2 rounded-2xl border p-3 shadow-sm ${
          template.isDark ? 'border-white/10' : 'border-slate-200/80'
        }`}
      >
        <div className={`flex items-center gap-2.5 ${isCentered ? 'flex-col text-center' : ''}`}>
          <div
            style={{ backgroundColor: template.previewAccent }}
            className={`flex h-9 w-9 shrink-0 items-center justify-center text-xs font-extrabold text-white ${
              isCentered ? 'rounded-full' : 'rounded-xl'
            }`}
          >
            RP
          </div>
          <div className="min-w-0 flex-1">
            <p
              style={{ color: template.previewText }}
              className="truncate text-xs font-extrabold"
            >
              Rahul Patil
            </p>
            <p
              style={{ color: template.previewAccent }}
              className="truncate text-[10px] font-semibold"
            >
              {template.category}
            </p>
          </div>
        </div>

        <div className="mt-2.5 flex gap-1.5">
          <div
            style={{ backgroundColor: template.previewAccent }}
            className={`h-4 flex-1 ${buttonRadius}`}
          />
          <div
            style={{ borderColor: template.previewAccent }}
            className={`h-4 flex-1 border ${buttonRadius}`}
          />
        </div>
      </div>
    </div>
  );
}
