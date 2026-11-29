import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedEntry } from '../../src/components/ui/AnimatedEntry';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { useAuth } from '../../src/hooks/useAuth';
import { signUpWithEmail } from '../../src/services/auth.service';

export default function RegisterScreen() {
  const { configured } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSignup = async () => {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      Alert.alert(
        'Check Your Details',
        'Please enter your full name, a valid email, and a password of at least 6 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUpWithEmail({ fullName, email, password });
      if (result.session) {
        router.replace('/(tabs)');
      } else {
        Alert.alert(
          'Verify Your Email',
          'We sent a confirmation link to your email. Confirm your account, then sign in.',
          [{ text: 'OK', onPress: () => router.replace('/(auth)/login') }]
        );
      }
    } catch (err) {
      Alert.alert(
        'Registration Failed',
        err instanceof Error ? err.message : 'Unable to create account.'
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
              <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-violet-600 shadow-sm">
                <Ionicons name="sparkles-outline" size={30} color="#ffffff" />
              </View>
              <Text className="text-3xl font-extrabold text-slate-900">
                Create Account
              </Text>
              <Text className="mt-1.5 text-center text-sm text-slate-500">
                Launch your hosted digital business card website in under a minute.
              </Text>
            </View>

            <View className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <Input
                label="Full Name"
                placeholder="Rahul Patil"
                value={fullName}
                onChangeText={setFullName}
              />
              <Input
                label="Work Email"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="rahul@company.com"
                value={email}
                onChangeText={setEmail}
              />
              <Input
                label="Password"
                secureTextEntry
                placeholder="Minimum 6 characters"
                value={password}
                onChangeText={setPassword}
              />

              <Button
                title="Register & Continue"
                variant="purple"
                loading={submitting}
                disabled={!configured}
                onPress={handleSignup}
                className="mt-2"
              />
            </View>

            <View className="mt-6 flex-row items-center justify-center">
              <Text className="text-sm text-slate-600">Already registered? </Text>
              <Link href="/(auth)/login" className="text-sm font-bold text-blue-600">
                Sign in
              </Link>
            </View>
          </AnimatedEntry>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
