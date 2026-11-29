import type { BusinessCard } from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { QRCodePanel } from '../../../src/components/QRCodePanel';
import { AnimatedEntry } from '../../../src/components/ui/AnimatedEntry';
import { Button } from '../../../src/components/ui/Button';
import { SectionCard } from '../../../src/components/ui/SectionCard';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import {
  deactivateCard,
  getCardById,
  getCardPublicUrl,
  publishCard,
} from '../../../src/services/cards.service';
import { copyTextToClipboard } from '../../../src/services/share.service';

export default function PublishCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<BusinessCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = await getCardById(id);
      setCard(data);
    } catch (err) {
      Alert.alert('Load Error', err instanceof Error ? err.message : 'Unable to load card');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleToggle = async () => {
    if (!card) return;
    setUpdating(true);
    try {
      const updated =
        card.status === 'published'
          ? await deactivateCard(card.id)
          : await publishCard(card);
      setCard(updated);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  if (loading || !card) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const isLive = card.status === 'published';
  const publicUrl = getCardPublicUrl(card.slug || card.id)!;

  const checks = [
    { label: 'Full Name & Designation', ok: Boolean(card.full_name && card.job_title) },
    {
      label: 'Contact Details (Phone / WhatsApp / Email)',
      ok: Boolean(card.phone || card.whatsapp || card.email),
    },
    { label: 'Unique Public Slug Generated', ok: Boolean(card.slug) },
    { label: 'Website Template Selected', ok: Boolean(card.template_id) },
  ];

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="p-4 pb-12">
      <AnimatedEntry delay={0}>
        <SectionCard className="mb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-2">
              <Text className="text-lg font-extrabold text-slate-900">
                {isLive ? 'Your Website Is Live!' : 'Ready to Publish'}
              </Text>
              <Text className="mt-0.5 text-xs text-slate-500">
                {isLive
                  ? 'Anyone with your link or QR code can view your digital card.'
                  : 'Publishing validates your card and activates your hosted URL.'}
              </Text>
            </View>
            <StatusBadge status={card.status} />
          </View>

          <Pressable
            onPress={async () => {
              await copyTextToClipboard(publicUrl);
              Alert.alert('Copied', 'Public card URL copied to clipboard.');
            }}
            className="mt-4 flex-row items-center justify-between rounded-2xl bg-blue-50/70 p-3.5"
          >
            <View className="mr-2 flex-1">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Hosted Public URL
              </Text>
              <Text className="mt-1 text-xs font-bold text-blue-700" numberOfLines={1}>
                {publicUrl}
              </Text>
            </View>
            <Ionicons name="copy-outline" size={16} color="#2563eb" />
          </Pressable>
        </SectionCard>
      </AnimatedEntry>

      {/* Embedded QR Code + WhatsApp Share + Open Live Website once published */}
      {isLive ? (
        <AnimatedEntry delay={40}>
          <View className="mb-5">
            <QRCodePanel card={card} publicUrl={publicUrl} />
          </View>
        </AnimatedEntry>
      ) : null}

      <AnimatedEntry delay={60}>
        <SectionCard
          title="Publishing Checklist"
          icon="checkmark-done-outline"
          accent="purple"
          className="mb-5"
        >
          <View className="gap-3">
            {checks.map((chk) => (
              <View key={chk.label} className="flex-row items-center">
                <Ionicons
                  name={chk.ok ? 'checkmark-circle' : 'alert-circle-outline'}
                  size={20}
                  color={chk.ok ? '#059669' : '#f59e0b'}
                />
                <Text className="ml-2.5 flex-1 text-sm font-medium text-slate-800">
                  {chk.label}
                </Text>
              </View>
            ))}
          </View>
        </SectionCard>
      </AnimatedEntry>

      <View className="gap-3">
        <Button
          title={isLive ? 'Deactivate Public Website' : 'Publish Card Live Now'}
          variant={isLive ? 'outline' : 'primary'}
          loading={updating}
          icon={
            <Ionicons
              name={isLive ? 'pause-circle-outline' : 'rocket-outline'}
              size={18}
              color={isLive ? '#0f172a' : '#ffffff'}
            />
          }
          onPress={handleToggle}
        />

        {isLive ? (
          <Button
            title="Custom Share Message & Native Share"
            variant="purple"
            icon={<Ionicons name="share-social-outline" size={18} color="#ffffff" />}
            onPress={() => router.push(`/card/${card.id}/share`)}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}
