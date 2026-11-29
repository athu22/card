import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAuth } from '../../src/hooks/useAuth';

export default function TabsLayout() {
  const { session, profile, isSubscriptionExpired, loading, configured, refreshProfile, signOut } =
    useAuth();

  if (!loading && configured && !session) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!loading && isSubscriptionExpired) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 p-6">
        <View className="w-full max-w-sm items-center rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-red-50">
            <Ionicons name="lock-closed-outline" size={32} color="#dc2626" />
          </View>
          <Text className="text-center text-xl font-extrabold text-slate-900">
            Account &amp; Card Deactivated
          </Text>
          <Text className="mt-2 text-center text-sm leading-relaxed text-slate-600">
            Your SmartCard Pro validity period has expired
            {profile?.subscription_expires_at
              ? ` (${new Date(profile.subscription_expires_at).toLocaleDateString()})`
              : ''}
            . Please contact your administrator to renew and activate your card &amp; app.
          </Text>

          <Pressable
            onPress={() => refreshProfile()}
            className="mt-6 w-full items-center rounded-2xl bg-blue-600 py-3.5"
          >
            <Text className="text-sm font-bold text-white">Refresh Status</Text>
          </Pressable>

          <Pressable
            onPress={() => signOut()}
            className="mt-2.5 w-full items-center rounded-2xl border border-slate-200 bg-white py-3"
          >
            <Text className="text-sm font-bold text-slate-700">Sign Out</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#64748b',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarStyle: {
          borderTopColor: '#e2e8f0',
          backgroundColor: '#ffffff',
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        headerStyle: {
          backgroundColor: '#ffffff',
        },
        headerShadowVisible: false,
        headerTitleStyle: {
          fontWeight: '800',
          color: '#0f172a',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: 'SmartCard Pro',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={size}
              color={focused ? '#2563eb' : '#64748b'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="cards"
        options={{
          title: 'My Cards',
          headerTitle: 'My Digital Cards',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'wallet' : 'wallet-outline'}
              size={size}
              color={focused ? '#2563eb' : '#64748b'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="templates"
        options={{
          title: 'Templates',
          headerTitle: 'Website Templates',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'color-palette' : 'color-palette-outline'}
              size={size}
              color={focused ? '#7c3aed' : '#64748b'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="leads"
        options={{
          title: 'Leads',
          headerTitle: 'Card Leads',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'people' : 'people-outline'}
              size={size}
              color={focused ? '#2563eb' : '#64748b'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerTitle: 'My Profile',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'person-circle' : 'person-circle-outline'}
              size={size}
              color={focused ? '#7c3aed' : '#64748b'}
            />
          ),
        }}
      />
    </Tabs>
  );
}
