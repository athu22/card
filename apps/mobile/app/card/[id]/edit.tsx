import type { BusinessCard, CardFormValues } from '@smartcard/shared';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { CardForm } from '../../../src/components/CardForm';
import { useAuth } from '../../../src/hooks/useAuth';
import {
  cardToFormValues,
  getCardById,
  updateCard,
} from '../../../src/services/cards.service';

export default function EditDigitalCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [card, setCard] = useState<BusinessCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    getCardById(id)
      .then((data) => setCard(data))
      .catch((err) => {
        Alert.alert('Load Error', err instanceof Error ? err.message : 'Unable to load card');
        router.back();
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading || !card || !user) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const handleSubmit = async (values: CardFormValues) => {
    setSubmitting(true);
    try {
      await updateCard({
        cardId: card.id,
        values,
        existingSlug: card.slug,
      });
      Alert.alert(
        'Updated!',
        'Your changes are automatically reflected on your live website.',
        [{ text: 'Done', onPress: () => router.back() }]
      );
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to save changes'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CardForm
      userId={user.id}
      initialValues={cardToFormValues(card)}
      mode="edit"
      submitting={submitting}
      onSubmit={handleSubmit}
    />
  );
}
