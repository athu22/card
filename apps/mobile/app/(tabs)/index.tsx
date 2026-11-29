import type { BusinessCard, CardLead } from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { AnimatedEntry } from '../../src/components/ui/AnimatedEntry';
import { Button } from '../../src/components/ui/Button';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { useAuth } from '../../src/hooks/useAuth';
import { useCards } from '../../src/hooks/useCards';
import { getCardPublicUrl } from '../../src/services/cards.service';
import { listMyLeads } from '../../src/services/leads.service';
import { shareCardViaWhatsApp } from '../../src/services/share.service';

export default function HomeDashboardScreen() {
  const { user, profile } = useAuth();
  const { cards, loading, refreshing, refresh } = useCards();
  const [leadsCount, setLeadsCount] = useState(0);

  const loadDashboard = useCallback(async () => {
    refresh();
    if (user?.id) {
      try {
        const leads: CardLead[] = await listMyLeads(user.id);
        setLeadsCount(leads.length);
      } catch {
        setLeadsCount(0);
      }
    }
  }, [refresh, user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || 'Creator';
  const liveCards = cards.filter((c) => c.status === 'published');
  const totalViews = cards.reduce((acc, c) => acc + (c.views_count || 0), 0);
  const totalWhatsapp = cards.reduce(
    (acc, c) => acc + (c.whatsapp_clicks_count || 0),
    0
  );

  const renderQuickAction = (params: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    tone: 'blue' | 'purple';
    onPress: () => void;
  }) => {
    const isPurple = params.tone === 'purple';
    return (
      <Pressable
        onPress={params.onPress}
        className="w-[48%] rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm active:bg-slate-50"
      >
        <View
          className={`mb-3 h-10 w-10 items-center justify-center rounded-2xl ${
            isPurple ? 'bg-violet-100' : 'bg-blue-100'
          }`}
        >
          <Ionicons
            name={params.icon}
            size={20}
            color={isPurple ? '#7c3aed' : '#2563eb'}
          />
        </View>
        <Text className="text-sm font-bold text-slate-900">{params.title}</Text>
        <Text className="mt-0.5 text-[11px] text-slate-500">{params.subtitle}</Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      className="flex-1 bg-white"
      contentContainerClassName="p-4 pb-12"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadDashboard} tintColor="#2563eb" />
      }
    >
      {/* Hero Banner */}
      <AnimatedEntry delay={0}>
        <View className="mb-5 overflow-hidden rounded-3xl bg-blue-600 p-5 shadow-sm">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <View className="mb-2 self-start rounded-full bg-violet-500/80 px-3 py-1">
                <Text className="text-[10px] font-bold uppercase tracking-wider text-white">
                  {profile?.plan ? `${profile.plan} Plan` : 'Starter Plan'}
                </Text>
              </View>
              <Text className="text-xl font-extrabold text-white">
                Hello, {displayName}
              </Text>
              <Text className="mt-1 text-xs leading-5 text-blue-100">
                Build digital cards and publish your hosted website in one tap.
              </Text>
            </View>
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <Ionicons name="sparkles" size={28} color="#ffffff" />
            </View>
          </View>

          <View className="mt-4 flex-row gap-2.5">
            <Pressable
              onPress={() => router.push('/card/create')}
              className="flex-1 flex-row items-center justify-center rounded-2xl bg-white py-3"
            >
              <Ionicons name="add-circle-outline" size={18} color="#2563eb" />
              <Text className="ml-1.5 text-xs font-bold text-blue-600">
                Create Digital Card
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/subscription')}
              className="flex-row items-center justify-center rounded-2xl bg-violet-600 px-4 py-3"
            >
              <Ionicons name="diamond-outline" size={16} color="#ffffff" />
              <Text className="ml-1.5 text-xs font-bold text-white">Upgrade</Text>
            </Pressable>
          </View>
        </View>
      </AnimatedEntry>

      {/* Metrics */}
      <AnimatedEntry delay={60}>
        <View className="mb-5 flex-row flex-wrap justify-between gap-y-3">
          <View className="w-[48%] rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <Text className="text-xs font-semibold text-slate-500">Live Websites</Text>
            <Text className="mt-1 text-2xl font-extrabold text-blue-600">
              {liveCards.length}
            </Text>
          </View>
          <View className="w-[48%] rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <Text className="text-xs font-semibold text-slate-500">Total Views</Text>
            <Text className="mt-1 text-2xl font-extrabold text-violet-600">
              {totalViews}
            </Text>
          </View>
          <View className="w-[48%] rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <Text className="text-xs font-semibold text-slate-500">WhatsApp Taps</Text>
            <Text className="mt-1 text-2xl font-extrabold text-emerald-600">
              {totalWhatsapp}
            </Text>
          </View>
          <View className="w-[48%] rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <Text className="text-xs font-semibold text-slate-500">Captured Leads</Text>
            <Text className="mt-1 text-2xl font-extrabold text-slate-900">
              {leadsCount}
            </Text>
          </View>
        </View>
      </AnimatedEntry>

      {/* Quick Actions */}
      <AnimatedEntry delay={120}>
        <Text className="mb-3 text-base font-extrabold text-slate-900">
          Quick Actions
        </Text>
        <View className="mb-6 flex-row flex-wrap justify-between gap-y-3">
          {renderQuickAction({
            title: 'Create Card',
            subtitle: 'Design & publish live',
            icon: 'add-circle-outline',
            tone: 'blue',
            onPress: () => router.push('/card/create'),
          })}
          {renderQuickAction({
            title: 'Templates',
            subtitle: '5 website themes',
            icon: 'color-palette-outline',
            tone: 'purple',
            onPress: () => router.push('/(tabs)/templates'),
          })}
          {renderQuickAction({
            title: 'View Leads',
            subtitle: `${leadsCount} inquiries received`,
            icon: 'people-outline',
            tone: 'blue',
            onPress: () => router.push('/(tabs)/leads'),
          })}
          {renderQuickAction({
            title: 'Subscription',
            subtitle: 'Plans & hosting perks',
            icon: 'diamond-outline',
            tone: 'purple',
            onPress: () => router.push('/subscription'),
          })}
        </View>
      </AnimatedEntry>

      {/* Recent Cards */}
      <AnimatedEntry delay={180}>
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-base font-extrabold text-slate-900">
            Recent Digital Cards
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/cards')}>
            <Text className="text-xs font-bold text-blue-600">See All</Text>
          </Pressable>
        </View>

        {loading && cards.length === 0 ? (
          <ActivityIndicator size="small" color="#2563eb" className="my-6" />
        ) : cards.length === 0 ? (
          <View className="items-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 p-6">
            <Ionicons name="card-outline" size={32} color="#2563eb" />
            <Text className="mt-2 text-base font-bold text-slate-900">
              Create Your First Card
            </Text>
            <Text className="mt-1 text-center text-xs text-slate-500">
              Publish a digital business card and get a hosted URL + QR code instantly.
            </Text>
            <Button
              title="Create Digital Card"
              onPress={() => router.push('/card/create')}
              className="mt-4 w-full"
            />
          </View>
        ) : (
          cards.slice(0, 3).map((card: BusinessCard) => {
            const publicUrl = getCardPublicUrl(card.slug);
            return (
              <Pressable
                key={card.id}
                onPress={() => router.push(`/card/${card.id}`)}
                className="mb-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-2">
                    <Text className="text-base font-bold text-slate-900" numberOfLines={1}>
                      {card.full_name}
                    </Text>
                    <Text className="text-xs text-slate-500" numberOfLines={1}>
                      {card.job_title}
                      {card.company ? ` • ${card.company}` : ''}
                    </Text>
                  </View>
                  <StatusBadge status={card.status} />
                </View>

                <View className="mt-3 flex-row items-center justify-between border-t border-slate-100 pt-3">
                  <Pressable
                    onPress={() => router.push(`/card/${card.id}/qr`)}
                    className="flex-row items-center rounded-xl bg-blue-50 px-3 py-1.5"
                  >
                    <Ionicons name="qr-code-outline" size={14} color="#2563eb" />
                    <Text className="ml-1.5 text-xs font-bold text-blue-700">QR Code</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => router.push(`/card/${card.id}/customize`)}
                    className="flex-row items-center rounded-xl bg-violet-50 px-3 py-1.5"
                  >
                    <Ionicons name="brush-outline" size={14} color="#7c3aed" />
                    <Text className="ml-1.5 text-xs font-bold text-violet-700">
                      Customize
                    </Text>
                  </Pressable>

                  {publicUrl ? (
                    <Pressable
                      onPress={() =>
                        shareCardViaWhatsApp({
                          cardName: card.full_name,
                          jobTitle: card.job_title,
                          company: card.company,
                          publicUrl,
                        }).catch(() => {})
                      }
                      className="flex-row items-center rounded-xl bg-emerald-600 px-3 py-1.5"
                    >
                      <Ionicons name="logo-whatsapp" size={14} color="#ffffff" />
                      <Text className="ml-1.5 text-xs font-bold text-white">WhatsApp</Text>
                    </Pressable>
                  ) : null}
                </View>
              </Pressable>
            );
          })
        )}
      </AnimatedEntry>
    </ScrollView>
  );
}
