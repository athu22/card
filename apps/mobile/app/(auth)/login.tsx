import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedEntry } from '../../src/components/ui/AnimatedEntry';
import { Button } from '../../src/components/ui/Button';
import { ConfigBanner } from '../../src/components/ui/ConfigBanner';
import { Input } from '../../src/components/ui/Input';
import { useAuth } from '../../src/hooks/useAuth';
import { signInWithEmail } from '../../src/services/auth.service';

export default function LoginScreen() {
  const { configured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing Details', 'Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      router.replace('/(tabs)');
    } catch (err) {
      Alert.alert(
        'Sign In Failed',
        err instanceof Error ? err.message : 'Unable to sign in.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView contentContainerClassName="flex-grow justify-center px-6 py-8">
          <AnimatedEntry>
            <View className="mb-8 items-center">
              <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-sm">
                <Ionicons name="card-outline" size={32} color="#ffffff" />
              </View>
              <Text className="text-3xl font-extrabold text-slate-900">
                Welcome Back
              </Text>
              <Text className="mt-1.5 text-center text-sm text-slate-500">
                Sign in to manage your digital cards and hosted websites.
              </Text>
            </View>

            {!configured ? <ConfigBanner /> : null}

            <View className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <Input
                label="Email Address"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="you@company.com"
                value={email}
                onChangeText={setEmail}
              />
              <Input
                label="Password"
                secureTextEntry
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
              />

              <Button
                title="Sign In"
                variant="primary"
                loading={submitting}
                disabled={!configured}
                onPress={handleLogin}
                className="mt-2"
              />
            </View>

            <View className="mt-6 flex-row items-center justify-center">
              <Text className="text-sm text-slate-600">New to SmartCard Pro? </Text>
              <Link href="/(auth)/signup" className="text-sm font-bold text-violet-600">
                Create account
              </Link>
            </View>
          </AnimatedEntry>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
