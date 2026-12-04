export type CardStatus = 'draft' | 'published' | 'deactivated';

export type TemplateId =
  | 'classic-professional'
  | 'premium-business'
  | 'corporate'
  | 'creative-portfolio'
  | 'real-estate'
  | 'healthcare'
  | 'restaurant'
  | 'freelancer';

export type TemplateTier = 'free' | 'premium';

export type FontFamilyOption = 'sans' | 'serif' | 'mono' | 'display';

export type ButtonStyleOption = 'rounded' | 'pill' | 'sharp' | 'outline';

export type CommunityLayoutOption = 'grid' | 'scroll';

export interface VisibleSections {
  about: boolean;
  contact: boolean;
  services: boolean;
  social: boolean;
  map: boolean;
  inquiry: boolean;
  communities?: boolean;
  reviews?: boolean;
}

export interface CardReview {
  id: string;
  card_id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface CommunityMembership {
  id: string;
  card_id: string;
  user_id: string;
  name: string;
  short_code: string | null;
  logo_url: string | null;
  chapter_name: string | null;
  member_name: string | null;
  membership_id: string | null;
  show_membership_id: boolean;
  designation: string | null;
  start_year: number | null;
  description: string | null;
  website_url: string | null;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PublicCommunityMembership {
  id: string;
  card_id: string;
  name: string;
  short_code: string | null;
  logo_url: string | null;
  chapter_name: string | null;
  member_name: string | null;
  membership_id: string | null;
  show_membership_id: boolean;
  designation: string | null;
  start_year: number | null;
  description: string | null;
  website_url: string | null;
  sort_order: number;
}

export type UserRole = 'customer' | 'admin';

export type PlanTier = 'free' | 'pro' | 'business';

export type LeadStatus = 'new' | 'contacted' | 'converted' | 'lost';

export interface CardProduct {
  id: string;
  name: string;
  photo_url?: string | null;
  price?: string | null;
  description?: string | null;
  link_url?: string | null;
}

export interface CardHighlightItem {
  value: string;
  label: string;
}

export interface SocialLinks {
  linkedin?: string;
  instagram?: string;
  twitter?: string;
  github?: string;
  youtube?: string;
  facebook?: string;
  calendly?: string;
  customLabel?: string;
  customUrl?: string;
  gallery_rows?: string[][];
  payment_qr_url?: string;
  upi_id?: string;
  highlights?: CardHighlightItem[];
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  plan?: PlanTier;
  subscription_status?: 'active' | 'expired' | 'cancelled' | 'trial' | string;
  subscription_expires_at?: string | null;
  is_blocked?: boolean;
  created_at: string;
  updated_at: string;
}

export interface BusinessCard {
  id: string;
  user_id: string;
  slug: string | null;
  status: CardStatus;
  template_id: TemplateId;

  // Identity & Business
  full_name: string;
  job_title: string;
  company: string | null;
  business_category: string | null;
  tagline: string | null;
  bio: string | null;

  // Contact
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  website: string | null;
  address: string | null;
  google_maps_url: string | null;
  map_embed_url?: string | null;

  // Media
  avatar_url: string | null;
  cover_url: string | null;
  logo_url: string | null;
  gallery_urls?: string[];

  // Visual Customization
  accent_color: string;
  font_family: FontFamilyOption;
  button_style: ButtonStyleOption;
  visible_sections: VisibleSections;

  // Links & Services
  social_links: SocialLinks;
  services: string[];
  products?: CardProduct[];

  // Communities & Associations
  communities_title?: string | null;
  communities_layout?: CommunityLayoutOption;
  communities?: PublicCommunityMembership[];
  reviews?: CardReview[];
  enquiry_success_message?: string | null;

  // Analytics & Admin
  views_count: number;
  whatsapp_clicks_count: number;
  is_featured: boolean;
  published_at: string | null;
  deactivated_at: string | null;
  validity_years?: number | null;
  expires_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CardFormValues {
  template_id: TemplateId;
  full_name: string;
  job_title: string;
  company: string;
  business_category: string;
  tagline: string;
  bio: string;
  email: string;
  phone: string;
  whatsapp: string;
  website: string;
  address: string;
  google_maps_url: string;
  avatar_url: string;
  cover_url: string;
  logo_url: string;
  gallery_urls: string[];
  accent_color: string;
  font_family: FontFamilyOption;
  button_style: ButtonStyleOption;
  visible_sections: VisibleSections;
  social_links: SocialLinks;
  services: string[];
  products: CardProduct[];
  preferred_slug?: string;
  enquiry_success_message?: string;
}

export interface CardLead {
  id: string;
  card_id: string;
  owner_id: string;
  visitor_name: string;
  visitor_email: string | null;
  visitor_phone: string | null;
  company_name?: string | null;
  enquiry_type?: string | null;
  message: string | null;
  status: LeadStatus;
  internal_notes?: string | null;
  created_at: string;
  updated_at?: string;
  card?: {
    id: string;
    full_name: string;
    slug: string | null;
  } | null;
}

export interface CatalogueItem {
  id: string;
  card_id: string;
  user_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number | null;
  offer_price: number | null;
  currency: string;
  is_enabled: boolean;
  sort_order: number;
  clicks_count: number;
  created_at: string;
  updated_at: string;
}

export interface CardAnalyticsEvent {
  id: string;
  card_id: string;
  event_type:
    | 'view'
    | 'whatsapp_click'
    | 'call_click'
    | 'save_contact'
    | 'catalogue_click'
    | 'link_click'
    | 'qr_scan';
  referrer: string | null;
  user_agent: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  category: string;
  tier: TemplateTier;
  description: string;
  previewBg: string;
  previewSurface: string;
  previewAccent: string;
  previewText: string;
  isDark: boolean;
  defaultFont: FontFamilyOption;
  defaultButtonStyle: ButtonStyleOption;
  layoutVariant:
  | 'classic'
  | 'executive'
  | 'corporate'
  | 'creative'
  | 'realestate'
  | 'healthcare'
  | 'restaurant'
  | 'freelancer';
}

export type SubscriptionStatus = 'active' | 'expired' | 'cancelled' | 'trial';
export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded';

export interface ManagedTemplateRecord {
  id: string;
  name: string;
  category: string;
  tier: TemplateTier;
  description: string;
  preview_image_url: string | null;
  preview_bg: string;
  preview_surface: string;
  preview_accent: string;
  preview_text: string;
  is_dark: boolean;
  default_font: FontFamilyOption;
  default_button_style: ButtonStyleOption;
  layout_variant: TemplateDefinition['layoutVariant'];
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface SubscriptionPlanRecord {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  duration_days: number;
  features: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerSubscriptionRecord {
  id: string;
  user_id: string;
  plan_id: string | null;
  plan_name: string;
  status: SubscriptionStatus;
  starts_at: string;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  customer?: {
    id: string;
    email: string;
    full_name: string | null;
  } | null;
}

export interface PaymentTransactionRecord {
  id: string;
  user_id: string;
  subscription_id: string | null;
  plan_name: string;
  amount: number;
  currency: string;
  payment_method: string;
  provider_ref: string | null;
  payment_status: PaymentStatus;
  subscription_status: SubscriptionStatus;
  paid_at: string | null;
  created_at: string;
  customer?: {
    id: string;
    email: string;
    full_name: string | null;
  } | null;
}

export interface AdminProfileRecord extends Profile {
  phone?: string | null;
  is_blocked?: boolean;
  blocked_reason?: string | null;
  subscription_status?: SubscriptionStatus;
  subscription_expires_at?: string | null;
}
