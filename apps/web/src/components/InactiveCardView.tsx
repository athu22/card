import { PauseCircle } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

export function InactiveCardView({
  status,
}: {
  status: 'draft' | 'deactivated';
}) {
  const isDraft = status === 'draft';

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <PauseCircle className="h-7 w-7" />
        </div>
        <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-700">
          {isDraft ? 'Unpublished Draft' : 'Card Deactivated'}
        </span>
        <h1 className="mt-3 text-xl font-extrabold text-slate-900">
          Digital Business Card Inactive
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {isDraft
            ? 'This digital business card has been reserved by its owner and has not been published live yet.'
            : 'Public access to this digital business card has been temporarily paused or deactivated by the card owner.'}
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Back to SmartCard Pro
          </Link>
          <Link
            href="/templates"
            className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Browse Templates
          </Link>
        </div>
      </div>
    </div>
  );
}
