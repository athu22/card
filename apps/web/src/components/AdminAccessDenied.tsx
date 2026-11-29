'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function AdminAccessDenied({
  userEmail,
  currentRole,
  errorMessage,
}: {
  userEmail: string | null;
  currentRole: string | null;
  errorMessage?: string;
}) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleSwitchAccount = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace('/admin/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-extrabold text-slate-900">
          Administrator Access Required
        </h1>
        {userEmail ? (
          <p className="mt-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
            Signed in as <strong>{userEmail}</strong> (role:{' '}
            <code>{currentRole || 'none'}</code>)
          </p>
        ) : null}
        {errorMessage ? (
          <p className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMessage}
          </p>
        ) : null}
        <p className="mt-3 text-sm text-slate-600">
          Promote this user in Supabase (<code>profiles.role = &apos;admin&apos;</code>)
          or sign in with your admin email.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSwitchAccount}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {signingOut ? 'Signing Out...' : 'Switch Account'}
          </button>
          <Link
            href="/"
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
