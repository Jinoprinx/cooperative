import React, { useMemo } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTenant } from '../../context/TenantContext';
import { useTheme } from '../../context/ThemeContext';

export default function AdminLayout() {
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
        colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.08)' : 'rgba(15, 23, 42, 0.08)',
      inactiveText:
        colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.45)' : 'rgba(15, 23, 42, 0.45)',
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
          title: 'Overview',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'view-dashboard' : 'view-dashboard-outline'}
              size={size}
              color={color}
            />
          ),
          headerTitle: 'Admin Console',
        }}
      />
      <Tabs.Screen
        name="members"
        options={{
          title: 'Members',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'account-group' : 'account-group-outline'}
              size={size}
              color={color}
            />
          ),
          headerTitle: 'Manage Members',
        }}
      />
      <Tabs.Screen
        name="loans"
        options={{
          title: 'Loans',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'hand-coin' : 'hand-coin-outline'}
              size={size}
              color={color}
            />
          ),
          headerTitle: 'Loan Administration',
        }}
      />
      <Tabs.Screen
        name="payments"
        options={{
          title: 'Payments',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cash-register" size={size} color={color} />
          ),
          headerTitle: 'Payment Verification',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'account' : 'account-outline'}
              size={size}
              color={color}
            />
          ),
          headerTitle: 'Admin Profile',
        }}
      />
      <Tabs.Screen
        name="member-ledger"
        options={{
          href: null,
          headerShown: false,
        }}
      />
    </Tabs>
  );
}
