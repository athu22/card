import type { TemplateDefinition, TemplateId, VisibleSections } from './types';

export const DEFAULT_VISIBLE_SECTIONS: VisibleSections = {
  about: true,
  contact: true,
  services: true,
  social: true,
  map: true,
  inquiry: true,
  communities: true,
};

export const TEMPLATES: TemplateDefinition[] = [
  {
    id: 'classic-professional',
    name: 'Classic Professional',
    category: 'Business',
    tier: 'free',
    description:
      'Clean white card layout with crisp borders, balanced contact grid, and timeless typography.',
    previewBg: '#F8FAFC',
    previewSurface: '#FFFFFF',
    previewAccent: '#2563EB',
    previewText: '#0F172A',
    isDark: false,
    defaultFont: 'sans',
    defaultButtonStyle: 'rounded',
    layoutVariant: 'classic',
  },
  {
    id: 'premium-business',
    name: 'Premium Business',
    category: 'Executive',
    tier: 'premium',
    description:
      'Dark obsidian luxury surfaces with champagne gold accents built for founders and executives.',
    previewBg: '#09090B',
    previewSurface: '#18181B',
    previewAccent: '#D4AF37',
    previewText: '#FAFAFA',
    isDark: true,
    defaultFont: 'serif',
    defaultButtonStyle: 'pill',
    layoutVariant: 'executive',
  },
  {
    id: 'corporate',
    name: 'Corporate',
    category: 'Enterprise',
    tier: 'free',
    description:
      'Structured navy-and-slate enterprise profile featuring company branding and sharp action controls.',
    previewBg: '#EFF6FF',
    previewSurface: '#FFFFFF',
    previewAccent: '#1E3A8A',
    previewText: '#0F172A',
    isDark: false,
    defaultFont: 'sans',
    defaultButtonStyle: 'sharp',
    layoutVariant: 'corporate',
  },
  {
    id: 'creative-portfolio',
    name: 'Creative Portfolio',
    category: 'Design & Media',
    tier: 'premium',
    description:
      'Expressive editorial hero, bold violet highlights, and visual showcase tags for creatives.',
    previewBg: '#FAF5FF',
    previewSurface: '#FFFFFF',
    previewAccent: '#7C3AED',
    previewText: '#1E1B4B',
    isDark: false,
    defaultFont: 'display',
    defaultButtonStyle: 'pill',
    layoutVariant: 'creative',
  },
  {
    id: 'real-estate',
    name: 'Real Estate',
    category: 'Property',
    tier: 'premium',
    description:
      'Architectural showcase layout with prominent Google Maps location links and inquiry focus.',
    previewBg: '#F5F5F4',
    previewSurface: '#FFFFFF',
    previewAccent: '#B45309',
    previewText: '#1C1917',
    isDark: false,
    defaultFont: 'serif',
    defaultButtonStyle: 'rounded',
    layoutVariant: 'realestate',
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    category: 'Medical',
    tier: 'free',
    description:
      'Calm clinical teal-and-white design ideal for doctors, clinics, dentists, and wellness specialists.',
    previewBg: '#F0FDFA',
    previewSurface: '#FFFFFF',
    previewAccent: '#0D9488',
    previewText: '#134E4A',
    isDark: false,
    defaultFont: 'sans',
    defaultButtonStyle: 'pill',
    layoutVariant: 'healthcare',
  },
  {
    id: 'restaurant',
    name: 'Restaurant',
    category: 'Hospitality',
    tier: 'premium',
    description:
      'Warm bistro aesthetic with rich dark-berry tones, menu/services highlights, and map directions.',
    previewBg: '#1C1917',
    previewSurface: '#292524',
    previewAccent: '#EA580C',
    previewText: '#FAFAF9',
    isDark: true,
    defaultFont: 'serif',
    defaultButtonStyle: 'rounded',
    layoutVariant: 'restaurant',
  },
  {
    id: 'freelancer',
    name: 'Freelancer',
    category: 'Independent',
    tier: 'free',
    description:
      'Modern high-contrast bento layout built for solo consultants, developers, and creators.',
    previewBg: '#0F172A',
    previewSurface: '#1E293B',
    previewAccent: '#38BDF8',
    previewText: '#F8FAFC',
    isDark: true,
    defaultFont: 'mono',
    defaultButtonStyle: 'sharp',
    layoutVariant: 'freelancer',
  },
];

export const TEMPLATE_MAP: Record<TemplateId, TemplateDefinition> = TEMPLATES.reduce(
  (acc, tpl) => {
    acc[tpl.id] = tpl;
    return acc;
  },
  {} as Record<TemplateId, TemplateDefinition>
);

const LEGACY_TEMPLATE_ALIASES: Record<string, TemplateId> = {
  'minimalist-executive': 'classic-professional',
  'dark-luxury': 'premium-business',
  'creative-studio': 'creative-portfolio',
  'tech-startup': 'freelancer',
  'modern-classic': 'corporate',
};

export function normalizeTemplateId(id: string | null | undefined): TemplateId {
  if (id && id in TEMPLATE_MAP) {
    return id as TemplateId;
  }
  if (id && id in LEGACY_TEMPLATE_ALIASES) {
    return LEGACY_TEMPLATE_ALIASES[id];
  }
  return 'classic-professional';
}

export function getTemplateById(id: string | null | undefined): TemplateDefinition {
  return TEMPLATE_MAP[normalizeTemplateId(id)];
}
