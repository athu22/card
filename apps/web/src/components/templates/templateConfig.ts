import {
  getTemplateById,
  type ButtonStyleOption,
  type FontFamilyOption,
  type TemplateDefinition,
  type TemplateId,
} from '@smartcard/shared';

export interface WebTemplateStyle {
  pageBg: string;
  cardShell: string;
  headingClass: string;
  textClass: string;
  mutedClass: string;
  surfaceClass: string;
  chipClass: string;
  isDark: boolean;
  layoutVariant: TemplateDefinition['layoutVariant'];
}

export const WEB_TEMPLATE_STYLES: Record<TemplateId, WebTemplateStyle> = {
  'classic-professional': {
    pageBg: 'bg-slate-100',
    cardShell: 'bg-white border-0 sm:border border-slate-200 shadow-none sm:shadow-xl',
    headingClass: 'text-slate-900',
    textClass: 'text-slate-900',
    mutedClass: 'text-slate-500',
    surfaceClass: 'border-slate-200 bg-slate-50/70',
    chipClass: 'border-slate-200 bg-slate-100 text-slate-700',
    isDark: false,
    layoutVariant: 'classic',
  },
  'premium-business': {
    pageBg: 'bg-zinc-950',
    cardShell: 'bg-zinc-900 border-0 sm:border border-amber-500/25 shadow-none sm:shadow-2xl',
    headingClass: 'text-zinc-50',
    textClass: 'text-zinc-100',
    mutedClass: 'text-zinc-400',
    surfaceClass: 'border-zinc-800 bg-zinc-950/70',
    chipClass: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
    isDark: true,
    layoutVariant: 'executive',
  },
  corporate: {
    pageBg: 'bg-blue-50/70',
    cardShell: 'bg-white border-0 sm:border border-blue-200/80 shadow-none sm:shadow-xl',
    headingClass: 'text-slate-950',
    textClass: 'text-slate-900',
    mutedClass: 'text-slate-500',
    surfaceClass: 'border-slate-200 bg-slate-50',
    chipClass: 'border-blue-200 bg-blue-50 text-blue-800',
    isDark: false,
    layoutVariant: 'corporate',
  },
  'creative-portfolio': {
    pageBg: 'bg-violet-50/80',
    cardShell: 'bg-white border-0 sm:border border-violet-200 shadow-none sm:shadow-xl',
    headingClass: 'text-indigo-950',
    textClass: 'text-slate-900',
    mutedClass: 'text-slate-500',
    surfaceClass: 'border-violet-100 bg-violet-50/40',
    chipClass: 'border-violet-200 bg-violet-100/80 text-violet-900',
    isDark: false,
    layoutVariant: 'creative',
  },
  'real-estate': {
    pageBg: 'bg-stone-100',
    cardShell: 'bg-white border-0 sm:border border-stone-200 shadow-none sm:shadow-xl',
    headingClass: 'text-stone-900',
    textClass: 'text-stone-900',
    mutedClass: 'text-stone-500',
    surfaceClass: 'border-stone-200 bg-stone-50/80',
    chipClass: 'border-amber-200 bg-amber-50 text-amber-900',
    isDark: false,
    layoutVariant: 'realestate',
  },
  healthcare: {
    pageBg: 'bg-teal-50/70',
    cardShell: 'bg-white border-0 sm:border border-teal-200/80 shadow-none sm:shadow-lg',
    headingClass: 'text-teal-950',
    textClass: 'text-slate-900',
    mutedClass: 'text-slate-500',
    surfaceClass: 'border-teal-100 bg-teal-50/40',
    chipClass: 'border-teal-200 bg-teal-50 text-teal-800',
    isDark: false,
    layoutVariant: 'healthcare',
  },
  restaurant: {
    pageBg: 'bg-stone-950',
    cardShell: 'bg-stone-900 border-0 sm:border border-orange-500/25 shadow-none sm:shadow-2xl',
    headingClass: 'text-stone-50',
    textClass: 'text-stone-100',
    mutedClass: 'text-stone-400',
    surfaceClass: 'border-stone-800 bg-stone-950/70',
    chipClass: 'border-orange-500/30 bg-orange-500/10 text-orange-200',
    isDark: true,
    layoutVariant: 'restaurant',
  },
  freelancer: {
    pageBg: 'bg-slate-950',
    cardShell: 'bg-slate-900 border-0 sm:border border-sky-400/20 shadow-none sm:shadow-2xl',
    headingClass: 'text-slate-50',
    textClass: 'text-slate-100',
    mutedClass: 'text-slate-400',
    surfaceClass: 'border-slate-800 bg-slate-950/70',
    chipClass: 'border-sky-400/30 bg-sky-500/10 text-sky-200',
    isDark: true,
    layoutVariant: 'freelancer',
  },
};

export function getWebTemplateStyle(templateId: string | null | undefined): WebTemplateStyle {
  const tpl = getTemplateById(templateId);
  return WEB_TEMPLATE_STYLES[tpl.id];
}

export function getFontClass(font: FontFamilyOption | null | undefined): string {
  switch (font) {
    case 'serif':
      return 'font-serif';
    case 'mono':
      return 'font-mono';
    case 'display':
      return 'font-sans tracking-tight';
    default:
      return 'font-sans';
  }
}

export function getButtonRadiusClass(style: ButtonStyleOption | null | undefined): string {
  switch (style) {
    case 'pill':
      return 'rounded-full';
    case 'sharp':
      return 'rounded-md';
    case 'outline':
      return 'rounded-xl';
    default:
      return 'rounded-xl';
  }
}
