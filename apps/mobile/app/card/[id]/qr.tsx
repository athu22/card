import type { BusinessCard } from '@smartcard/shared';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import { QRCodePanel } from '../../../src/components/QRCodePanel';
import { AnimatedEntry } from '../../../src/components/ui/AnimatedEntry';
import { getCardById, getCardPublicUrl } from '../../../src/services/cards.service';

export default function QRCodeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<BusinessCard | null>(null);
  const [loading, setLoading] = useState(true);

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
      <AnimatedEntry delay={0}>
        <View className="mb-4 rounded-3xl bg-blue-50/70 p-4">
          <Text className="text-base font-extrabold text-slate-900">
            {card.full_name}
          </Text>
          <Text className="text-xs text-slate-600">
            {card.job_title}
            {card.company ? ` • ${card.company}` : ''}
          </Text>
        </View>
      </AnimatedEntry>

      <AnimatedEntry delay={60}>
        <QRCodePanel card={card} publicUrl={publicUrl} />
      </AnimatedEntry>
    </ScrollView>
  );
}
