import type { CardLead, LeadStatus } from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { AnimatedEntry } from '../../src/components/ui/AnimatedEntry';
import { useAuth } from '../../src/hooks/useAuth';
import {
  deleteLead,
  listMyLeads,
  updateLeadStatus,
} from '../../src/services/leads.service';

const STATUS_BADGES: Record<
  LeadStatus,
  { bg: string; text: string; label: string }
> = {
  new: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', label: 'New' },
  contacted: {
    bg: 'bg-violet-50 border-violet-200',
    text: 'text-violet-700',
    label: 'Contacted',
  },
  converted: {
    bg: 'bg-emerald-50 border-emerald-200',
    text: 'text-emerald-700',
    label: 'Converted',
  },
};

export default function LeadsScreen() {
  const { user } = useAuth();
  const [leads, setLeads] = useState<CardLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | LeadStatus>('all');
  const [error, setError] = useState<string | null>(null);

  const loadLeads = useCallback(
    async (isRefresh = false) => {
      if (!user?.id) {
        setLeads([]);
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const result = await listMyLeads(user.id);
        setLeads(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load leads');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user?.id]
  );

  useFocusEffect(
    useCallback(() => {
      loadLeads(false);
    }, [loadLeads])
  );

  const filteredLeads = useMemo(
    () => (filter === 'all' ? leads : leads.filter((l) => l.status === filter)),
    [leads, filter]
  );

  const handleCycleStatus = async (lead: CardLead) => {
    const next: LeadStatus =
      lead.status === 'new'
        ? 'contacted'
        : lead.status === 'contacted'
        ? 'converted'
        : 'new';
    try {
      const updated = await updateLeadStatus(lead.id, next);
      setLeads((prev) => prev.map((l) => (l.id === lead.id ? updated : l)));
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Try again');
    }
  };

  const handleDelete = (lead: CardLead) => {
    Alert.alert('Remove Lead', `Delete inquiry from ${lead.visitor_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteLead(lead.id);
            setLeads((prev) => prev.filter((l) => l.id !== lead.id));
          } catch (err) {
            Alert.alert('Delete Failed', err instanceof Error ? err.message : 'Try again');
          }
        },
      },
    ]);
  };

  if (loading && leads.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <FlatList
        data={filteredLeads}
        keyExtractor={(item) => item.id}
        contentContainerClassName="p-4 pb-12"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadLeads(true)}
            tintColor="#2563eb"
          />
        }
        ListHeaderComponent={
          <View className="mb-4">
            <View className="mb-3 flex-row gap-2">
              {(['all', 'new', 'contacted', 'converted'] as const).map((st) => {
                const active = filter === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => setFilter(st)}
                    className={`rounded-full px-3.5 py-1.5 ${
                      active ? 'bg-blue-600' : 'border border-slate-200 bg-slate-50'
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold capitalize ${
                        active ? 'text-white' : 'text-slate-600'
                      }`}
                    >
                      {st}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {error ? (
              <View className="rounded-xl border border-red-200 bg-red-50 p-3">
                <Text className="text-xs text-red-700">{error}</Text>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => {
          const badge = STATUS_BADGES[item.status] || STATUS_BADGES.new;
          return (
            <AnimatedEntry delay={Math.min(index * 45, 220)}>
              <View className="mb-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-2">
                    <Text className="text-base font-bold text-slate-900">
                      {item.visitor_name}
                    </Text>
                    {item.card ? (
                      <Text className="mt-0.5 text-[11px] font-medium text-violet-600">
                        From card: {item.card.full_name}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => handleCycleStatus(item)}
                    className={`rounded-full border px-2.5 py-1 ${badge.bg}`}
                  >
                    <Text className={`text-[11px] font-bold ${badge.text}`}>
                      {badge.label}
                    </Text>
                  </Pressable>
                </View>

                {item.message ? (
                  <Text className="mt-2.5 rounded-2xl bg-slate-50 p-3 text-xs leading-5 text-slate-700">
                    {item.message}
                  </Text>
                ) : null}

                <View className="mt-3 flex-row items-center justify-between border-t border-slate-100 pt-3">
                  <View className="flex-row gap-2">
                    {item.visitor_phone ? (
                      <Pressable
                        onPress={() =>
                          Linking.openURL(`tel:${item.visitor_phone}`).catch(() => {})
                        }
                        className="flex-row items-center rounded-xl bg-blue-50 px-3 py-1.5"
                      >
                        <Ionicons name="call-outline" size={14} color="#2563eb" />
                        <Text className="ml-1 text-xs font-semibold text-blue-700">
                          Call
                        </Text>
                      </Pressable>
                    ) : null}
                    {item.visitor_email ? (
                      <Pressable
                        onPress={() =>
                          Linking.openURL(`mailto:${item.visitor_email}`).catch(() => {})
                        }
                        className="flex-row items-center rounded-xl bg-violet-50 px-3 py-1.5"
                      >
                        <Ionicons name="mail-outline" size={14} color="#7c3aed" />
                        <Text className="ml-1 text-xs font-semibold text-violet-700">
                          Email
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <Pressable onPress={() => handleDelete(item)} className="p-1.5">
                    <Ionicons name="trash-outline" size={16} color="#ef4444" />
                  </Pressable>
                </View>
              </View>
            </AnimatedEntry>
          );
        }}
        ListEmptyComponent={
          <View className="mt-8 items-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 p-8">
            <View className="mb-3 h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
              <Ionicons name="people-outline" size={28} color="#2563eb" />
            </View>
            <Text className="text-lg font-bold text-slate-900">No Inquiries Yet</Text>
            <Text className="mt-1.5 text-center text-xs leading-5 text-slate-500">
              When visitors submit the Inquiry form on your published card website,
              their contact details appear here automatically.
            </Text>
          </View>
        }
      />
    </View>
  );
}
