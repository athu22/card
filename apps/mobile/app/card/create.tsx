import {
  createEmptyCardFormValues,
  normalizeTemplateId,
  type CardFormValues,
} from '@smartcard/shared';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { CardForm } from '../../src/components/CardForm';
import { useAuth } from '../../src/hooks/useAuth';
import { createCard } from '../../src/services/cards.service';

export default function CreateDigitalCardScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ template?: string }>();
  const [submitting, setSubmitting] = useState(false);

  const initialValues = useMemo(() => {
    const tpl = normalizeTemplateId(params.template);
    return createEmptyCardFormValues(tpl);
  }, [params.template]);

  if (!user) {
    return <View className="flex-1 bg-white" />;
  }

  const handleSubmit = async (values: CardFormValues, publishImmediately: boolean) => {
    setSubmitting(true);
    try {
      const created = await createCard({
        userId: user.id,
        values,
        publishImmediately,
      });

      if (publishImmediately) {
        router.replace(`/card/${created.id}/publish`);
      } else {
        router.replace(`/card/${created.id}`);
      }
    } catch (err) {
      Alert.alert(
        'Could Not Save Card',
        err instanceof Error ? err.message : 'Please check your input and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CardForm
      key={initialValues.template_id}
      userId={user.id}
      initialValues={initialValues}
      mode="create"
      submitting={submitting}
      onSubmit={handleSubmit}
    />
  );
}
