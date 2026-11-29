import '../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/hooks/useAuth';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            headerStyle: { backgroundColor: '#ffffff' },
            headerTintColor: '#0f172a',
            headerTitleStyle: { fontWeight: '700' },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: '#ffffff' },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="card/create"
            options={{
              headerShown: true,
              title: 'Create Digital Card',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="card/[id]/index"
            options={{
              headerShown: true,
              title: 'Card Hub',
              headerBackTitle: 'Cards',
            }}
          />
          <Stack.Screen
            name="card/[id]/edit"
            options={{
              headerShown: true,
              title: 'Edit Digital Card',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="card/[id]/customize"
            options={{
              headerShown: true,
              title: 'Customize Website',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="card/[id]/communities"
            options={{
              headerShown: true,
              title: 'Communities & Associations',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="card/[id]/publish"
            options={{
              headerShown: true,
              title: 'Publish Card',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="card/[id]/qr"
            options={{
              headerShown: true,
              title: 'QR Code',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="card/[id]/share"
            options={{
              headerShown: true,
              title: 'Share Card',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="template/[id]"
            options={{
              headerShown: true,
              title: 'Template Preview',
              headerBackTitle: 'Templates',
            }}
          />
          <Stack.Screen
            name="subscription"
            options={{
              headerShown: true,
              title: 'Subscription Plans',
              headerBackTitle: 'Profile',
            }}
          />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
