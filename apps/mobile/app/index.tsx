import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Text, View } from 'react-native';
import { ConfigBanner } from '../src/components/ui/ConfigBanner';
import { useAuth } from '../src/hooks/useAuth';

export default function SplashScreen() {
  const { loading, session, configured } = useAuth();
  const [splashDelayDone, setSplashDelayDone] = useState(false);
  const scale = useRef(new Animated.Value(0.86)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => setSplashDelayDone(true), 950);
    return () => clearTimeout(timer);
  }, [opacity, scale]);

  useEffect(() => {
    if (!configured || loading || !splashDelayDone) return;
    if (session) {
      router.replace('/(tabs)');
    } else {
      router.replace('/(auth)/login');
    }
  }, [configured, loading, session, splashDelayDone]);

  return (
    <View className="flex-1 items-center justify-center bg-white px-6">
      <Animated.View
        style={{ opacity, transform: [{ scale }] }}
        className="items-center"
      >
        <View className="mb-5 flex-row items-center">
          <View className="h-20 w-20 items-center justify-center rounded-3xl bg-blue-600 shadow-lg">
            <Ionicons name="card" size={38} color="#ffffff" />
          </View>
          <View className="-ml-5 -mt-10 h-9 w-9 items-center justify-center rounded-2xl border-2 border-white bg-violet-600 shadow-sm">
            <Ionicons name="sparkles" size={16} color="#ffffff" />
          </View>
        </View>

        <Text className="text-3xl font-extrabold tracking-tight text-slate-900">
          SmartCard <Text className="text-blue-600">Pro</Text>
        </Text>
        <Text className="mt-2 text-center text-sm text-slate-500">
          Digital Business Cards & Instant Website Hosting
        </Text>
      </Animated.View>

      {!configured ? (
        <View className="mt-8 w-full">
          <ConfigBanner />
        </View>
      ) : (
        <View className="mt-10 items-center">
          <ActivityIndicator size="small" color="#2563eb" />
          <Text className="mt-3 text-xs font-medium text-slate-400">
            Preparing your workspace...
          </Text>
        </View>
      )}
    </View>
  );
}
