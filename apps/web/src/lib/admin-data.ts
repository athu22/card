import {
  TEMPLATES,
  type AdminProfileRecord,
  type BusinessCard,
  type CustomerSubscriptionRecord,
  type ManagedTemplateRecord,
  type PaymentTransactionRecord,
  type SubscriptionPlanRecord,
} from '@smartcard/shared';
import { getSupabaseAdminClient } from './supabase/admin';

export interface AdminCardRow extends BusinessCard {
  owner?: {
    id: string;
    email: string;
    full_name: string | null;
  } | null;
}

export interface AdminCustomerRow extends AdminProfileRecord {
  cardsCount: number;
  publishedCardsCount: number;
  cards: Array<{
    id: string;
    full_name: string;
    slug: string | null;
    status: BusinessCard['status'];
    template_id: string;
  }>;
}

export interface AdminStats {
  totalCustomers: number;
  totalCards: number;
  publishedCards: number;
  inactiveCards: number;
  deactivatedCards: number;
  draftCards: number;
  totalRevenue: number;
  activeSubscriptions: number;
  totalViews: number;
  totalWhatsappClicks: number;
}

export interface AdminDashboardPayload {
  stats: AdminStats;
  cards: AdminCardRow[];
  customers: AdminCustomerRow[];
  templates: ManagedTemplateRecord[];
  plans: SubscriptionPlanRecord[];
  subscriptions: CustomerSubscriptionRecord[];
  transactions: PaymentTransactionRecord[];
  schemaReady: boolean;
}

const FALLBACK_TEMPLATES: ManagedTemplateRecord[] = TEMPLATES.map((t, index) => ({
  id: t.id,
  name: t.name,
  category: t.category,
  tier: t.tier,
  description: t.description,
  preview_image_url: null,
  preview_bg: t.previewBg,
  preview_surface: t.previewSurface,
  preview_accent: t.previewAccent,
  preview_text: t.previewText,
  is_dark: t.isDark,
  default_font: t.defaultFont,
  default_button_style: t.defaultButtonStyle,
  layout_variant: t.layoutVariant,
  is_active: true,
  sort_order: index + 1,
}));

export async function fetchAdminDashboardData(): Promise<AdminDashboardPayload> {
  const admin = getSupabaseAdminClient();

  const [cardsRes, profilesRes, templatesRes, plansRes, subsRes, paymentsRes] =
    await Promise.all([
      admin
        .from('cards')
        .select('*, owner:profiles(id, email, full_name)')
        .order('updated_at', { ascending: false }),
      admin
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false }),
      admin.from('templates').select('*').order('sort_order', { ascending: true }),
      admin.from('subscription_plans').select('*').order('price', { ascending: true }),
      admin
        .from('customer_subscriptions')
        .select('*, customer:profiles(id, email, full_name)')
        .order('created_at', { ascending: false }),
      admin
        .from('payment_transactions')
        .select('*, customer:profiles(id, email, full_name)')
        .order('created_at', { ascending: false }),
    ]);

  if (cardsRes.error) throw new Error(cardsRes.error.message);
  if (profilesRes.error) throw new Error(profilesRes.error.message);

  const schemaReady =
    !templatesRes.error && !plansRes.error && !subsRes.error && !paymentsRes.error;

  const allCards = (cardsRes.data ?? []) as AdminCardRow[];
  const allProfiles = (profilesRes.data ?? []) as AdminProfileRecord[];
  const customerProfiles = allProfiles.filter((p) => p.role !== 'admin');

  const cardsByUser = new Map<string, AdminCardRow[]>();
  for (const card of allCards) {
    const existing = cardsByUser.get(card.user_id) ?? [];
    existing.push(card);
    cardsByUser.set(card.user_id, existing);
  }

  const customers: AdminCustomerRow[] = customerProfiles.map((profile) => {
    const userCards = cardsByUser.get(profile.id) ?? [];
    return {
      ...profile,
      cardsCount: userCards.length,
      publishedCardsCount: userCards.filter((c) => c.status === 'published').length,
      cards: userCards.map((c) => ({
        id: c.id,
        full_name: c.full_name,
        slug: c.slug,
        status: c.status,
        template_id: c.template_id,
      })),
    };
  });

  const templates =
    !templatesRes.error && templatesRes.data && templatesRes.data.length > 0
      ? (templatesRes.data as ManagedTemplateRecord[])
      : FALLBACK_TEMPLATES;

  const plans = (!plansRes.error ? plansRes.data ?? [] : []) as SubscriptionPlanRecord[];
  const subscriptions = (
    !subsRes.error ? subsRes.data ?? [] : []
  ) as CustomerSubscriptionRecord[];
  const transactions = (
    !paymentsRes.error ? paymentsRes.data ?? [] : []
  ) as PaymentTransactionRecord[];

  const publishedCards = allCards.filter((c) => c.status === 'published').length;
  const deactivatedCards = allCards.filter((c) => c.status === 'deactivated').length;
  const draftCards = allCards.filter((c) => c.status === 'draft').length;
  const inactiveCards = deactivatedCards + draftCards;

  const totalRevenue = transactions
    .filter((t) => t.payment_status === 'paid')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const activeSubsFromTable = subscriptions.filter((s) => s.status === 'active').length;
  const activeSubsFromProfiles = customerProfiles.filter(
    (p) => (p.subscription_status || 'active') === 'active' && (p.plan || 'free') !== 'free'
  ).length;

  const stats: AdminStats = {
    totalCustomers: customerProfiles.length,
    totalCards: allCards.length,
    publishedCards,
    inactiveCards,
    deactivatedCards,
    draftCards,
    totalRevenue,
    activeSubscriptions:
      activeSubsFromTable > 0 ? activeSubsFromTable : activeSubsFromProfiles,
    totalViews: allCards.reduce((sum, c) => sum + (c.views_count || 0), 0),
    totalWhatsappClicks: allCards.reduce(
      (sum, c) => sum + (c.whatsapp_clicks_count || 0),
      0
    ),
  };

  return {
    stats,
    cards: allCards,
    customers,
    templates,
    plans,
    subscriptions,
    transactions,
    schemaReady,
  };
}
