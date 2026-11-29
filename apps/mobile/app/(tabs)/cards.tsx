import { getTemplateById, type BusinessCard, type CardStatus } from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AnimatedEntry } from '../../src/components/ui/AnimatedEntry';
import { Button } from '../../src/components/ui/Button';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { useCards } from '../../src/hooks/useCards';
import { getCardPublicUrl } from '../../src/services/cards.service';

function CardListAvatar({ item }: { item: BusinessCard }) {
  const [imgError, setImgError] = useState(false);
  const avatarUri = item.avatar_url?.trim() || '';

  useEffect(() => {
    setImgError(false);
  }, [avatarUri]);

  if (avatarUri && !imgError) {
    return (
      <Image
        key={avatarUri}
        source={{ uri: avatarUri }}
        className="h-12 w-12 rounded-2xl bg-slate-100"
        resizeMode="cover"
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <View
      style={{ backgroundColor: item.accent_color || '#2563eb' }}
      className="h-12 w-12 items-center justify-center rounded-2xl"
    >
      <Text className="text-base font-bold text-white">
        {item.full_name.slice(0, 2).toUpperCase()}
      </Text>
    </View>
  );
}

export default function MyCardsScreen() {
  const { cards, loading, refreshing, error, refresh } = useCards();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | CardStatus>('all');

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (filter !== 'all' && c.status !== filter) return false;
      if (!q) return true;
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.job_title.toLowerCase().includes(q) ||
        (c.company || '').toLowerCase().includes(q) ||
        (c.slug || '').toLowerCase().includes(q)
      );
    });
  }, [cards, search, filter]);

  const renderItem = ({ item, index }: { item: BusinessCard; index: number }) => {
    const publicUrl = getCardPublicUrl(item.slug);
    const tpl = getTemplateById(item.template_id);

    return (
      <AnimatedEntry delay={Math.min(index * 45, 220)}>
        <Pressable
          onPress={() => router.push(`/card/${item.id}`)}
          className="mb-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center pr-3">
              <CardListAvatar item={item} />
              <View className="ml-3 flex-1">
                <Text className="text-base font-bold text-slate-900" numberOfLines={1}>
                  {item.full_name}
                </Text>
                <Text className="text-xs text-slate-500" numberOfLines={1}>
                  {item.job_title}
                  {item.company ? ` • ${item.company}` : ''}
                </Text>
              </View>
            </View>
            <StatusBadge status={item.status} />
          </View>

          <View className="mt-3 flex-row items-center justify-between rounded-2xl bg-slate-50 px-3 py-2">
            <Text className="flex-1 text-xs font-medium text-blue-700" numberOfLines={1}>
              {publicUrl || 'Draft (not published yet)'}
            </Text>
            <Text className="ml-2 text-[11px] font-semibold text-slate-500">
              {tpl.name}
            </Text>
          </View>

          <View className="mt-3 flex-row items-center gap-2 border-t border-slate-100 pt-3">
            <Pressable
              onPress={() => router.push(`/card/${item.id}/edit`)}
              className="flex-1 flex-row items-center justify-center rounded-xl border border-slate-200 py-2"
            >
              <Ionicons name="create-outline" size={14} color="#334155" />
              <Text className="ml-1 text-xs font-semibold text-slate-700">Edit</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push(`/card/${item.id}/qr`)}
              className="flex-1 flex-row items-center justify-center rounded-xl bg-blue-50 py-2"
            >
              <Ionicons name="qr-code-outline" size={14} color="#2563eb" />
              <Text className="ml-1 text-xs font-semibold text-blue-700">QR</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push(`/card/${item.id}/share`)}
              className="flex-1 flex-row items-center justify-center rounded-xl bg-violet-50 py-2"
            >
              <Ionicons name="share-social-outline" size={14} color="#7c3aed" />
              <Text className="ml-1 text-xs font-semibold text-violet-700">Share</Text>
            </Pressable>
          </View>
        </Pressable>
      </AnimatedEntry>
    );
  };

  if (loading && cards.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <FlatList
        data={filteredCards}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerClassName="p-4 pb-24"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#2563eb" />
        }
        ListHeaderComponent={
          <View className="mb-4">
            <View className="mb-3 flex-row items-center rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <Ionicons name="search-outline" size={18} color="#94a3b8" />
              <TextInput
                placeholder="Search cards by name, company, or slug..."
                placeholderTextColor="#94a3b8"
                value={search}
                onChangeText={setSearch}
                className="ml-2 flex-1 text-sm text-slate-900"
              />
            </View>

            <View className="flex-row gap-2">
              {(['all', 'published', 'draft', 'deactivated'] as const).map((st) => {
                const active = filter === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => setFilter(st)}
                    className={`rounded-full px-3.5 py-1.5 ${
                      active ? 'bg-blue-600' : 'border border-slate-200 bg-white'
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold capitalize ${
                        active ? 'text-white' : 'text-slate-600'
                      }`}
                    >
                      {st === 'published' ? 'Live' : st}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {error ? (
              <View className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                <Text className="text-xs font-medium text-red-700">{error}</Text>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View className="mt-6 items-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 p-8">
            <Ionicons name="wallet-outline" size={34} color="#2563eb" />
            <Text className="mt-3 text-lg font-bold text-slate-900">No Cards Found</Text>
            <Text className="mt-1 text-center text-xs text-slate-500">
              Create your digital card and publish it to your live domain.
            </Text>
            <Button
              title="Create Digital Card"
              onPress={() => router.push('/card/create')}
              className="mt-4 w-full"
            />
          </View>
        }
      />

      <Pressable
        onPress={() => router.push('/card/create')}
        className="absolute bottom-5 right-5 flex-row items-center rounded-full bg-blue-600 px-5 py-3.5 shadow-lg"
      >
        <Ionicons name="add" size={20} color="#ffffff" />
        <Text className="ml-1.5 text-sm font-bold text-white">New Card</Text>
      </Pressable>
    </View>
  );
}
