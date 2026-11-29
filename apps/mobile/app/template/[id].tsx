import {
  DEFAULT_VISIBLE_SECTIONS,
  createSampleBusinessCard,
  getTemplateById,
  type BusinessCard,
  type ButtonStyleOption,
  type FontFamilyOption,
  type VisibleSections,
} from '@smartcard/shared';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { CardPreview } from '../../src/components/CardPreview';
import { AnimatedEntry } from '../../src/components/ui/AnimatedEntry';
import { Button } from '../../src/components/ui/Button';
import { getCardById, updateCardTemplate } from '../../src/services/cards.service';

const PREVIEW_ACCENTS = ['#2563EB', '#7C3AED', '#0F172A', '#D4AF37', '#0D9488', '#EA580C'];
const FONT_OPTIONS: Array<{ id: FontFamilyOption; label: string }> = [
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'mono', label: 'Mono' },
  { id: 'display', label: 'Display' },
];
const BUTTON_OPTIONS: Array<{ id: ButtonStyleOption; label: string }> = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'pill', label: 'Pill' },
  { id: 'sharp', label: 'Sharp' },
  { id: 'outline', label: 'Outline' },
];
const SECTION_LABELS: Array<{ key: keyof VisibleSections; label: string }> = [
  { key: 'about', label: 'About' },
  { key: 'contact', label: 'Contact' },
  { key: 'services', label: 'Services' },
  { key: 'social', label: 'Social' },
  { key: 'map', label: 'Map' },
  { key: 'inquiry', label: 'Inquiry' },
];

export default function TemplatePreviewScreen() {
  const { id, cardId } = useLocalSearchParams<{ id: string; cardId?: string }>();
  const template = getTemplateById(id);

  const [targetCard, setTargetCard] = useState<BusinessCard | null>(null);
  const [accentColor, setAccentColor] = useState(template.previewAccent);
  const [fontFamily, setFontFamily] = useState<FontFamilyOption>(template.defaultFont);
  const [buttonStyle, setButtonStyle] = useState<ButtonStyleOption>(
    template.defaultButtonStyle
  );
  const [visibleSections, setVisibleSections] = useState<VisibleSections>({
    ...DEFAULT_VISIBLE_SECTIONS,
  });
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (!cardId) return;
    getCardById(cardId)
      .then((c) => {
        setTargetCard(c);
        setVisibleSections({
          ...DEFAULT_VISIBLE_SECTIONS,
          ...(c.visible_sections || {}),
        });
      })
      .catch(() => {});
  }, [cardId]);

  const baseCard = targetCard ?? createSampleBusinessCard(template.id);
  const previewCard: BusinessCard = {
    ...baseCard,
    template_id: template.id,
    accent_color: accentColor,
    font_family: fontFamily,
    button_style: buttonStyle,
    visible_sections: visibleSections,
  };

  const handleApplyOrCreate = async () => {
    if (!targetCard) {
      router.push({
        pathname: '/card/create',
        params: { template: template.id },
      });
      return;
    }

    setApplying(true);
    try {
      await updateCardTemplate({
        cardId: targetCard.id,
        template_id: template.id,
        accent_color: accentColor,
        font_family: fontFamily,
        button_style: buttonStyle,
        visible_sections: visibleSections,
      });
      Alert.alert(
        'Website Updated!',
        `${template.name} has been applied to ${targetCard.full_name} and is live on your URL.`,
        [{ text: 'Done', onPress: () => router.back() }]
      );
    } catch (err) {
      Alert.alert('Apply Failed', err instanceof Error ? err.message : 'Try again');
    } finally {
      setApplying(false);
    }
  };

  return (
    <View className="flex-1 bg-white">
      <ScrollView contentContainerClassName="p-4 pb-28">
        <AnimatedEntry delay={0}>
          <View className="mb-4 rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-2">
                <Text className="text-lg font-extrabold text-slate-900">
                  {template.name}
                </Text>
                <Text className="text-xs text-slate-500">
                  {template.category}
                  {targetCard ? ` • Previewing with ${targetCard.full_name}` : ''}
                </Text>
              </View>
              <View
                className={`rounded-full px-3 py-1 ${
                  template.tier === 'premium' ? 'bg-violet-600' : 'bg-blue-600'
                }`}
              >
                <Text className="text-[11px] font-bold uppercase text-white">
                  {template.tier}
                </Text>
              </View>
            </View>
            <Text className="mt-2 text-xs leading-5 text-slate-600">
              {template.description}
            </Text>

            <Text className="mb-2 mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Theme Color
            </Text>
            <View className="mb-3 flex-row gap-2.5">
              {PREVIEW_ACCENTS.map((hex) => (
                <Pressable
                  key={hex}
                  onPress={() => setAccentColor(hex)}
                  style={{ backgroundColor: hex }}
                  className={`h-8 w-8 rounded-full ${
                    accentColor === hex ? 'border-2 border-slate-900' : ''
                  }`}
                />
              ))}
            </View>

            <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Font
            </Text>
            <View className="mb-3 flex-row flex-wrap gap-2">
              {FONT_OPTIONS.map((f) => (
                <Pressable
                  key={f.id}
                  onPress={() => setFontFamily(f.id)}
                  className={`rounded-xl px-3 py-1.5 ${
                    fontFamily === f.id ? 'bg-blue-600' : 'border border-slate-200 bg-white'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      fontFamily === f.id ? 'text-white' : 'text-slate-700'
                    }`}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Button Style
            </Text>
            <View className="mb-3 flex-row flex-wrap gap-2">
              {BUTTON_OPTIONS.map((b) => (
                <Pressable
                  key={b.id}
                  onPress={() => setButtonStyle(b.id)}
                  className={`rounded-xl px-3 py-1.5 ${
                    buttonStyle === b.id
                      ? 'bg-violet-600'
                      : 'border border-slate-200 bg-white'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      buttonStyle === b.id ? 'text-white' : 'text-slate-700'
                    }`}
                  >
                    {b.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Website Sections
            </Text>
            <View className="flex-row flex-wrap gap-x-4 gap-y-2">
              {SECTION_LABELS.map(({ key, label }) => (
                <View key={key} className="flex-row items-center gap-1.5">
                  <Switch
                    value={visibleSections[key]}
                    trackColor={{ false: '#cbd5e1', true: '#7c3aed' }}
                    thumbColor="#ffffff"
                    onValueChange={(val) =>
                      setVisibleSections((prev) => ({ ...prev, [key]: val }))
                    }
                  />
                  <Text className="text-xs font-medium text-slate-700">{label}</Text>
                </View>
              ))}
            </View>
          </View>
        </AnimatedEntry>

        <AnimatedEntry delay={80}>
          <CardPreview card={previewCard} />
        </AnimatedEntry>
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 border-t border-slate-200 bg-white p-4">
        <Button
          title={
            targetCard
              ? `Apply ${template.name} to ${targetCard.full_name}`
              : `Select & Use ${template.name}`
          }
          variant={template.tier === 'premium' ? 'purple' : 'primary'}
          loading={applying}
          onPress={handleApplyOrCreate}
        />
      </View>
    </View>
  );
}
