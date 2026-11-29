import type { CardStatus } from '@smartcard/shared';
import React from 'react';
import { Text, View } from 'react-native';

const STATUS_STYLES: Record<CardStatus, { bg: string; dot: string; text: string; label: string }> = {
  published: {
    bg: 'bg-emerald-50 border-emerald-200',
    dot: 'bg-emerald-500',
    text: 'text-emerald-700',
    label: 'Live',
  },
  draft: {
    bg: 'bg-amber-50 border-amber-200',
    dot: 'bg-amber-500',
    text: 'text-amber-700',
    label: 'Draft',
  },
  deactivated: {
    bg: 'bg-slate-100 border-slate-200',
    dot: 'bg-slate-400',
    text: 'text-slate-600',
    label: 'Deactivated',
  },
};

export function StatusBadge({ status }: { status: CardStatus }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.draft;
  return (
    <View className={`flex-row items-center rounded-full border px-2.5 py-1 ${style.bg}`}>
      <View className={`mr-1.5 h-1.5 w-1.5 rounded-full ${style.dot}`} />
      <Text className={`text-xs font-semibold ${style.text}`}>{style.label}</Text>
    </View>
  );
}
