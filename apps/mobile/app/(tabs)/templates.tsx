import {
  TEMPLATES,
  normalizeTemplateId,
  type TemplateId,
  type TemplateTier,
} from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { TemplateCard } from '../../src/components/TemplateCard';
import { AnimatedEntry } from '../../src/components/ui/AnimatedEntry';
import { Button } from '../../src/components/ui/Button';
import { useCards } from '../../src/hooks/useCards';
import { updateCardTemplate } from '../../src/services/cards.service';

export default function TemplatesGalleryScreen() {
  const { cards, refresh, setCards } = useCards();
  const [targetCardId, setTargetCardId] = useState<string>('');
  const [selectedId, setSelectedId] = useState<TemplateId>('classic-professional');
  const [tierFilter, setTierFilter] = useState<'all' | TemplateTier>('all');
  const [category, setCategory] = useState<string>('All');
  const [applying, setApplying] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  useEffect(() => {
    if (cards.length > 0 && !targetCardId) {
      setTargetCardId(cards[0].id);
      setSelectedId(normalizeTemplateId(cards[0].template_id));
    }
  }, [cards, targetCardId]);

  const targetCard = useMemo(
    () => cards.find((c) => c.id === targetCardId) || null,
    [cards, targetCardId]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(TEMPLATES.map((t) => t.category)))],
    []
  );

  const visibleTemplates = useMemo(
    () =>
      TEMPLATES.filter((t) => {
        if (tierFilter !== 'all' && t.tier !== tierFilter) return false;
        if (category !== 'All' && t.category !== category) return false;
        return true;
      }),
    [tierFilter, category]
  );

  const selectedTemplate = useMemo(
    () => TEMPLATES.find((t) => t.id === selectedId) || TEMPLATES[0],
    [selectedId]
  );

  const handleApplyToCard = async () => {
    if (!targetCard) {
      router.push({
        pathname: '/card/create',
        params: { template: selectedId },
      });
      return;
    }

    setApplying(true);
    try {
      const updated = await updateCardTemplate({
        cardId: targetCard.id,
        template_id: selectedId,
        accent_color: selectedTemplate.previewAccent,
        font_family: selectedTemplate.defaultFont,
        button_style: selectedTemplate.defaultButtonStyle,
      });
      setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      Alert.alert(
        'Template Applied!',
        `${selectedTemplate.name} is now active for ${updated.full_name}. Your live website updates automatically.`,
        [
          {
            text: 'Customize Further',
            onPress: () => router.push(`/card/${updated.id}/customize`),
          },
          { text: 'OK' },
        ]
      );
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to apply template'
      );
    } finally {
      setApplying(false);
    }
  };

  const previewTargetParams = targetCard
    ? { id: selectedId, cardId: targetCard.id }
    : { id: selectedId };

  return (
    <View className="flex-1 bg-white">
      <ScrollView contentContainerClassName="p-4 pb-36">
        <Text className="text-xl font-extrabold text-slate-900">
          Website Template Gallery
        </Text>
        <Text className="mb-3 mt-1 text-xs leading-5 text-slate-500">
          8 responsive website templates. Every template renders your exact card data
          on one dynamic hosting platform.
        </Text>

        {/* Active Card Picker (when user has existing cards) */}
        {cards.length > 0 ? (
          <View className="mb-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-3">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                Apply Template To Card
              </Text>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/card/create',
                    params: { template: selectedId },
                  })
                }
              >
                <Text className="text-[11px] font-bold text-blue-600">+ New Card</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {cards.map((c) => {
                  const active = c.id === targetCardId;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => {
                        setTargetCardId(c.id);
                        setSelectedId(normalizeTemplateId(c.template_id));
                      }}
                      className={`flex-row items-center rounded-xl border px-3 py-1.5 ${
                        active
                          ? 'border-blue-600 bg-blue-600'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <Ionicons
                        name="card-outline"
                        size={13}
                        color={active ? '#ffffff' : '#475569'}
                      />
                      <Text
                        className={`ml-1.5 text-xs font-bold ${
                          active ? 'text-white' : 'text-slate-700'
                        }`}
                      >
                        {c.full_name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* Free / Premium Filter */}
        <View className="mb-3 flex-row gap-2">
          {(['all', 'free', 'premium'] as const).map((tier) => {
            const active = tierFilter === tier;
            return (
              <Pressable
                key={tier}
                onPress={() => setTierFilter(tier)}
                className={`rounded-full px-3.5 py-1.5 ${
                  active
                    ? tier === 'premium'
                      ? 'bg-violet-600'
                      : 'bg-blue-600'
                    : 'border border-slate-200 bg-slate-50'
                }`}
              >
                <Text
                  className={`text-xs font-bold capitalize ${
                    active ? 'text-white' : 'text-slate-600'
                  }`}
                >
                  {tier === 'all' ? 'All Plans' : tier}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Category Filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
          <View className="flex-row gap-2">
            {categories.map((cat) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 ${
                    active ? 'bg-slate-900' : 'border border-slate-200 bg-white'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      active ? 'text-white' : 'text-slate-600'
                    }`}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {visibleTemplates.map((template, idx) => (
          <AnimatedEntry key={template.id} delay={Math.min(idx * 40, 240)}>
            <TemplateCard
              template={template}
              selected={selectedId === template.id}
              onSelect={() => setSelectedId(template.id)}
              onPreview={() =>
                router.push({
                  pathname: '/template/[id]',
                  params: targetCard
                    ? { id: template.id, cardId: targetCard.id }
                    : { id: template.id },
                })
              }
            />
          </AnimatedEntry>
        ))}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 flex-row gap-2.5 border-t border-slate-200 bg-white p-4">
        <Button
          title="Live Preview"
          variant="outline"
          className="flex-1"
          onPress={() =>
            router.push({
              pathname: '/template/[id]',
              params: previewTargetParams,
            })
          }
        />
        <Button
          title={
            targetCard
              ? `Apply ${selectedTemplate.name}`
              : `Use ${selectedTemplate.name}`
          }
          variant={selectedTemplate.tier === 'premium' ? 'purple' : 'primary'}
          loading={applying}
          className="flex-[2]"
          onPress={handleApplyToCard}
        />
      </View>
    </View>
  );
}
