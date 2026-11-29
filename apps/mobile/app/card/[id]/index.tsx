import type { BusinessCard } from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { CardPreview } from '../../../src/components/CardPreview';
import { AnimatedEntry } from '../../../src/components/ui/AnimatedEntry';
import { Button } from '../../../src/components/ui/Button';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import {
  deleteCard,
  getCardById,
  getCardPublicUrl,
} from '../../../src/services/cards.service';
import { copyTextToClipboard, openPublicUrl } from '../../../src/services/share.service';

export default function CardHubScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<BusinessCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const loadCard = useCallback(async () => {
    if (!id) return;
    try {
      const data = await getCardById(id);
      setCard(data);
    } catch (err) {
      Alert.alert(
        'Error Loading Card',
        err instanceof Error ? err.message : 'Unable to fetch card details'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadCard();
    }, [loadCard])
  );

  const handleDelete = () => {
    if (!card) return;
    Alert.alert(
      'Delete Digital Card',
      'This will permanently remove this card and disable its public URL. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteCard(card.id);
              router.replace('/(tabs)/cards');
            } catch (err) {
              Alert.alert(
                'Delete Failed',
                err instanceof Error ? err.message : 'Unable to delete card'
              );
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  if (loading || !card) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const publicUrl = getCardPublicUrl(card.slug || card.id)!;

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="p-4 pb-12">
      {/* Status & Analytics */}
      <AnimatedEntry delay={0}>
        <View className="mb-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-2">
              <Text className="text-xl font-extrabold text-slate-900" numberOfLines={1}>
                {card.full_name}
              </Text>
              <Text className="text-xs text-slate-500">
                {card.job_title}
                {card.company ? ` • ${card.company}` : ''}
              </Text>
            </View>
            <StatusBadge status={card.status} />
          </View>

          <Pressable
            onPress={async () => {
              await copyTextToClipboard(publicUrl);
              Alert.alert('Copied', 'Public card URL copied to clipboard.');
            }}
            className="mt-4 flex-row items-center justify-between rounded-2xl bg-blue-50/70 px-3.5 py-2.5"
          >
            <Text className="mr-2 flex-1 text-xs font-semibold text-blue-700" numberOfLines={1}>
              {publicUrl}
            </Text>
            <Ionicons name="copy-outline" size={16} color="#2563eb" />
          </Pressable>

          <View className="mt-4 flex-row gap-3">
            <View className="flex-1 rounded-2xl bg-slate-50 p-3">
              <Text className="text-[11px] font-semibold text-slate-500">Views</Text>
              <Text className="mt-0.5 text-xl font-extrabold text-blue-600">
                {card.views_count}
              </Text>
            </View>
            <View className="flex-1 rounded-2xl bg-slate-50 p-3">
              <Text className="text-[11px] font-semibold text-slate-500">
                WhatsApp Clicks
              </Text>
              <Text className="mt-0.5 text-xl font-extrabold text-emerald-600">
                {card.whatsapp_clicks_count}
              </Text>
            </View>
          </View>
        </View>
      </AnimatedEntry>

      {/* Navigation Grid to Card Sub-Screens */}
      <AnimatedEntry delay={60}>
        <View className="mb-5 flex-row flex-wrap justify-between gap-y-3">
          {[
            {
              title: 'Edit Details',
              icon: 'create-outline' as const,
              tone: 'blue',
              route: `/card/${card.id}/edit` as const,
            },
            {
              title: 'Customize Website',
              icon: 'brush-outline' as const,
              tone: 'purple',
              route: `/card/${card.id}/customize` as const,
            },
            {
              title: 'Communities',
              icon: 'ribbon-outline' as const,
              tone: 'blue',
              route: `/card/${card.id}/communities` as const,
            },
            {
              title: 'Publish Status',
              icon: 'rocket-outline' as const,
              tone: 'blue',
              route: `/card/${card.id}/publish` as const,
            },
            {
              title: 'QR Code',
              icon: 'qr-code-outline' as const,
              tone: 'purple',
              route: `/card/${card.id}/qr` as const,
            },
            {
              title: 'Share Card',
              icon: 'share-social-outline' as const,
              tone: 'blue',
              route: `/card/${card.id}/share` as const,
            },
          ].map((tile) => {
            const isPurple = tile.tone === 'purple';
            return (
              <Pressable
                key={tile.title}
                onPress={() => router.push(tile.route)}
                className="w-[48%] flex-row items-center rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm active:bg-slate-50"
              >
                <View
                  className={`mr-2.5 h-9 w-9 items-center justify-center rounded-xl ${
                    isPurple ? 'bg-violet-100' : 'bg-blue-100'
                  }`}
                >
                  <Ionicons
                    name={tile.icon}
                    size={18}
                    color={isPurple ? '#7c3aed' : '#2563eb'}
                  />
                </View>
                <Text className="flex-1 text-xs font-bold text-slate-900">
                  {tile.title}
                </Text>
              </Pressable>
            );
          })}

          {card.status === 'published' ? (
            <Pressable
              onPress={() => openPublicUrl(publicUrl).catch(() => {})}
              className="w-[48%] flex-row items-center rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5"
            >
              <View className="mr-2.5 h-9 w-9 items-center justify-center rounded-xl bg-emerald-600">
                <Ionicons name="open-outline" size={18} color="#ffffff" />
              </View>
              <Text className="flex-1 text-xs font-bold text-emerald-900">
                Open Live Site
              </Text>
            </Pressable>
          ) : null}
        </View>
      </AnimatedEntry>

      {/* Live Preview */}
      <AnimatedEntry delay={120}>
        <Text className="mb-2.5 text-sm font-bold text-slate-700">Live Card Preview</Text>
        <CardPreview card={card} />
      </AnimatedEntry>

      <View className="mt-6">
        <Button
          title="Delete Card"
          variant="danger"
          loading={deleting}
          icon={<Ionicons name="trash-outline" size={18} color="#ffffff" />}
          onPress={handleDelete}
        />
      </View>
    </ScrollView>
  );
}
