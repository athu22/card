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
  gallery_rows: z.array(z.array(remoteImageUrlSchema).max(12)).max(3).optional(),
  payment_qr_url: optionalRemoteImageUrlSchema,
  upi_id: z.string().trim().max(100).optional().or(z.literal('')),
  highlights: z
    .array(
      z.object({
        value: z.string().trim().max(24).default(''),
        label: z.string().trim().max(40).default(''),
      })
    )
    .max(3)
    .optional(),
});

export const visibleSectionsSchema = z
  .object({
    about: z.boolean().default(true),
    contact: z.boolean().default(true),
    services: z.boolean().default(true),
    social: z.boolean().default(true),
    map: z.boolean().default(true),
    inquiry: z.boolean().default(true),
    communities: z.boolean().default(true),
    reviews: z.boolean().default(true),
  })
  .default(DEFAULT_VISIBLE_SECTIONS);

export const templateIdSchema = z
  .string()
  .transform((val) => normalizeTemplateId(val));

export const cardProductSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1, 'Product name is required').max(80),
  photo_url: optionalRemoteImageUrlSchema,
  price: z.string().trim().max(40).optional().or(z.literal('')).nullable(),
  description: z.string().trim().max(240).optional().or(z.literal('')).nullable(),
  link_url: optionalUrlSchema.nullable(),
});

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
  gallery_urls: z.array(remoteImageUrlSchema).max(36).default([]),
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
  products: z.array(cardProductSchema).max(20).default([]),
  communities_title: z.string().trim().max(80).optional().or(z.literal('')),
  communities_layout: z.enum(['grid', 'scroll']).default('grid'),
  preferred_slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]*$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .max(70)
    .optional()
    .or(z.literal('')),
  enquiry_success_message: z.string().trim().max(240).optional().or(z.literal('')),
});

export type ValidatedCardInput = z.infer<typeof cardInputSchema>;

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format');

export const communityMembershipInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Community or association name is required (min 2 characters)')
    .max(120),
  short_code: z.string().trim().max(20).optional().or(z.literal('')),
  logo_url: optionalRemoteImageUrlSchema,
  chapter_name: z.string().trim().max(100).optional().or(z.literal('')),
  member_name: z.string().trim().max(80).optional().or(z.literal('')),
  membership_id: z.string().trim().max(60).optional().or(z.literal('')),
  show_membership_id: z.boolean().default(false),
  designation: z.string().trim().max(80).optional().or(z.literal('')),
  start_year: z
    .union([
      z.number().int().min(1900, 'Enter a valid year (1900-2100)').max(2100),
      z.null(),
    ])
    .optional(),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  website_url: optionalUrlSchema,
  is_visible: z.boolean().default(true),
  sort_order: z.number().int().min(0).max(500).default(0),
});

export type ValidatedCommunityMembershipInput = z.infer<
  typeof communityMembershipInputSchema
>;

export const communitiesSettingsSchema = z.object({
  communities_title: z
    .string()
    .trim()
    .min(2, 'Section title must be at least 2 characters')
    .max(80)
    .default('Communities & Associations'),
  communities_layout: z.enum(['grid', 'scroll']).default('grid'),
  section_enabled: z.boolean().optional(),
});

/**
 * Validates Indian mobile numbers: 10 digits starting with 6-9,
 * optionally prefixed with +91, 91, or 0 (spaces/hyphens ignored).
 */
export function normalizeIndianMobile(input: string): string {
  const digits = input.replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobile(input: string): boolean {
  const normalized = normalizeIndianMobile(input);
  return /^[6-9]\d{9}$/.test(normalized);
}

export const ENQUIRY_TYPES = [
  'General Enquiry',
  'Product / Service Quote',
  'Partnership / Collaboration',
  'Consultation / Demo',
  'Support',
] as const;

export const cardLeadInputSchema = z.object({
  visitor_name: z
    .string()
    .trim()
    .min(2, 'Full name is required (min 2 characters)')
    .max(80, 'Full name is too long'),
  visitor_phone: z
    .string()
    .trim()
    .min(1, 'Mobile number is required')
    .refine(isValidIndianMobile, {
      message: 'Please enter a valid 10-digit Indian mobile number (e.g. 9876543210)',
    }),
  visitor_email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .optional()
    .or(z.literal('')),
  company_name: z.string().trim().max(100).optional().or(z.literal('')),
  enquiry_type: z.string().trim().max(60).optional().or(z.literal('')),
  message: z
    .string()
    .trim()
    .min(3, 'Please enter your message or requirement (min 3 characters)')
    .max(600, 'Message must be 600 characters or less'),
  // Spam honeypot field: must remain empty
  website_hp: z.string().max(0, 'Spam detected').optional().or(z.literal('')),
});

export const leadUpdateSchema = z.object({
  status: z.enum(['new', 'contacted', 'converted', 'lost']).optional(),
  internal_notes: z.string().trim().max(1000).optional().nullable(),
});

export const cardReviewInputSchema = z.object({
  reviewer_name: z
    .string()
    .trim()
    .min(2, 'Name is required (min 2 characters)')
    .max(80, 'Name must be 80 characters or less'),
  rating: z
    .number()
    .int()
    .min(1, 'Please select a star rating')
    .max(5, 'Rating must be between 1 and 5'),
  comment: z
    .string()
    .trim()
    .min(3, 'Please write your feedback (min 3 characters)')
    .max(600, 'Feedback must be 600 characters or less'),
});

export const catalogueItemSchema = z
  .object({
    card_id: z.string().uuid('Valid card ID is required'),
    name: z.string().trim().min(2, 'Product/Service name is required').max(100),
    description: z.string().trim().max(500).optional().or(z.literal('')).nullable(),
    image_url: optionalRemoteImageUrlSchema.nullable(),
    price: z.number().nonnegative('Price cannot be negative').max(99999999).nullable().optional(),
    offer_price: z
      .number()
      .nonnegative('Offer price cannot be negative')
      .max(99999999)
      .nullable()
      .optional(),
    is_enabled: z.boolean().default(true),
    sort_order: z.number().int().min(0).default(0),
  })
  .refine(
    (data) => {
      if (data.price != null && data.offer_price != null) {
        return data.offer_price <= data.price;
      }
      return true;
    },
    { message: 'Offer price must be less than or equal to regular price', path: ['offer_price'] }
  );
