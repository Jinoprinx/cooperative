import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, Modal, Image, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useUser } from '../../hooks/useUser';
import { useDashboardData } from '../../hooks/useDashboardData';
import { formatCurrency, formatDate, getTransactionColor, getTransactionPrefix, getLoanProgress } from '../../lib/utils';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ScalePressable } from '../../components/ui/ScalePressable';
import api from '../../lib/api';
import { useTheme } from '../../context/ThemeContext';
import { usePrivacy } from '../../hooks/usePrivacy';
import { storage } from '../../lib/storage';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.14)';
}

export default function Dashboard() {
  usePrivacy();
  const { user, refetch: refetchUser } = useUser();
  const { transactions, activeLoan, isLoading, refetch: refetchDashboard } = useDashboardData();
  const { primaryColor, colorScheme } = useTheme();
  const reducedMotion = useReducedMotion();

  const [isPayModalVisible, setIsPayModalVisible] = useState(false);
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [payType, setPayType] = useState<'deposit' | 'loan_repayment'>('deposit');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [receipt, setReceipt] = useState<ImagePicker.ImagePickerAsset | null>(null);

  // Announcement states
  const [announcement, setAnnouncement] = useState<any>(null);
  const [isAnnouncementVisible, setIsAnnouncementVisible] = useState(false);

  const router = useRouter();
  const queryClient = useQueryClient();

  const entering = (delay = 0) =>
    reducedMotion
      ? FadeIn.duration(180).delay(delay)
      : FadeInDown.duration(300).delay(delay).easing(EASE_OUT);

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.45)' : 'rgba(15, 23, 42, 0.45)';

  useEffect(() => {
    const checkAnnouncements = async () => {
      try {
        const res = await api.get('/announcements');
        if (res.data && res.data.length > 0) {
          const latest = res.data[0];
          const dismissed = await storage.getItem(`dismissed_announcement_${latest._id}`);
          if (dismissed !== 'true') {
            setAnnouncement(latest);
            setIsAnnouncementVisible(true);
          }
        }
      } catch (err) {
        console.error('Failed to load announcements for mobile:', err);
      }
    };
    checkAnnouncements();
  }, []);

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return api.post('/transactions/upload-receipt', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transaction-history'] });
      setIsPayModalVisible(false);
      resetForm();
      Alert.alert('Success', 'Receipt uploaded! Admin will verify and credit your account shortly.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to upload receipt');
    },
  });

  const resetForm = () => {
    setAmount('');
    setDescription('');
    setReceipt(null);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setReceipt(result.assets[0]);
    }
  };

  const handlePayment = () => {
    if (!amount || !receipt) {
      Alert.alert('Required', 'Please enter amount and upload a receipt.');
      return;
    }

    const formData = new FormData();
    formData.append('amount', amount);
    formData.append('purpose', payType);
    formData.append('description', description);

    const mimeType =
      receipt.mimeType ||
      (() => {
        const uriParts = receipt.uri.split('.');
        const ext = uriParts[uriParts.length - 1].toLowerCase();
        return `image/${ext === 'jpg' ? 'jpeg' : ext}`;
      })();
    const ext = mimeType.split('/')[1] || 'jpeg';
    const filename = receipt.fileName || `receipt.${ext}`;

    formData.append('receipt', {
      uri: receipt.uri,
      name: filename,
      type: mimeType,
    } as any);

    uploadMutation.mutate(formData);
  };

  const onRefresh = React.useCallback(async () => {
    await Promise.all([refetchUser(), refetchDashboard()]);
  }, [refetchUser, refetchDashboard]);

  const quickActions = [
    {
      icon: 'plus-circle-outline' as const,
      label: 'Deposit',
      color: primaryColor,
      onPress: () => {
        setPayType('deposit');
        setIsPayModalVisible(true);
      },
    },
    {
      icon: 'hand-coin-outline' as const,
      label: 'Repay Loan',
      color: '#10b981',
      onPress: () => {
        setPayType('loan_repayment');
        setIsPayModalVisible(true);
      },
    },
    {
      icon: 'history' as const,
      label: 'Activity',
      color: '#60a5fa',
      onPress: () => router.push('/(member)/transactions'),
    },
    {
      icon: 'qrcode-scan' as const,
      label: 'Scan Pay',
      color: '#f59e0b',
      onPress: () => router.push('/(member)/coming-soon'),
    },
  ];

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['left', 'right']}>
      <LinearGradient
        colors={[withAlpha(primaryColor, '1E'), 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
        pointerEvents="none"
      />

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={primaryColor} />
        }
      >
        {/* Welcome Header */}
        <Animated.View entering={entering(0)} className="flex-row justify-between items-center mb-6">
          <View className="flex-1 mr-3">
            <Text className="text-foreground/55 text-xs font-medium mb-0.5">Welcome back</Text>
            <Text className="text-foreground font-bold text-2xl tracking-tight" numberOfLines={1}>
              {user?.firstName || 'Member'}
            </Text>
          </View>
          <View className="flex-row items-center gap-2.5">
            {user?.role === 'admin' && (
              <ScalePressable
                onPress={() => router.push('/(admin)')}
                className="w-11 h-11 bg-primary/10 border border-primary/20 rounded-xl items-center justify-center"
              >
                <MaterialCommunityIcons name="shield-account-outline" size={22} color={primaryColor} />
              </ScalePressable>
            )}
            <ScalePressable
              onPress={() => router.push('/(member)/profile')}
              className="w-11 h-11 bg-surface border border-border/80 rounded-xl items-center justify-center overflow-hidden"
            >
              {user?.profileImage ? (
                <Image source={{ uri: user.profileImage }} className="w-full h-full" />
              ) : (
                <MaterialCommunityIcons name="account-outline" size={24} color={mutedIconColor} />
              )}
            </ScalePressable>
          </View>
        </Animated.View>

        {/* Account Balance Card */}
        <Animated.View entering={entering(50)} className="bg-surface border border-border/80 rounded-2xl p-5 mb-6 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              <Text className="text-foreground/60 text-xs font-semibold">Total Assets</Text>
              <ScalePressable
                onPress={() => setBalanceVisible((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                className="ml-2 p-1"
              >
                <MaterialCommunityIcons
                  name={balanceVisible ? 'eye-off-outline' : 'eye-outline'}
                  size={16}
                  color={mutedIconColor}
                />
              </ScalePressable>
            </View>
            <View className="bg-emerald-500/10 px-2.5 py-1 rounded-full flex-row items-center">
              <MaterialCommunityIcons name="shield-check-outline" size={12} color="#10b981" />
              <Text className="text-emerald-500 text-[11px] font-semibold ml-1">Verified</Text>
            </View>
          </View>

          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="text-4xl font-bold text-foreground tracking-tight"
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {balanceVisible ? formatCurrency(user?.accountBalance || 0) : '••••••'}
          </Text>

          {user?.accountNumber ? (
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-foreground/50 text-xs font-medium mt-2.5"
            >
              Account No. {user.accountNumber}
            </Text>
          ) : null}
        </Animated.View>

        {/* Quick Actions */}
        <Animated.View entering={entering(90)} className="flex-row justify-between gap-2.5 mb-6">
          {quickActions.map((action) => (
            <ScalePressable
              key={action.label}
              onPress={action.onPress}
              className="flex-1 items-center bg-surface border border-border/80 rounded-2xl py-3.5 px-1.5"
            >
              <View className="w-10 h-10 bg-foreground/5 rounded-xl items-center justify-center mb-2">
                <MaterialCommunityIcons name={action.icon} size={22} color={action.color} />
              </View>
              <Text className="text-foreground/75 text-[11px] font-semibold" numberOfLines={1}>
                {action.label}
              </Text>
            </ScalePressable>
          ))}
        </Animated.View>

        {/* Active Loan Card */}
        {activeLoan && (
          <Animated.View entering={entering(110)}>
            <Card className="mb-6">
              <View className="flex-row justify-between items-start mb-4">
                <View>
                  <Text className="text-foreground/60 text-xs font-medium mb-1">
                    Outstanding Loan
                  </Text>
                  <Text
                    className="text-2xl font-bold text-foreground tracking-tight"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatCurrency(activeLoan.remainingAmount)}
                  </Text>
                </View>
                <View className="w-10 h-10 bg-primary/10 rounded-xl items-center justify-center">
                  <MaterialCommunityIcons name="bank-outline" size={20} color={primaryColor} />
                </View>
              </View>

              <View className="h-2 w-full bg-foreground/10 rounded-full overflow-hidden mb-3">
                <View
                  className="h-full bg-primary rounded-full"
                  style={{
                    width: `${getLoanProgress(activeLoan.amountPaid, activeLoan.totalRepayment)}%`,
                  }}
                />
              </View>

              <View className="flex-row justify-between">
                <Text
                  className="text-foreground/55 text-xs font-medium"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatCurrency(activeLoan.amountPaid)} paid
                </Text>
                <Text className="text-foreground/55 text-xs font-medium">
                  Due {formatDate(activeLoan.nextPaymentDate)}
                </Text>
              </View>
            </Card>
          </Animated.View>
        )}

        {/* Recent Activity */}
        <View className="mb-3.5 flex-row justify-between items-center">
          <Text className="text-lg font-bold text-foreground tracking-tight">Recent Activity</Text>
          <ScalePressable onPress={() => router.push('/(member)/transactions')} className="py-1 px-2">
            <Text className="text-primary font-semibold text-xs">View All</Text>
          </ScalePressable>
        </View>

        <View className="gap-2.5">
          {transactions.map((tx: any) => (
            <ScalePressable
              key={tx._id}
              onPress={() => router.push('/(member)/transactions')}
              className="bg-surface border border-border/80 rounded-2xl p-4 flex-row items-center justify-between"
            >
              <View className="flex-row items-center flex-1 mr-3">
                <View className="w-10 h-10 bg-foreground/5 rounded-xl items-center justify-center mr-3.5 shrink-0">
                  <MaterialCommunityIcons
                    name={tx.type === 'deposit' ? 'arrow-bottom-left' : 'arrow-top-right'}
                    size={18}
                    color={getTransactionColor(tx.type)}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-foreground font-semibold text-sm" numberOfLines={1}>
                    {tx.description}
                  </Text>
                  <Text className="text-foreground/50 text-xs mt-0.5">{formatDate(tx.date)}</Text>
                </View>
              </View>
              <View className="items-end shrink-0">
                <Text
                  className="font-semibold text-sm"
                  style={{ color: getTransactionColor(tx.type), fontVariant: ['tabular-nums'] }}
                >
                  {getTransactionPrefix(tx.type)} {formatCurrency(tx.amount)}
                </Text>
                <Text
                  className="text-[11px] font-medium capitalize mt-0.5"
                  style={{
                    color:
                      tx.status === 'completed'
                        ? '#10b981'
                        : tx.status === 'rejected'
                        ? '#ef4444'
                        : '#f59e0b',
                  }}
                >
                  {tx.status}
                </Text>
              </View>
            </ScalePressable>
          ))}

          {transactions.length === 0 && (
            <View className="bg-surface border border-border/80 rounded-2xl py-10 px-6 items-center">
              <MaterialCommunityIcons name="note-text-outline" size={36} color={mutedIconColor} />
              <Text className="text-foreground/60 mt-3 text-sm font-medium">
                No recent transactions
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Payment Modal */}
      <Modal
        visible={isPayModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsPayModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end bg-black/60"
        >
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border/80">
            <ScalePressable
              onPress={() => setIsPayModalVisible(false)}
              hitSlop={{ top: 16, bottom: 16, left: 32, right: 32 }}
              className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-6"
            >
              <View />
            </ScalePressable>

            <Text className="text-foreground font-bold text-xl mb-1 capitalize tracking-tight">
              {payType.replace('_', ' ')}
            </Text>
            <Text className="text-foreground/60 mb-6 text-sm">
              Upload your proof of payment to credit your account.
            </Text>

            <Input
              label="Amount Paid (₦)"
              placeholder="0.00"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />

            <Input
              label="Description (Optional)"
              placeholder="e.g. Monthly Savings"
              value={description}
              onChangeText={setDescription}
            />

            <ScalePressable
              onPress={pickImage}
              className="w-full h-36 bg-foreground/5 border border-dashed border-foreground/20 rounded-2xl items-center justify-center mb-6 overflow-hidden"
            >
              {receipt ? (
                <Image source={{ uri: receipt.uri }} className="w-full h-full" resizeMode="cover" />
              ) : (
                <View className="items-center">
                  <MaterialCommunityIcons name="cloud-upload-outline" size={28} color={mutedIconColor} />
                  <Text className="text-foreground/60 font-semibold text-xs mt-2">
                    Tap to Select Receipt
                  </Text>
                </View>
              )}
            </ScalePressable>

            <View className="flex-row gap-3">
              <Button
                title="Cancel"
                variant="outline"
                className="flex-1"
                onPress={() => setIsPayModalVisible(false)}
              />
              <Button
                title="Submit Proof"
                className="flex-1"
                isLoading={uploadMutation.isPending}
                onPress={handlePayment}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Announcement Modal */}
      <Modal
        visible={isAnnouncementVisible}
        transparent
        animationType="fade"
        onRequestClose={async () => {
          if (announcement) {
            await storage.setItem(`dismissed_announcement_${announcement._id}`, 'true');
          }
          setIsAnnouncementVisible(false);
        }}
      >
        <View className="flex-1 justify-center items-center bg-black/70 px-6">
          <View className="bg-surface border border-border/80 rounded-2xl p-6 w-full max-w-sm shadow-2xl items-center">
            <View className="w-12 h-12 bg-primary/10 rounded-xl items-center justify-center mb-4">
              <MaterialCommunityIcons name="bullhorn-outline" size={24} color={primaryColor} />
            </View>

            <Text className="text-primary text-xs font-semibold mb-1">Cooperative Notice</Text>

            <Text className="text-foreground font-bold text-xl mb-3 text-center leading-snug">
              {announcement?.title}
            </Text>

            <ScrollView className="max-h-48 w-full mb-5 bg-foreground/5 rounded-xl p-3.5">
              <Text className="text-foreground/75 text-sm leading-relaxed text-left">
                {announcement?.content}
              </Text>
            </ScrollView>

            <Text className="text-foreground/50 text-xs mb-5">
              Published by{' '}
              {announcement?.createdBy
                ? `${announcement.createdBy.firstName} ${announcement.createdBy.lastName}`
                : 'Cooperative Admin'}
            </Text>

            <Button
              title="Acknowledge Notice"
              className="w-full"
              onPress={async () => {
                if (announcement) {
                  await storage.setItem(`dismissed_announcement_${announcement._id}`, 'true');
                }
                setIsAnnouncementVisible(false);
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
