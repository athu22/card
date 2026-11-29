import type { PlanTier } from '@smartcard/shared';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { AnimatedEntry } from '../src/components/ui/AnimatedEntry';
import { Button } from '../src/components/ui/Button';
import { useAuth } from '../src/hooks/useAuth';
import { updateProfilePlan } from '../src/services/auth.service';

interface PlanSpec {
  id: PlanTier;
  name: string;
  price: string;
  tagline: string;
  accent: 'blue' | 'purple';
  features: string[];
}

const PLANS: PlanSpec[] = [
  {
    id: 'free',
    name: 'Starter Free',
    price: '₹0 / mo',
    tagline: 'Launch your first digital card website for free.',
    accent: 'blue',
    features: [
      '1 Published Digital Card Website',
      'Instant QR Code & WhatsApp Sharing',
      'vCard (.vcf) Contact Download',
      'Standard Website Templates',
    ],
  },
  {
    id: 'pro',
    name: 'SmartCard Pro',
    price: '₹299 / mo',
    tagline: 'For founders, consultants, and growing professionals.',
    accent: 'purple',
    features: [
      'Up to 10 Digital Business Cards',
      'All 5 Premium Website Templates',
      'Custom URL Slugs & Lead Capture',
      'Views & WhatsApp Click Analytics',
    ],
  },
  {
    id: 'business',
    name: 'Business Teams',
    price: '₹999 / mo',
    tagline: 'Built for agencies, sales teams, and enterprises.',
    accent: 'blue',
    features: [
      'Unlimited Team Digital Cards',
      'Priority Hosting & Central Admin Console',
      'Custom Brand Colors & Company Logos',
      'Full Leads CRM & Export Support',
    ],
  },
];

export default function SubscriptionScreen() {
  const { user, profile, refreshProfile } = useAuth();
  const [updatingPlan, setUpdatingPlan] = useState<PlanTier | null>(null);
  const currentPlan: PlanTier = profile?.plan || 'free';

  const handleSelectPlan = async (planId: PlanTier) => {
    if (!user?.id || planId === currentPlan) return;
    setUpdatingPlan(planId);
    try {
      await updateProfilePlan(user.id, planId);
      await refreshProfile();
      Alert.alert(
        'Plan Updated',
        `Your account plan is now set to ${planId.toUpperCase()}.`
      );
    } catch (err) {
      Alert.alert(
        'Plan Update Failed',
        err instanceof Error ? err.message : 'Unable to switch plan'
      );
    } finally {
      setUpdatingPlan(null);
    }
  };

  return (
    <ScrollView className="flex-1 bg-white" contentContainerClassName="p-4 pb-12">
      <AnimatedEntry delay={0}>
        <View className="mb-5 rounded-3xl bg-violet-600 p-5">
          <Text className="text-xs font-bold uppercase tracking-wider text-violet-200">
            Active Subscription
          </Text>
          <Text className="mt-1 text-2xl font-extrabold capitalize text-white">
            {currentPlan} Plan
          </Text>
          <Text className="mt-1 text-xs text-violet-100">
            All hosted card websites run on SmartCard Pro edge hosting with zero extra
            hosting fees.
          </Text>
        </View>
      </AnimatedEntry>

      {PLANS.map((plan, idx) => {
        const isActive = currentPlan === plan.id;
        const isPurple = plan.accent === 'purple';

        return (
          <AnimatedEntry key={plan.id} delay={(idx + 1) * 60}>
            <View
              className={`mb-4 rounded-3xl border-2 bg-white p-5 shadow-sm ${
                isActive
                  ? isPurple
                    ? 'border-violet-600'
                    : 'border-blue-600'
                  : 'border-slate-200'
              }`}
            >
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-lg font-extrabold text-slate-900">
                    {plan.name}
                  </Text>
                  <Text className="mt-0.5 text-xs text-slate-500">{plan.tagline}</Text>
                </View>
                <View
                  className={`rounded-2xl px-3 py-1.5 ${
                    isPurple ? 'bg-violet-50' : 'bg-blue-50'
                  }`}
                >
                  <Text
                    className={`text-sm font-extrabold ${
                      isPurple ? 'text-violet-700' : 'text-blue-700'
                    }`}
                  >
                    {plan.price}
                  </Text>
                </View>
              </View>

              <View className="my-4 gap-2.5">
                {plan.features.map((feat) => (
                  <View key={feat} className="flex-row items-center">
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={isPurple ? '#7c3aed' : '#2563eb'}
                    />
                    <Text className="ml-2.5 text-xs font-medium text-slate-700">
                      {feat}
                    </Text>
                  </View>
                ))}
              </View>

              <Button
                title={isActive ? 'Current Active Plan' : `Switch to ${plan.name}`}
                variant={isActive ? 'outline' : isPurple ? 'purple' : 'primary'}
                disabled={isActive}
                loading={updatingPlan === plan.id}
                onPress={() => handleSelectPlan(plan.id)}
              />
            </View>
          </AnimatedEntry>
        );
      })}
    </ScrollView>
  );
}
