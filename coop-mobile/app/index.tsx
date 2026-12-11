import React from 'react';
import { View, Text, ActivityIndicator, ScrollView, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { useTheme } from '../context/ThemeContext';
import { ScalePressable } from '../components/ui/ScalePressable';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.14)';
}

export default function Index() {
  const { isAuthenticated, isLoading: isAuthLoading, user } = useAuth();
  const { tenant, tenantDetails, isLoading: isTenantLoading, clearTenant } = useTenant();
  const { primaryColor } = useTheme();
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const entering = (delay = 0) =>
    reducedMotion
      ? FadeIn.duration(180).delay(delay)
      : FadeInDown.duration(340).delay(delay).easing(EASE_OUT);

  const handleVisitMainSite = async () => {
    await clearTenant();
  };

  if (isAuthLoading || isTenantLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color={primaryColor} />
      </View>
    );
  }

  // 1. Tenant Home View
  if (tenant) {
    const isRegistrationOpen = tenantDetails?.settings?.registrationOpen !== false;
    const interestRate = tenantDetails?.settings?.loanRules?.interestRate;
    const logoUrl = tenantDetails?.branding?.logoUrl;
    const logoChar = tenant.name ? tenant.name.charAt(0).toUpperCase() : 'C';

    const tenantCapabilities = [
      {
        icon: 'wallet-outline' as const,
        title: 'Savings & Contributions',
        description: 'Track monthly thrift savings, share capital, and instant verifiable receipts.',
        badge: 'Verified',
      },
      {
        icon: 'handshake-outline' as const,
        title: 'Loans & Surety',
        description: 'Apply for member loans, approve guarantors, and follow repayment schedules.',
        badge: interestRate != null ? `${interestRate}% Rate` : 'Digital',
      },
      {
        icon: 'book-open-variant' as const,
        title: 'Real-Time Ledger',
        description: 'Access your complete transaction history and account statements anytime.',
        badge: 'Audit Ready',
      },
    ];

    return (
      <SafeAreaView className="flex-1 bg-background">
        <LinearGradient
          colors={[withAlpha(primaryColor, '24'), 'transparent']}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 280 }}
          pointerEvents="none"
        />

        <ScrollView contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
          <View className="flex-1 px-6 pt-8 pb-8">
            <Animated.View entering={entering(0)} className="items-center mb-8 mt-4">
              <View className="w-20 h-20 bg-primary rounded-2xl items-center justify-center mb-5 overflow-hidden shadow-lg shadow-primary/25">
                {logoUrl ? (
                  <Image source={{ uri: logoUrl }} className="w-full h-full" resizeMode="cover" />
                ) : (
                  <Text className="text-white font-black italic text-3xl">{logoChar}</Text>
                )}
              </View>

              <View className="flex-row flex-wrap items-center justify-center gap-2 mb-4">
                <View className="flex-row items-center bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">
                  <MaterialCommunityIcons name="shield-check-outline" size={14} color={primaryColor} />
                  <Text className="text-primary text-xs font-semibold ml-1.5">Official Portal</Text>
                </View>

                <View className="flex-row items-center bg-surface border border-border/80 px-3 py-1 rounded-full">
                  <View
                    className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                      isRegistrationOpen ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  <Text className="text-foreground/70 text-xs font-medium">
                    {isRegistrationOpen ? 'Open for Registration' : 'Existing Members Only'}
                  </Text>
                </View>
              </View>

              <Text className="text-3xl font-bold text-foreground tracking-tight text-center mb-3 leading-tight">
                {tenant.name}
              </Text>
              <Text className="text-foreground/60 text-base text-center leading-relaxed max-w-[92%]">
                Review your savings ledger, manage loan applications, and track contributions securely.
              </Text>
            </Animated.View>

            <Animated.View entering={entering(60)} className="gap-3 mb-8">
              {isAuthenticated ? (
                <ScalePressable
                  onPress={() => router.push(user?.role === 'admin' ? '/(admin)' : '/(member)')}
                  className="bg-primary py-4 rounded-2xl items-center flex-row justify-center shadow-lg shadow-primary/25"
                >
                  <Text className="text-white font-bold text-base mr-2">Go to Dashboard</Text>
                  <MaterialCommunityIcons name="arrow-right" size={18} color="white" />
                </ScalePressable>
              ) : (
                <>
                  <ScalePressable
                    onPress={() => router.push('/(auth)/login')}
                    className="bg-primary py-4 rounded-2xl items-center flex-row justify-center shadow-lg shadow-primary/25"
                  >
                    <Text className="text-white font-bold text-base mr-2">Sign In to Portal</Text>
                    <MaterialCommunityIcons name="arrow-right" size={18} color="white" />
                  </ScalePressable>
                  {isRegistrationOpen && (
                    <ScalePressable
                      onPress={() => router.push('/(auth)/register')}
                      className="bg-surface border border-border/80 py-4 rounded-2xl items-center"
                    >
                      <Text className="text-foreground font-semibold text-base">Become a Member</Text>
                    </ScalePressable>
                  )}
                </>
              )}
            </Animated.View>

            <Animated.View entering={entering(110)} className="gap-3 mb-8">
              {tenantCapabilities.map((item) => (
                <View
                  key={item.title}
                  className="bg-surface border border-border/80 p-4 rounded-2xl flex-row items-start"
                >
                  <View className="w-10 h-10 bg-primary/10 rounded-xl items-center justify-center mr-3.5 mt-0.5">
                    <MaterialCommunityIcons name={item.icon} size={20} color={primaryColor} />
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center justify-between gap-2 mb-1">
                      <Text className="text-foreground font-semibold text-sm flex-1">{item.title}</Text>
                      <View className="bg-foreground/5 border border-border/60 px-2 py-0.5 rounded-full">
                        <Text className="text-foreground/60 text-[11px] font-medium">{item.badge}</Text>
                      </View>
                    </View>
                    <Text className="text-foreground/55 text-xs leading-relaxed">
                      {item.description}
                    </Text>
                  </View>
                </View>
              ))}
            </Animated.View>

            <View className="mt-auto pt-5 border-t border-border/60 flex-row items-center justify-between gap-3">
              <View className="flex-row items-center bg-surface border border-border/80 px-3 py-1.5 rounded-full flex-shrink">
                <MaterialCommunityIcons name="web" size={14} color={primaryColor} />
                <Text className="text-foreground/70 text-xs font-medium ml-1.5" numberOfLines={1}>
                  {tenant.subdomain}.cooperatives.io
                </Text>
              </View>

              <ScalePressable
                onPress={handleVisitMainSite}
                className="px-3 py-1.5 rounded-full flex-row items-center"
              >
                <Text className="text-foreground/60 font-semibold text-xs mr-1">
                  Switch Cooperative
                </Text>
                <MaterialCommunityIcons name="swap-horizontal" size={14} color={primaryColor} />
              </ScalePressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // 2. Main Cooperative Landing View
  const coreFeatures = [
    {
      icon: 'card-account-details-outline' as const,
      iconColor: '#60a5fa',
      iconBg: 'bg-blue-500/15',
      title: 'Digital Identity',
      description: 'Onboard members rapidly with structured profiles and KYC records.',
    },
    {
      icon: 'book-open-outline' as const,
      iconColor: '#34d399',
      iconBg: 'bg-emerald-500/15',
      title: 'Automated Ledger',
      description: 'Replace manual bookkeeping with verifiable receipts and live balances.',
    },
    {
      icon: 'handshake-outline' as const,
      iconColor: '#fbbf24',
      iconBg: 'bg-amber-500/15',
      title: 'Paperless Lending',
      description: 'Run loan approvals and guarantor sign-offs in one clear pipeline.',
    },
  ];

  const metricPills = [
    { label: 'Zero Paperwork', value: '100%' },
    { label: 'Instant Ledger', value: 'Real-Time' },
    { label: 'Surety Loans', value: 'Automated' },
  ];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <LinearGradient
        colors={[withAlpha(primaryColor, '22'), 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 280 }}
        pointerEvents="none"
      />

      <ScrollView contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        <View className="flex-1 px-6 pt-8 pb-8">
          {/* Hero Section */}
          <Animated.View entering={entering(0)} className="mb-8 mt-4">
            <View className="bg-surface border border-border/80 self-start px-3 py-1.5 rounded-full mb-5 flex-row items-center">
              <View className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
              <Text className="text-foreground/75 text-xs font-semibold">
                Paperless Cooperative OS
              </Text>
            </View>

            <Text className="text-4xl font-bold text-foreground tracking-tight leading-[1.1] mb-3">
              Collective banking,{' '}
              <Text className="text-primary">engineered</Text> for modern societies.
            </Text>

            <Text className="text-foreground/60 text-base leading-relaxed mb-7">
              Streamline savings, automate loan &amp; surety workflows, and maintain an audit-ready ledger from one cooperative portal.
            </Text>

            <View className="gap-3">
              <ScalePressable
                onPress={() => router.push('/tenant-select')}
                className="bg-primary py-4 rounded-2xl items-center flex-row justify-center shadow-lg shadow-primary/25"
              >
                <Text className="text-white font-bold text-base mr-2">Find Your Society</Text>
                <MaterialCommunityIcons name="arrow-right" size={18} color="white" />
              </ScalePressable>

              <ScalePressable
                onPress={() => router.push('/(auth)/register')}
                className="bg-surface border border-border/80 py-4 rounded-2xl items-center"
              >
                <Text className="text-foreground font-semibold text-base">Register Cooperative</Text>
              </ScalePressable>
            </View>
          </Animated.View>

          {/* Compact Platform Metrics Strip */}
          <Animated.View
            entering={entering(60)}
            className="bg-surface border border-border/80 rounded-2xl p-4 flex-row justify-between mb-8"
          >
            {metricPills.map((metric, idx) => (
              <View
                key={metric.label}
                className={`flex-1 items-center ${
                  idx !== metricPills.length - 1 ? 'border-r border-border/60' : ''
                }`}
              >
                <Text className="text-foreground font-bold text-sm" style={{ fontVariant: ['tabular-nums'] }}>
                  {metric.value}
                </Text>
                <Text className="text-foreground/50 text-[11px] font-medium mt-0.5">
                  {metric.label}
                </Text>
              </View>
            ))}
          </Animated.View>

          {/* Paperless Core Features */}
          <Animated.View entering={entering(110)} className="flex-1">
            <Text className="text-foreground font-bold text-lg mb-4 tracking-tight">
              Paperless Core
            </Text>

            <View className="gap-3">
              {coreFeatures.map((item) => (
                <View
                  key={item.title}
                  className="bg-surface border border-border/80 p-4 rounded-2xl flex-row items-center"
                >
                  <View className={`w-11 h-11 ${item.iconBg} rounded-xl items-center justify-center mr-3.5`}>
                    <MaterialCommunityIcons name={item.icon} size={22} color={item.iconColor} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-foreground font-semibold text-sm mb-0.5">{item.title}</Text>
                    <Text className="text-foreground/55 text-xs leading-relaxed">
                      {item.description}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
