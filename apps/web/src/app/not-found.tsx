import Link from 'next/link';
import React from 'react';

export default function GlobalNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <h1 className="text-5xl font-extrabold text-slate-900">404</h1>
      <p className="mt-2 text-base font-semibold text-slate-700">Page Not Found</p>
      <p className="mt-1 max-w-md text-sm text-slate-500">
        The page you requested does not exist on SmartCard Pro.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
      >
        Return Home
      </Link>
    </div>
  );
}
