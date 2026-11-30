import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React from 'react';
import { InactiveCardView } from '@/components/InactiveCardView';
import { TemplateRenderer } from '@/components/templates/TemplateRenderer';
import {
  getPublicCardLookup,
  getPublicCardUrlForRequest,
  resolveRequestSiteUrl,
} from '@/lib/public-card';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [lookup, siteUrl] = await Promise.all([
    getPublicCardLookup(slug),
    resolveRequestSiteUrl(),
  ]);

  if (lookup.state === 'not_found') {
    return {
      title: 'Card Not Found (404)',
      description: 'This digital business card URL does not exist.',
      robots: { index: false, follow: false },
    };
  }

  if (lookup.state === 'inactive') {
    return {
      title: 'Digital Card Inactive',
      description: 'Public access to this digital business card is currently disabled.',
      robots: { index: false, follow: false },
    };
  }

  const { card } = lookup;
  const publicUrl = `${siteUrl}/card/${card.slug || slug}`;
  const title = card.company
    ? `${card.full_name} — ${card.job_title} at ${card.company}`
    : `${card.full_name} — ${card.job_title}`;
  const descParts = [
    card.tagline || card.bio,
    card.phone ? `Call: ${card.phone}` : null,
    card.services && card.services.length > 0
      ? `Services: ${card.services.slice(0, 4).join(', ')}`
      : null,
  ].filter((v): v is string => Boolean(v && v.trim()));
  const description =
    descParts.join(' • ').slice(0, 240) ||
    `Connect with ${card.full_name} (${card.job_title}) via SmartCard Pro digital business card.`;
  const previewImage = card.avatar_url || card.cover_url || undefined;
  const keywords = [
    card.full_name,
    card.job_title,
    card.company,
    card.business_category,
    'Digital Business Card',
    'SmartCard Pro',
    ...(card.services || []),
  ].filter((v): v is string => Boolean(v));

  let metadataBase: URL | undefined;
  try {
    metadataBase = new URL(siteUrl);
  } catch {
    metadataBase = undefined;
  }

  return {
    metadataBase,
    title,
    description,
    keywords,
    alternates: {
      canonical: publicUrl,
    },
    openGraph: {
      title,
      description,
      url: publicUrl,
      siteName: 'SmartCard Pro',
      type: 'profile',
      images: previewImage
        ? [
            {
              url: previewImage,
              width: 600,
              height: 600,
              alt: `${card.full_name} profile photo`,
            },
          ]
        : undefined,
    },
    twitter: {
      card: previewImage ? 'summary_large_image' : 'summary',
      title,
      description,
      images: previewImage ? [previewImage] : undefined,
    },
  };
}

export default async function PublicCardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lookup = await getPublicCardLookup(slug);

  if (lookup.state === 'not_found') {
    notFound();
  }

  if (lookup.state === 'inactive') {
    return <InactiveCardView status={lookup.status} />;
  }

  const { card } = lookup;
  const publicUrl = await getPublicCardUrlForRequest(card.slug || slug);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: card.full_name,
    jobTitle: card.job_title,
    worksFor: card.company ? { '@type': 'Organization', name: card.company } : undefined,
    description: card.bio || card.tagline || undefined,
    url: publicUrl,
    email: card.email || undefined,
    telephone: card.phone || card.whatsapp || undefined,
    image: card.avatar_url || card.cover_url || undefined,
    sameAs: Object.values(card.social_links || {}).filter(
      (v): v is string => typeof v === 'string' && v.startsWith('http')
    ),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <TemplateRenderer card={card} publicUrl={publicUrl} />
    </>
  );
}
