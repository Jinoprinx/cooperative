import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
  Linking,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ExpoLinking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { storage } from '../../lib/storage';
import { Config } from '../../constants/config';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useUser } from '../../hooks/useUser';
import { useAuth } from '../../context/AuthContext';
import { useAdminData } from '../../hooks/useAdminData';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { formatCurrency } from '../../lib/utils';
import { Card } from '../../components/ui/Card';
import { ScalePressable } from '../../components/ui/ScalePressable';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import api from '../../lib/api';

export default function AdminDashboard() {
  const { user } = useUser();
  const { logout, isMainAdmin } = useAuth();
  const { stats, isLoading, refetch } = useAdminData();
  const { primaryColor, colorScheme } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const reduceMotion = useReducedMotion();

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.5)' : 'rgba(15, 23, 42, 0.5)';
  const placeholderColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.25)' : 'rgba(15, 23, 42, 0.25)';

  React.useEffect(() => {
    if (params.payment === 'success') {
      Alert.alert('Payment Successful', 'Your cooperative subscription has been updated.');
      refetch();
      router.setParams({ payment: undefined });
    } else if (params.payment === 'failed' || params.payment === 'error') {
      Alert.alert(
        'Payment Failed',
        'There was an issue processing your payment. Please try again.'
      );
      refetch();
      router.setParams({ payment: undefined });
    }
  }, [params.payment]);

  const [isUnlocked, setIsUnlocked] = React.useState(false);
  const [showPinModal, setShowPinModal] = React.useState(false);
  const [pin, setPin] = React.useState('');
  const [pinError, setPinError] = React.useState('');
  const [verifyingPin, setVerifyingPin] = React.useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = React.useState(false);
  const currentYear = new Date().getFullYear();

  const handleDownloadAgmPdf = async () => {
    try {
      const token = await storage.getToken();
      if (!token) {
        Alert.alert('Session Expired', 'Please sign in again to download the AGM Booklet.');
        return;
      }
      const url = `${Config.API_BASE_URL}/accounting/agm/${currentYear}/export?format=pdf&token=${encodeURIComponent(token)}`;
      await WebBrowser.openBrowserAsync(url);
    } catch (err: any) {
      Alert.alert('Download Error', err?.message || 'Unable to open AGM Booklet PDF.');
    }
  };

  const handlePayBills = async () => {
    try {
      setIsProcessingPayment(true);
      const appLink = ExpoLinking.createURL('(admin)', {
        queryParams: { payment: 'success' },
      });
      const redirectUrl = `${api.defaults.baseURL}/billing/redirect?target=${encodeURIComponent(
        appLink
      )}`;

      const res = await api.post('/billing/initialize', { redirectUrl });
      if (res.data.checkoutUrl) {
        Linking.openURL(res.data.checkoutUrl);
      } else {
        Alert.alert('Error', 'Could not initialize payment. Please try again.');
      }
    } catch (error: any) {
      console.error('Payment initialization failed:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to start payment process.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of the admin console?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        onPress: async () => {
          await logout();
        },
        style: 'destructive',
      },
    ]);
  };

  const onRefresh = React.useCallback(() => {
    refetch();
  }, [refetch]);

  const handleVerifyPin = async () => {
    if (pin.length !== 4) return;
    setVerifyingPin(true);
    setPinError('');
    try {
      const res = await api.post('/admin/verify-pin', { pin });
      if (res.data.unlocked) {
        setIsUnlocked(true);
        setShowPinModal(false);
        setPin('');
      } else {
        setPinError('Invalid PIN');
      }
    } catch (err: any) {
      setPinError(err.response?.data?.message || 'Failed to verify PIN');
    } finally {
      setVerifyingPin(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['left', 'right']}>
      <LinearGradient
        colors={[`${primaryColor}16`, 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
        pointerEvents="none"
      />

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={primaryColor} />
        }
      >
        {/* Welcome Header */}
        <Animated.View
          entering={reduceMotion ? undefined : FadeInDown.duration(260)}
          className="mb-6 flex-row justify-between items-center"
        >
          <View className="flex-row items-center flex-1 mr-3">
            <ScalePressable
              onPress={() => router.push('/(admin)/profile')}
              className="w-12 h-12 bg-surface border border-border rounded-full items-center justify-center overflow-hidden mr-3.5"
            >
              {user?.profileImage ? (
                <Image source={{ uri: user.profileImage }} className="w-full h-full" />
              ) : (
                <MaterialCommunityIcons name="account" size={26} color={mutedIconColor} />
              )}
            </ScalePressable>
            <View className="flex-1">
              <View className="flex-row items-center gap-2 mb-0.5">
                <View className="bg-primary/15 px-2 py-0.5 rounded-full border border-primary/25">
                  <Text className="text-primary text-[10px] font-semibold">
                    {isMainAdmin ? 'Main Admin' : 'Admin'}
                  </Text>
                </View>
                <Text className="text-foreground/50 text-xs">Admin Panel</Text>
              </View>
              <Text className="text-2xl font-bold text-foreground tracking-tight" numberOfLines={1}>
                Welcome, {user?.firstName}
              </Text>
            </View>
          </View>

          <ScalePressable
            onPress={() => router.push('/(member)')}
            className="w-11 h-11 bg-primary/10 border border-primary/20 rounded-xl items-center justify-center"
          >
            <MaterialCommunityIcons name="account-convert" size={22} color={primaryColor} />
          </ScalePressable>
        </Animated.View>

        {/* Society Total Balance */}
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(40).duration(260)}>
          <Card className="mb-5 bg-primary/10 border-primary/20 p-5 overflow-hidden">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-foreground/60 text-xs font-semibold">
                Total Society Assets
              </Text>
              {isMainAdmin && isUnlocked && (
                <ScalePressable onPress={() => setIsUnlocked(false)}>
                  <MaterialCommunityIcons
                    name="lock-open-outline"
                    size={16}
                    color={mutedIconColor}
                  />
                </ScalePressable>
              )}
            </View>

            {!isMainAdmin ? (
              <View className="items-center justify-center py-4">
                <MaterialCommunityIcons name="lock-outline" size={28} color={mutedIconColor} />
                <Text className="text-foreground/50 text-xs font-medium mt-2">
                  Restricted to Main Admin
                </Text>
              </View>
            ) : !isUnlocked ? (
              <ScalePressable
                onPress={() => setShowPinModal(true)}
                className="items-center justify-center py-4"
              >
                <View className="w-12 h-12 bg-primary/15 rounded-2xl items-center justify-center mb-2 border border-primary/25">
                  <MaterialCommunityIcons name="lock-outline" size={24} color={primaryColor} />
                </View>
                <Text className="text-primary text-xs font-semibold">Unlock Balance Totals</Text>
                <Text className="text-foreground/50 text-[11px] mt-0.5">PIN required</Text>
              </ScalePressable>
            ) : (
              <>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  className="text-3xl font-bold text-foreground tracking-tight mb-4"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatCurrency(stats?.totalBalance || 0)}
                </Text>

                <View className="flex-row border-t border-border pt-3.5">
                  <View className="flex-1">
                    <Text className="text-foreground/50 text-xs mb-0.5">Total Inbound</Text>
                    <Text
                      className="text-emerald-500 font-bold text-base"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(stats?.totalInbound || 0)}
                    </Text>
                  </View>
                  <View className="w-[1px] bg-border mx-4" />
                  <View className="flex-1">
                    <Text className="text-foreground/50 text-xs mb-0.5">Total Outbound</Text>
                    <Text
                      className="text-rose-500 font-bold text-base"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(stats?.totalOutbound || 0)}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </Card>
        </Animated.View>

        {/* Accounting & One-Click AGM */}
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(65).duration(260)}>
          <Card className="mb-5 p-5 border-emerald-500/20 bg-emerald-500/5">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-1 mr-3">
                <Text className="text-foreground font-bold text-sm">
                  Books of Account &amp; One-Click AGM
                </Text>
                <Text className="text-foreground/60 text-xs mt-0.5">
                  Download FY {currentYear} Trial Balance, Balance Sheet &amp; Dividend Schedule PDF.
                </Text>
              </View>
              <MaterialCommunityIcons name="book-open-variant" size={24} color="#10b981" />
            </View>
            <ScalePressable
              onPress={handleDownloadAgmPdf}
              className="bg-emerald-600 rounded-xl py-3 px-4 flex-row items-center justify-center"
            >
              <MaterialCommunityIcons name="file-pdf-box" size={18} color="#ffffff" />
              <Text className="text-white font-bold text-xs ml-2">
                Download FY {currentYear} AGM Booklet (PDF)
              </Text>
            </ScalePressable>
          </Card>
        </Animated.View>

        {/* Subscription Tier Info (Main Admin Only) */}
        {isMainAdmin && stats?.billing && (
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(80).duration(260)}>
            <Card className="mb-5 border-emerald-500/20 bg-emerald-500/5 p-5">
              <View className="flex-row justify-between items-center mb-4">
                <View>
                  <Text className="text-emerald-500/80 text-xs font-medium mb-0.5">
                    Billing Plan
                  </Text>
                  <Text className="text-foreground font-bold text-lg capitalize">
                    {stats.billing.tier} Plan
                  </Text>
                </View>
                <View className="bg-emerald-500/15 px-3 py-1 rounded-full border border-emerald-500/25">
                  <Text className="text-emerald-500 text-xs font-semibold capitalize">
                    {stats.billing.subscriptionStatus.replace('_', ' ')}
                  </Text>
                </View>
              </View>

              <View className="flex-row justify-between items-center border-t border-border pt-3.5">
                <View>
                  <Text className="text-foreground/50 text-xs">Year-End Rebate</Text>
                  <Text
                    className="text-emerald-500 font-bold text-sm mt-0.5"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatCurrency(stats.billing.rebateReserve)}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-foreground/50 text-xs">Platform Dues</Text>
                  <Text
                    className="text-foreground font-bold text-sm mt-0.5"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatCurrency(stats.billing.platformDues ?? stats.billing.platformBalance)}
                  </Text>
                </View>
              </View>

              {stats.billing.tier !== 'free' && (
                <ScalePressable
                  onPress={handlePayBills}
                  disabled={isProcessingPayment}
                  className="mt-4 bg-emerald-600 py-3.5 rounded-xl flex-row items-center justify-center"
                >
                  {isProcessingPayment ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="credit-card-outline" size={18} color="white" />
                      <Text className="text-white font-semibold text-sm ml-2">
                        Pay Platform Dues
                      </Text>
                    </>
                  )}
                </ScalePressable>
              )}
            </Card>
          </Animated.View>
        )}

        {/* Pending Payments Alert Banner */}
        {(stats?.pendingPayments ?? 0) > 0 && (
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(110).duration(260)}>
            <ScalePressable
              onPress={() =>
                router.push({ pathname: '/(admin)/payments', params: { initialTab: 'pending' } })
              }
              className="bg-rose-500/10 border border-rose-500/25 p-4 rounded-2xl flex-row items-center mb-5"
            >
              <View className="w-9 h-9 bg-rose-500 rounded-xl items-center justify-center mr-3">
                <MaterialCommunityIcons name="cash-sync" size={18} color="white" />
              </View>
              <View className="flex-1">
                <Text
                  className="text-rose-500 font-semibold text-sm"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {stats?.pendingPayments} Pending Payment
                  {(stats?.pendingPayments ?? 0) === 1 ? '' : 's'} Awaiting Review
                </Text>
                <Text className="text-rose-500/70 text-xs mt-0.5">
                  Tap to approve or reject receipts
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color="#f43f5e" />
            </ScalePressable>
          </Animated.View>
        )}

        {/* Actionable Metrics */}
        <Text className="text-foreground font-semibold text-base mb-3">Pending Actions</Text>
        <View className="flex-row gap-3 mb-6">
          <ScalePressable
            onPress={() =>
              router.push({ pathname: '/(admin)/loans', params: { initialTab: 'pending' } })
            }
            className="flex-1 bg-surface border border-border p-4 rounded-2xl"
          >
            <View className="w-10 h-10 bg-amber-500/10 rounded-xl items-center justify-center mb-2.5">
              <MaterialCommunityIcons name="hand-pointing-up" size={20} color="#f59e0b" />
            </View>
            <Text
              className="text-2xl font-bold text-foreground"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {stats?.pendingLoans || 0}
            </Text>
            <Text className="text-foreground/55 text-xs font-medium mt-0.5">Loans</Text>
          </ScalePressable>

          <ScalePressable
            onPress={() =>
              router.push({ pathname: '/(admin)/members', params: { initialTab: 'pending' } })
            }
            className="flex-1 bg-surface border border-border p-4 rounded-2xl"
          >
            <View className="w-10 h-10 bg-blue-500/10 rounded-xl items-center justify-center mb-2.5">
              <MaterialCommunityIcons name="account-plus-outline" size={20} color={primaryColor} />
            </View>
            <Text
              className="text-2xl font-bold text-foreground"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {stats?.pendingRegistrations || 0}
            </Text>
            <Text className="text-foreground/55 text-xs font-medium mt-0.5">Members</Text>
          </ScalePressable>

          <ScalePressable
            onPress={() =>
              router.push({ pathname: '/(admin)/payments', params: { initialTab: 'pending' } })
            }
            className={`flex-1 p-4 rounded-2xl border ${
              (stats?.pendingPayments ?? 0) > 0
                ? 'bg-rose-500/10 border-rose-500/25'
                : 'bg-surface border-border'
            }`}
          >
            <View className="w-10 h-10 bg-rose-500/10 rounded-xl items-center justify-center mb-2.5">
              <MaterialCommunityIcons name="cash-sync" size={20} color="#f43f5e" />
            </View>
            <Text
              className={`text-2xl font-bold ${
                (stats?.pendingPayments ?? 0) > 0 ? 'text-rose-500' : 'text-foreground'
              }`}
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {stats?.pendingPayments || 0}
            </Text>
            <Text className="text-foreground/55 text-xs font-medium mt-0.5">Payments</Text>
          </ScalePressable>
        </View>

        {/* General Statistics */}
        <Text className="text-foreground font-semibold text-base mb-3">Society Overview</Text>
        <View className="gap-3 mb-6">
          <ScalePressable
            onPress={() =>
              router.push({ pathname: '/(admin)/members', params: { initialTab: 'active' } })
            }
            className="bg-surface border border-border p-4 rounded-2xl flex-row items-center justify-between"
          >
            <View className="flex-row items-center">
              <View className="w-9 h-9 bg-foreground/5 rounded-xl items-center justify-center mr-3">
                <MaterialCommunityIcons
                  name="account-group-outline"
                  size={18}
                  color={mutedIconColor}
                />
              </View>
              <Text className="text-foreground font-semibold text-sm">Total Members</Text>
            </View>
            <Text
              className="text-foreground font-bold text-base"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {stats?.totalMembers || 0}
            </Text>
          </ScalePressable>

          <ScalePressable
            onPress={() =>
              router.push({ pathname: '/(admin)/loans', params: { initialTab: 'active' } })
            }
            className="bg-surface border border-border p-4 rounded-2xl flex-row items-center justify-between"
          >
            <View className="flex-row items-center">
              <View className="w-9 h-9 bg-foreground/5 rounded-xl items-center justify-center mr-3">
                <MaterialCommunityIcons name="hand-coin-outline" size={18} color={mutedIconColor} />
              </View>
              <Text className="text-foreground font-semibold text-sm">Active Loans</Text>
            </View>
            <Text
              className="text-foreground font-bold text-base"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {stats?.activeLoans || 0}
            </Text>
          </ScalePressable>
        </View>

        {!isMainAdmin && (
          <View className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl flex-row items-center mb-6">
            <MaterialCommunityIcons name="alert-circle-outline" size={18} color="#f43f5e" />
            <Text className="text-rose-500 text-xs font-medium ml-3 flex-1">
              Restricted Access: Some administrative functions are only available to the Main
              Admin.
            </Text>
          </View>
        )}

        <ScalePressable
          onPress={handleLogout}
          className="bg-red-500/10 border border-red-500/20 py-3.5 rounded-2xl items-center mb-5"
        >
          <Text className="text-red-500 font-semibold text-sm">Sign Out Admin</Text>
        </ScalePressable>

        <Text className="text-foreground/40 text-center text-xs">Admin Console v1.0.0</Text>
      </ScrollView>

      {/* PIN Modal */}
      <Modal
        visible={showPinModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPinModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end bg-black/75"
        >
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border">
            <ScalePressable
              onPress={() => setShowPinModal(false)}
              hitSlop={{ top: 16, bottom: 16, left: 32, right: 32 }}
              className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-6"
            >
              <View />
            </ScalePressable>

            <View className="items-center mb-6">
              <View className="w-14 h-14 bg-primary/10 rounded-2xl items-center justify-center mb-4 border border-primary/20">
                <MaterialCommunityIcons name="lock-outline" size={26} color={primaryColor} />
              </View>
              <Text className="text-foreground font-bold text-xl mb-1">Unlock Balance Totals</Text>
              <Text className="text-foreground/55 text-xs text-center">
                Enter your 4-digit security PIN to view society totals.
              </Text>
            </View>

            <View className="items-center mb-6">
              <TextInput
                placeholder="••••"
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
                value={pin}
                onChangeText={text => setPin(text.replace(/\D/g, ''))}
                className="text-center text-3xl font-bold text-foreground border-b-2 border-border py-3 w-48"
                style={{
                  letterSpacing: 16,
                  paddingLeft: 16,
                  textAlign: 'center',
                  fontVariant: ['tabular-nums'],
                }}
                placeholderTextColor={placeholderColor}
                autoFocus
              />
            </View>

            {pinError ? (
              <View className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl mb-5">
                <Text className="text-rose-500 text-center text-xs font-medium">{pinError}</Text>
              </View>
            ) : null}

            <View className="flex-row gap-3">
              <ScalePressable
                onPress={() => setShowPinModal(false)}
                className="flex-1 py-3.5 rounded-xl items-center border border-border bg-foreground/5"
              >
                <Text className="text-foreground font-semibold text-sm">Cancel</Text>
              </ScalePressable>
              <ScalePressable
                onPress={handleVerifyPin}
                disabled={pin.length !== 4 || verifyingPin}
                className="flex-1 bg-primary py-3.5 rounded-xl items-center disabled:opacity-50"
              >
                {verifyingPin ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-semibold text-sm">Unlock</Text>
                )}
              </ScalePressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
