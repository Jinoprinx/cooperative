import React, { useMemo } from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTenant } from '../../context/TenantContext';
import { useTheme } from '../../context/ThemeContext';

export default function TabLayout() {
  const { isLoading: isTenantLoading } = useTenant();
  const { colorScheme, primaryColor } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  const tabColors = useMemo(
    () => ({
      headerBg: colorScheme === 'dark' ? '#0f172a' : '#f8fafc',
      headerText: colorScheme === 'dark' ? '#f8fafc' : '#0f172a',
      tabBarBg: colorScheme === 'dark' ? '#111c33' : '#ffffff',
      tabBarBorder:
        colorScheme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
      inactiveText:
        colorScheme === 'dark' ? 'rgba(248,250,252,0.45)' : 'rgba(15,23,42,0.45)',
    }),
    [colorScheme]
  );

  if (isTenantLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color={primaryColor} />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        animation: 'none',
        headerShown: true,
        headerStyle: {
          backgroundColor: tabColors.headerBg,
          borderBottomWidth: 1,
          borderBottomColor: tabColors.tabBarBorder,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleStyle: {
          color: tabColors.headerText,
          fontWeight: '700',
          fontSize: 18,
        },
        tabBarStyle: {
          backgroundColor: tabColors.tabBarBg,
          borderTopWidth: 1,
          borderTopColor: tabColors.tabBarBorder,
          height: 58 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarActiveTintColor: primaryColor,
        tabBarInactiveTintColor: tabColors.inactiveText,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="view-dashboard-outline" size={size} color={color} />
          ),
          headerTitle: 'Dashboard',
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Activity',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="swap-vertical" size={size} color={color} />
          ),
          headerTitle: 'Recent Activity',
        }}
      />
      <Tabs.Screen
        name="surety"
        options={{
          title: 'Surety',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="shield-account-outline" size={size} color={color} />
          ),
          headerTitle: 'Surety Requests',
        }}
      />
      <Tabs.Screen
        name="loans"
        options={{
          title: 'Loans',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="hand-coin-outline" size={size} color={color} />
          ),
          headerTitle: 'My Loans',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-outline" size={size} color={color} />
          ),
          headerTitle: 'Profile',
        }}
      />
      <Tabs.Screen
        name="coming-soon"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
