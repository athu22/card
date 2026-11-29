import type { TemplateDefinition } from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

interface TemplateCardProps {
  template: TemplateDefinition;
  selected?: boolean;
  onSelect?: () => void;
  onPreview?: () => void;
}

export function TemplateCard({
  template,
  selected,
  onSelect,
  onPreview,
}: TemplateCardProps) {
  const isPremium = template.tier === 'premium';

  return (
    <View
      className={`mb-4 overflow-hidden rounded-3xl border-2 bg-white shadow-sm ${
        selected ? 'border-blue-600' : 'border-slate-200'
      }`}
    >
      {/* Visual Mini Preview */}
      <Pressable
        onPress={onPreview || onSelect}
        style={{ backgroundColor: template.previewBg }}
        className="h-36 justify-between p-4"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <View
              style={{ backgroundColor: template.previewAccent }}
              className="h-10 w-10 items-center justify-center rounded-2xl"
            >
              <Text className="text-xs font-extrabold text-white">RP</Text>
            </View>
            <View className="ml-3">
              <Text
                style={{ color: template.previewText }}
                className="text-sm font-extrabold"
              >
                Rahul Patil
              </Text>
              <Text
                style={{ color: template.previewText, opacity: 0.72 }}
                className="text-xs"
              >
                {template.category} • SmartCard Pro
              </Text>
            </View>
          </View>

          <View
            className={`rounded-full px-2.5 py-1 ${
              isPremium ? 'bg-violet-600' : 'bg-blue-600'
            }`}
          >
            <Text className="text-[10px] font-extrabold uppercase text-white">
              {isPremium ? 'Premium' : 'Free'}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <View className="flex-row gap-2">
            <View
              style={{ backgroundColor: template.previewAccent }}
              className="h-6 w-20 rounded-lg opacity-95"
            />
            <View
              style={{
                borderColor: template.previewAccent,
                borderWidth: 1,
              }}
              className="h-6 w-20 rounded-lg"
            />
          </View>
          <View className="rounded-lg bg-black/10 px-2 py-1">
            <Text
              style={{ color: template.previewText }}
              className="text-[10px] font-semibold"
            >
              {template.defaultFont} • {template.defaultButtonStyle}
            </Text>
          </View>
        </View>
      </Pressable>

      {/* Details & Action Buttons */}
      <View className="p-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Text className="text-base font-extrabold text-slate-900">
              {template.name}
            </Text>
            <View className="ml-2 rounded-lg bg-slate-100 px-2 py-0.5">
              <Text className="text-[10px] font-semibold text-slate-600">
                {template.category}
              </Text>
            </View>
          </View>
          {selected ? (
            <Ionicons name="checkmark-circle" size={22} color="#2563eb" />
          ) : null}
        </View>

        <Text className="mt-1.5 text-xs leading-4 text-slate-500">
          {template.description}
        </Text>

        <View className="mt-4 flex-row gap-2.5">
          {onPreview ? (
            <Pressable
              onPress={onPreview}
              className="flex-1 flex-row items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-2.5 active:bg-slate-100"
            >
              <Ionicons name="eye-outline" size={15} color="#334155" />
              <Text className="ml-1.5 text-xs font-bold text-slate-800">
                Live Preview
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={onSelect}
            className={`flex-1 flex-row items-center justify-center rounded-xl py-2.5 ${
              selected
                ? 'bg-blue-600'
                : isPremium
                ? 'bg-violet-600 active:bg-violet-700'
                : 'bg-blue-600 active:bg-blue-700'
            }`}
          >
            <Ionicons
              name={selected ? 'checkmark-done' : 'checkmark-circle-outline'}
              size={15}
              color="#ffffff"
            />
            <Text className="ml-1.5 text-xs font-bold text-white">
              {selected ? 'Selected' : 'Select'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
