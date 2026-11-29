import { TEMPLATES } from '@smartcard/shared';
import {
  CheckCircle2,
  Eye,
  Globe,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { TemplateMiniPreview } from '@/components/templates/TemplateMiniPreview';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              SmartCard Pro
            </span>
          </Link>

          <nav className="flex items-center gap-4">
            <Link
              href="/templates"
              className="hidden text-sm font-semibold text-slate-600 hover:text-slate-900 sm:inline-block"
            >
              Templates
            </Link>
            <a
              href="#how-it-works"
              className="hidden text-sm font-semibold text-slate-600 hover:text-slate-900 sm:inline-block"
            >
              How It Works
            </a>
            <Link
              href="/admin"
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Admin Portal
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700">
            <Globe className="h-3.5 w-3.5" />
            Instant Hosted Digital Business Cards
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-6xl">
            One Mobile App.{' '}
            <span className="text-blue-600">Instant Live Card Website.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Design your digital business card on iOS or Android and publish automatically
            to a fast, custom-hosted link like{' '}
            <code className="rounded bg-slate-100 px-2 py-0.5 text-sm font-semibold text-blue-700">
              /card/rahul-patil
            </code>
            — complete with QR codes, one-tap WhatsApp sharing, and downloadable vCards.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#how-it-works"
              className="rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
            >
              Explore Platform Architecture
            </a>
            <Link
              href="/admin"
              className="rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-900 transition hover:bg-slate-50"
            >
              Open Admin Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Built for Zero-Friction Publishing
          </h2>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            No separate hosting accounts. No manual deployments. Every card is served
            dynamically from one unified edge platform.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Smartphone,
              title: 'Create in Mobile App',
              desc: 'Build and customize your card on Expo iOS & Android with instant image uploads and live template previews.',
            },
            {
              icon: Globe,
              title: 'Automatic Public URL',
              desc: 'Publishing generates a collision-free slug and serves your website immediately at /card/your-name.',
            },
            {
              icon: QrCode,
              title: 'Instant QR Code',
              desc: 'Every published card automatically generates a high-contrast QR code ready to scan or share.',
            },
            {
              icon: MessageCircle,
              title: 'WhatsApp Native Sharing',
              desc: 'Send your card link via WhatsApp in one tap, and let visitors message you directly from your page.',
            },
            {
              icon: CheckCircle2,
              title: 'Real-Time Updates',
              desc: 'Edit your title, phone, or template in the app and your public website reflects changes immediately.',
            },
            {
              icon: ShieldCheck,
              title: 'Instant Deactivation & Admin',
              desc: 'Pause or deactivate any card anytime—taking its public URL offline immediately.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Template Showcase */}
      <section id="templates" className="border-t border-slate-100 bg-slate-50 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
              8 Industry-Ready Website Templates
            </h2>
            <p className="mt-2 text-sm text-slate-500 sm:text-base">
              Switch templates, colors, fonts, button styles, and sections anytime from
              the mobile app—every card updates automatically on its public URL.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
              >
                <Link href={`/templates/${tpl.id}`} className="block">
                  <TemplateMiniPreview template={tpl} />
                </Link>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {tpl.name}
                      </h3>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {tpl.category}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/templates/${tpl.id}`}
                      className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Live Preview
                    </Link>
                    <Link
                      href={`/templates?selected=${tpl.id}`}
                      className={`flex flex-1 items-center justify-center rounded-xl py-2 text-xs font-bold text-white transition ${
                        tpl.tier === 'premium'
                          ? 'bg-violet-600 hover:bg-violet-700'
                          : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      Select
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/templates"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Sparkles className="h-4 w-4" />
              Open Interactive Template Studio
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} SmartCard Pro. Powered by Next.js, Expo & Supabase.
      </footer>
    </div>
  );
}
