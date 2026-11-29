import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { AnimatedEntry } from '../../src/components/ui/AnimatedEntry';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { SectionCard } from '../../src/components/ui/SectionCard';
import { useAuth } from '../../src/hooks/useAuth';
import { ENV } from '../../src/lib/env';
import { updateProfileName } from '../../src/services/auth.service';
import { openPublicUrl } from '../../src/services/share.service';

export default function ProfileScreen() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [savingName, setSavingName] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || user?.user_metadata?.full_name || '');
  }, [profile?.full_name, user?.user_metadata?.full_name]);

  const handleSaveName = async () => {
    if (!user?.id || !fullName.trim()) {
      Alert.alert('Invalid Name', 'Please enter your name.');
      return;
    }
    setSavingName(true);
    try {
      await updateProfileName(user.id, fullName);
      await refreshProfile();
      Alert.alert('Profile Updated', 'Your display name has been saved.');
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSavingName(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.replace('/(auth)/login');
    } catch (err) {
      Alert.alert('Sign Out Error', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="p-4 pb-12">
      {/* Header Account Card */}
      <AnimatedEntry delay={0}>
        <SectionCard className="mb-4">
          <View className="flex-row items-center">
            <View className="h-16 w-16 items-center justify-center rounded-2xl bg-blue-600">
              <Ionicons name="person" size={28} color="#ffffff" />
            </View>
            <View className="ml-4 flex-1">
              <Text className="text-lg font-extrabold text-slate-900">
                {profile?.full_name || user?.user_metadata?.full_name || 'SmartCard User'}
              </Text>
              <Text className="text-xs text-slate-500">{user?.email}</Text>
              <View className="mt-2 flex-row gap-2">
                <View className="rounded-full bg-blue-50 px-2.5 py-0.5">
                  <Text className="text-[10px] font-bold uppercase text-blue-700">
                    {profile?.role || 'customer'}
                  </Text>
                </View>
                <View className="rounded-full bg-violet-50 px-2.5 py-0.5">
                  <Text className="text-[10px] font-bold uppercase text-violet-700">
                    {profile?.plan || 'free'} plan
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </SectionCard>
      </AnimatedEntry>

      {/* Edit Name */}
      <AnimatedEntry delay={60}>
        <SectionCard
          title="Account Details"
          icon="create-outline"
          accent="blue"
          className="mb-4"
        >
          <Input
            label="Display Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Your full name"
          />
          <Button
            title="Save Profile"
            variant="primary"
            loading={savingName}
            onPress={handleSaveName}
          />
        </SectionCard>
      </AnimatedEntry>

      {/* Subscription Card */}
      <AnimatedEntry delay={120}>
        <Pressable
          onPress={() => router.push('/subscription')}
          className="mb-4 flex-row items-center justify-between rounded-3xl border border-violet-200 bg-violet-50/70 p-5"
        >
          <View className="flex-1 flex-row items-center pr-3">
            <View className="mr-3.5 h-11 w-11 items-center justify-center rounded-2xl bg-violet-600">
              <Ionicons name="diamond-outline" size={20} color="#ffffff" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-slate-900">
                Subscription & Plans
              </Text>
              <Text className="mt-0.5 text-xs text-slate-600">
                Current plan: {(profile?.plan || 'free').toUpperCase()} • Tap to view upgrades
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#7c3aed" />
        </Pressable>
      </AnimatedEntry>

      {/* Hosting Platform */}
      <AnimatedEntry delay={180}>
        <SectionCard
          title="Website Hosting Domain"
          subtitle="All published cards are hosted automatically"
          icon="globe-outline"
          accent="purple"
          className="mb-5"
        >
          <View className="mb-4 rounded-2xl bg-slate-50 p-3.5">
            <Text className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Primary Hosting Domain
            </Text>
            <Text className="mt-0.5 text-xs font-semibold text-blue-700">
              {ENV.publicWebUrl}
            </Text>
          </View>

          <Button
            title="Open SmartCard Pro Website"
            variant="outline"
            icon={<Ionicons name="open-outline" size={16} color="#0f172a" />}
            onPress={() => openPublicUrl(ENV.publicWebUrl).catch(() => {})}
          />

          {profile?.role === 'admin' ? (
            <Button
              title="Open Web Admin Console"
              variant="purple"
              className="mt-2.5"
              icon={<Ionicons name="shield-checkmark-outline" size={16} color="#ffffff" />}
              onPress={() => openPublicUrl(`${ENV.publicWebUrl}/admin`).catch(() => {})}
            />
          ) : null}
        </SectionCard>
      </AnimatedEntry>

      <Button
        title="Sign Out"
        variant="danger"
        loading={signingOut}
        icon={<Ionicons name="log-out-outline" size={18} color="#ffffff" />}
        onPress={handleSignOut}
      />
    </ScrollView>
  );
}
