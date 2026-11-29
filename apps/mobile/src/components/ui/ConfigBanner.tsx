import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

export function ConfigBanner() {
  return (
    <View className="m-4 rounded-2xl border border-amber-300 bg-amber-50 p-4">
      <View className="flex-row items-center">
        <Ionicons name="warning-outline" size={20} color="#b45309" />
        <Text className="ml-2 text-sm font-bold text-amber-900">
          Supabase Environment Required
        </Text>
      </View>
      <Text className="mt-2 text-xs leading-5 text-amber-800">
        Set EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY, and
        EXPO_PUBLIC_PUBLIC_WEB_URL in apps/mobile/.env to connect authentication,
        database persistence, and live card publishing.
      </Text>
    </View>
  );
}
