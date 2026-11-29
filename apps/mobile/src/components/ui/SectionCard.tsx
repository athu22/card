import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

interface SectionCardProps {
  title?: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  accent?: 'blue' | 'purple';
  children: React.ReactNode;
  className?: string;
}

export function SectionCard({
  title,
  subtitle,
  icon,
  accent = 'blue',
  children,
  className = '',
}: SectionCardProps) {
  const iconBg = accent === 'purple' ? 'bg-violet-50' : 'bg-blue-50';
  const iconColor = accent === 'purple' ? '#7c3aed' : '#2563eb';

  return (
    <View
      className={`rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm ${className}`}
    >
      {title ? (
        <View className="mb-4 flex-row items-center">
          {icon ? (
            <View
              className={`mr-3 h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}
            >
              <Ionicons name={icon} size={18} color={iconColor} />
            </View>
          ) : null}
          <View className="flex-1">
            <Text className="text-base font-bold text-slate-900">{title}</Text>
            {subtitle ? (
              <Text className="mt-0.5 text-xs text-slate-500">{subtitle}</Text>
            ) : null}
          </View>
        </View>
      ) : null}
      {children}
    </View>
  );
}
