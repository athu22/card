import { z } from 'zod';
import { DEFAULT_VISIBLE_SECTIONS, normalizeTemplateId } from './templates';

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const normalized =
          val.startsWith('http://') || val.startsWith('https://') ? val : `https://${val}`;
        new URL(normalized);
        return true;
      } catch {
        return false;
      }
    },
    { message: 'Please enter a valid URL' }
  )
  .optional()
  .or(z.literal(''));

const LOCAL_URI_PREFIX_RE = /^(file|content|blob|data|ph|assets-library):/i;

const isValidRemoteImageUrl = (val: string) => {
  if (!val || LOCAL_URI_PREFIX_RE.test(val)) return false;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const optionalRemoteImageUrlSchema = z
  .string()
  .trim()
  .refine((val) => !val || isValidRemoteImageUrl(val), {
    message: 'Image must finish uploading before saving (invalid or local image URI).',
  })
  .optional()
  .or(z.literal(''));

const remoteImageUrlSchema = z
  .string()
  .trim()
  .refine(isValidRemoteImageUrl, {
    message: 'Gallery image must finish uploading before saving (invalid or local image URI).',
  });

export const socialLinksSchema = z.object({
  linkedin: optionalUrlSchema,
  instagram: optionalUrlSchema,
  twitter: optionalUrlSchema,
  github: optionalUrlSchema,
  youtube: optionalUrlSchema,
  facebook: optionalUrlSchema,
  calendly: optionalUrlSchema,
  customLabel: z.string().trim().max(40).optional().or(z.literal('')),
  customUrl: optionalUrlSchema,
});

export const visibleSectionsSchema = z
  .object({
    about: z.boolean().default(true),
    contact: z.boolean().default(true),
    services: z.boolean().default(true),
    social: z.boolean().default(true),
    map: z.boolean().default(true),
    inquiry: z.boolean().default(true),
  })
  .default(DEFAULT_VISIBLE_SECTIONS);

export const templateIdSchema = z
  .string()
  .transform((val) => normalizeTemplateId(val));

export const cardInputSchema = z.object({
  template_id: templateIdSchema,
  full_name: z.string().trim().min(2, 'Full name is required (min 2 characters)').max(80),
  job_title: z.string().trim().min(2, 'Designation is required (min 2 characters)').max(80),
  company: z.string().trim().max(80).optional().or(z.literal('')),
  business_category: z.string().trim().max(60).optional().or(z.literal('')),
  tagline: z.string().trim().max(140).optional().or(z.literal('')),
  bio: z.string().trim().max(800).optional().or(z.literal('')),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  whatsapp: z.string().trim().max(30).optional().or(z.literal('')),
  website: optionalUrlSchema,
  address: z.string().trim().max(200).optional().or(z.literal('')),
  google_maps_url: optionalUrlSchema,
  avatar_url: optionalRemoteImageUrlSchema,
  cover_url: optionalRemoteImageUrlSchema,
  logo_url: optionalRemoteImageUrlSchema,
  gallery_urls: z.array(remoteImageUrlSchema).max(12).default([]),
  accent_color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Accent color must be a valid hex code like #2563EB')
    .default('#2563EB'),
  font_family: z.enum(['sans', 'serif', 'mono', 'display']).default('sans'),
  button_style: z.enum(['rounded', 'pill', 'sharp', 'outline']).default('rounded'),
  visible_sections: visibleSectionsSchema,
  social_links: socialLinksSchema.default({}),
  services: z.array(z.string().trim().min(1).max(50)).max(12).default([]),
  preferred_slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]*$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .max(70)
    .optional()
    .or(z.literal('')),
});

export type ValidatedCardInput = z.infer<typeof cardInputSchema>;

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format');

export const cardLeadInputSchema = z.object({
  visitor_name: z.string().trim().min(2, 'Name is required').max(80),
  visitor_email: z
    .string()
    .trim()
    .email('Please enter a valid email')
    .optional()
    .or(z.literal('')),
  visitor_phone: z.string().trim().max(30).optional().or(z.literal('')),
  message: z.string().trim().max(600).optional().or(z.literal('')),
});
