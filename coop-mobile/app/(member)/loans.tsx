import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import api from '../../lib/api';
import { useDashboardData } from '../../hooks/useDashboardData';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { usePrivacy } from '../../hooks/usePrivacy';
import { formatCurrency, formatDate, getLoanProgress } from '../../lib/utils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ScalePressable } from '../../components/ui/ScalePressable';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.14)';
}

interface SuretyEntry {
  phone: string;
  name: string;
  found: boolean;
  searching: boolean;
  error?: string;
}

export default function Loans() {
  usePrivacy();
  const { activeLoan, isLoading: isDashLoading, refetch } = useDashboardData();
  const { user: currentUser } = useAuth();
  const { primaryColor, colorScheme } = useTheme();
  const reducedMotion = useReducedMotion();

  const [isApplyModalVisible, setIsApplyModalVisible] = useState(false);
  const [isHistoryModalVisible, setIsHistoryModalVisible] = useState(false);
  const [amount, setAmount] = useState('');
  const [duration, setDuration] = useState('12');
  const [purpose, setPurpose] = useState('');
  const [sureties, setSureties] = useState<SuretyEntry[]>([
    { phone: '', name: '', found: false, searching: false },
  ]);

  const queryClient = useQueryClient();

  const entering = (delay = 0) =>
    reducedMotion
      ? FadeIn.duration(180).delay(delay)
      : FadeInDown.duration(300).delay(delay).easing(EASE_OUT);

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.5)' : 'rgba(15, 23, 42, 0.5)';

  const { data: historyData } = useQuery({
    queryKey: ['loan-history'],
    queryFn: async () => {
      const res = await api.get('/loans/history');
      return res.data;
    },
    enabled: isHistoryModalVisible,
  });

  const applyMutation = useMutation({
    mutationFn: async (data: any) => api.post('/loans/apply', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-loans'] });
      setIsApplyModalVisible(false);
      resetForm();
      Alert.alert(
        'Success',
        'Your loan application has been submitted and is pending surety approval.'
      );
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit application');
    },
  });

  const resetForm = () => {
    setAmount('');
    setDuration('12');
    setPurpose('');
    setSureties([{ phone: '', name: '', found: false, searching: false }]);
  };

  const addSurety = () => {
    if (sureties.length < 5) {
      setSureties([...sureties, { phone: '', name: '', found: false, searching: false }]);
    }
  };

  const removeSurety = (index: number) => {
    if (sureties.length <= 1) return;
    setSureties(sureties.filter((_, i) => i !== index));
  };

  const handleSuretyChange = async (index: number, phone: string) => {
    const newSureties = [...sureties];
    newSureties[index] = { phone, name: '', found: false, searching: false, error: undefined };
    setSureties(newSureties);

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length >= 11) {
      if (currentUser?.phoneNumber === phone || currentUser?.phoneNumber === `+234${cleanPhone}`) {
        newSureties[index].error = 'You cannot be your own surety.';
        setSureties([...newSureties]);
        return;
      }

      const isDuplicate = sureties.some((s, i) => i !== index && s.phone === phone);
      if (isDuplicate) {
        newSureties[index].error = 'This surety has already been added.';
        setSureties([...newSureties]);
        return;
      }

      setSureties((prev) => {
        const updated = [...prev];
        if (updated[index]) {
          updated[index] = {
            ...updated[index],
            searching: true,
            error: undefined,
            found: false,
            name: '',
          };
        }
        return updated;
      });

      try {
        const response = await api.get(`/users/search?phone=${phone}`);
        const foundRole = response.data?.role;
        const foundName = response.data?.name;

        setSureties((prev) => {
          const updated = [...prev];
          if (updated[index] && updated[index].phone === phone) {
            if (foundRole === 'admin' || foundRole === 'super-admin') {
              updated[index] = {
                ...updated[index],
                name: '',
                found: false,
                searching: false,
                error: 'Admins cannot be used as sureties.',
              };
            } else {
              updated[index] = {
                ...updated[index],
                name: foundName || 'Member Found',
                found: true,
                searching: false,
              };
            }
          }
          return updated;
        });
      } catch {
        setSureties((prev) => {
          const updated = [...prev];
          if (updated[index] && updated[index].phone === phone) {
            updated[index] = {
              ...updated[index],
              name: '',
              found: false,
              searching: false,
              error: 'Member not found with this number.',
            };
          }
          return updated;
        });
      }
    }
  };

  const handleApply = () => {
    if (!amount || !purpose) {
      Alert.alert('Required', 'Please fill in all fields.');
      return;
    }
    const allSuretiesValid = sureties.every((s) => s.found && s.phone);
    if (!allSuretiesValid) {
      Alert.alert('Invalid Sureties', 'All sureties must be valid, verified cooperative members.');
      return;
    }
    applyMutation.mutate({
      amount: parseFloat(amount),
      durationMonths: parseInt(duration, 10),
      purpose,
      sureties: sureties.map((s) => s.phone),
    });
  };

  const benefits = [
    {
      icon: 'flash-outline' as const,
      title: 'Swift Disbursement',
      desc: 'Funds land in your account shortly after approval.',
    },
    {
      icon: 'shield-check-outline' as const,
      title: 'Fair Rates',
      desc: 'Transparent interest terms built for members.',
    },
    {
      icon: 'account-group-outline' as const,
      title: 'Community Built',
      desc: 'Backed by fellow cooperative guarantors.',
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
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={isDashLoading} onRefresh={refetch} tintColor={primaryColor} />
        }
      >
        <Animated.View entering={entering(0)} className="mb-6 flex-row justify-between items-center">
          <View>
            <Text className="text-foreground/55 text-xs font-medium mb-0.5">Credit &amp; Lending</Text>
            <Text className="text-2xl font-bold text-foreground tracking-tight">My Loans</Text>
          </View>
          <ScalePressable
            onPress={() => setIsHistoryModalVisible(true)}
            className="bg-surface border border-border/80 px-3.5 py-2.5 rounded-xl flex-row items-center gap-1.5"
          >
            <MaterialCommunityIcons name="history" size={18} color={mutedIconColor} />
            <Text className="text-foreground/75 text-xs font-semibold">History</Text>
          </ScalePressable>
        </Animated.View>

        {activeLoan ? (
          <Animated.View entering={entering(50)} className="gap-4">
            <Card className="p-6">
              <View className="flex-row justify-between items-start mb-6">
                <View>
                  <Text className="text-foreground/60 text-xs font-medium mb-1">
                    Total Outstanding
                  </Text>
                  <Text
                    className="text-3xl font-bold text-foreground tracking-tight"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatCurrency(activeLoan.remainingAmount)}
                  </Text>
                </View>
                <View className="w-11 h-11 bg-primary/10 rounded-xl items-center justify-center">
                  <MaterialCommunityIcons name="bank-outline" size={22} color={primaryColor} />
                </View>
              </View>

              <View className="h-2 w-full bg-foreground/10 rounded-full overflow-hidden mb-2.5">
                <View
                  className="h-full bg-primary rounded-full"
                  style={{
                    width: `${getLoanProgress(activeLoan.amountPaid, activeLoan.totalRepayment)}%`,
                  }}
                />
              </View>

              <View className="flex-row justify-between mb-6">
                <Text className="text-foreground/55 text-xs font-medium">Repayment Progress</Text>
                <Text
                  className="text-foreground/75 text-xs font-semibold"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {getLoanProgress(activeLoan.amountPaid, activeLoan.totalRepayment).toFixed(0)}%
                </Text>
              </View>

              <View className="gap-3">
                <View className="flex-row justify-between items-center bg-foreground/5 p-4 rounded-xl">
                  <View>
                    <Text className="text-foreground/50 text-xs mb-0.5">Monthly Installment</Text>
                    <Text
                      className="text-foreground font-semibold text-base"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(activeLoan.monthlyPayment)}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-foreground/50 text-xs mb-0.5">Next Due Date</Text>
                    <Text className="text-primary font-semibold text-base">
                      {formatDate(activeLoan.nextPaymentDate)}
                    </Text>
                  </View>
                </View>

                <View className="flex-row justify-between items-center bg-foreground/5 p-4 rounded-xl">
                  <View>
                    <Text className="text-foreground/50 text-xs mb-0.5">Principal Amount</Text>
                    <Text
                      className="text-foreground/80 font-semibold text-sm"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(activeLoan.amount)}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-foreground/50 text-xs mb-0.5">Amount Paid</Text>
                    <Text
                      className="text-emerald-500 font-semibold text-sm"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(activeLoan.amountPaid)}
                    </Text>
                  </View>
                </View>
              </View>
            </Card>

            <View className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl flex-row items-center">
              <MaterialCommunityIcons name="information-outline" size={20} color="#f59e0b" />
              <Text className="text-amber-500 text-xs font-medium ml-3 flex-1 leading-relaxed">
                You currently have an active loan. You can apply for a new one once this is fully repaid.
              </Text>
            </View>
          </Animated.View>
        ) : (
          <View>
            <Animated.View entering={entering(50)}>
              <Card className="items-center py-10 mb-6">
                <View className="w-16 h-16 bg-primary/10 rounded-2xl items-center justify-center mb-5 border border-primary/20">
                  <MaterialCommunityIcons name="rocket-launch-outline" size={32} color={primaryColor} />
                </View>
                <Text className="text-2xl font-bold text-foreground text-center mb-2 tracking-tight">
                  Need Cooperative Credit?
                </Text>
                <Text className="text-foreground/60 text-center px-6 leading-relaxed mb-7 text-sm">
                  Get access to member loans with transparent terms and surety verification.
                </Text>
                <Button
                  title="Start Application"
                  onPress={() => setIsApplyModalVisible(true)}
                  className="w-full"
                />
              </Card>
            </Animated.View>

            <Animated.View entering={entering(100)}>
              <Text className="text-foreground/60 text-xs font-semibold mb-3 ml-1">
                Why Cooperative Loans
              </Text>
              <View className="gap-3">
                {benefits.map((item) => (
                  <View
                    key={item.title}
                    className="flex-row items-center bg-surface border border-border/80 p-4 rounded-2xl"
                  >
                    <View className="w-10 h-10 bg-primary/10 rounded-xl items-center justify-center mr-3.5">
                      <MaterialCommunityIcons name={item.icon} size={20} color={primaryColor} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-semibold text-sm">{item.title}</Text>
                      <Text className="text-foreground/55 text-xs mt-0.5 leading-relaxed">
                        {item.desc}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </Animated.View>
          </View>
        )}
      </ScrollView>

      {/* Loan Application Sheet */}
      <Modal
        visible={isApplyModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsApplyModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end bg-black/60"
        >
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border/80 max-h-[90%]">
            <ScalePressable
              onPress={() => setIsApplyModalVisible(false)}
              hitSlop={{ top: 16, bottom: 16, left: 32, right: 32 }}
              className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-6"
            >
              <View />
            </ScalePressable>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text className="text-foreground font-bold text-2xl mb-1 tracking-tight">
                Apply for Loan
              </Text>
              <Text className="text-foreground/60 mb-6 text-sm">
                Enter your loan terms and add verified cooperative sureties.
              </Text>

              <Input
                label="Amount (₦)"
                placeholder="0.00"
                keyboardType="numeric"
                value={amount}
                onChangeText={setAmount}
              />

              <Input
                label="Duration (Months)"
                placeholder="e.g. 12"
                keyboardType="numeric"
                value={duration}
                onChangeText={setDuration}
              />

              <Input
                label="Purpose"
                placeholder="e.g. Business Expansion"
                value={purpose}
                onChangeText={setPurpose}
              />

              {/* Sureties Section */}
              <View className="mb-6">
                <View className="flex-row justify-between items-center mb-3">
                  <Text className="text-foreground/70 text-xs font-semibold">
                    Sureties (Phone Numbers)
                  </Text>
                  {sureties.length < 5 && (
                    <ScalePressable
                      onPress={addSurety}
                      className="bg-primary/10 px-3 py-1.5 rounded-xl border border-primary/20"
                    >
                      <Text className="text-primary text-xs font-semibold">+ Add Surety</Text>
                    </ScalePressable>
                  )}
                </View>

                {sureties.map((surety, idx) => (
                  <View key={idx} className="mb-3">
                    <View className="flex-row items-center">
                      <View className="flex-1">
                        <Input
                          placeholder="11-digit phone number"
                          keyboardType="phone-pad"
                          value={surety.phone}
                          onChangeText={(val) => handleSuretyChange(idx, val)}
                          containerClassName="mb-0"
                        />
                      </View>
                      {sureties.length > 1 && (
                        <ScalePressable
                          onPress={() => removeSurety(idx)}
                          className="ml-2.5 w-12 h-12 bg-red-500/10 rounded-xl items-center justify-center border border-red-500/20"
                        >
                          <MaterialCommunityIcons name="trash-can-outline" size={20} color="#ef4444" />
                        </ScalePressable>
                      )}
                    </View>

                    {surety.searching && (
                      <View className="flex-row items-center mt-2 ml-1">
                        <ActivityIndicator size="small" color={primaryColor} />
                        <Text className="text-foreground/50 text-xs ml-2">Searching member...</Text>
                      </View>
                    )}

                    {surety.found && surety.name && (
                      <View className="flex-row items-center bg-emerald-500/10 border border-emerald-500/20 mt-2 px-3.5 py-2 rounded-xl">
                        <MaterialCommunityIcons name="check-circle-outline" size={16} color="#10b981" />
                        <Text className="text-emerald-500 text-xs font-semibold ml-2">
                          {surety.name}
                        </Text>
                      </View>
                    )}

                    {surety.error && (
                      <View className="flex-row items-center bg-red-500/10 border border-red-500/20 mt-2 px-3.5 py-2 rounded-xl">
                        <MaterialCommunityIcons name="close-circle-outline" size={16} color="#ef4444" />
                        <Text className="text-red-500 text-xs font-medium ml-2 flex-1">
                          {surety.error}
                        </Text>
                      </View>
                    )}
                  </View>
                ))}
                <Text className="text-xs text-foreground/45 mt-1">
                  Each surety will receive a notification to approve your loan.
                </Text>
              </View>

              <View className="flex-row gap-3 mt-2">
                <Button
                  title="Cancel"
                  variant="outline"
                  className="flex-1"
                  onPress={() => setIsApplyModalVisible(false)}
                />
                <Button
                  title="Submit Request"
                  className="flex-1"
                  isLoading={applyMutation.isPending}
                  onPress={handleApply}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Loan History Sheet */}
      <Modal
        visible={isHistoryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsHistoryModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border/80 h-[80%]">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-6" />

            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-foreground font-bold text-xl tracking-tight">Loan History</Text>
              <ScalePressable
                onPress={() => setIsHistoryModalVisible(false)}
                className="w-9 h-9 rounded-xl bg-foreground/5 items-center justify-center"
              >
                <MaterialCommunityIcons name="close" size={20} color={primaryColor} />
              </ScalePressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {historyData?.history?.map((item: any, idx: number) => (
                <View
                  key={idx}
                  className="bg-foreground/5 p-4 rounded-2xl mb-3 border border-border/80"
                >
                  <View className="flex-row justify-between items-start mb-2">
                    <View className="flex-1 mr-3">
                      <Text className="text-foreground font-semibold text-base" numberOfLines={1}>
                        {item.type ? item.description : `₦${item.amount.toLocaleString()} Loan`}
                      </Text>
                      <Text className="text-foreground/50 text-xs mt-0.5">
                        {formatDate(item.date || item.createdAt)}
                      </Text>
                    </View>
                    <View
                      className={`px-2.5 py-1 rounded-full ${
                        item.status === 'completed' ? 'bg-emerald-500/10' : 'bg-primary/10'
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-semibold capitalize ${
                          item.status === 'completed' ? 'text-emerald-500' : 'text-primary'
                        }`}
                      >
                        {item.status || 'Transaction'}
                      </Text>
                    </View>
                  </View>
                  <Text
                    className="text-foreground font-bold text-lg"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {item.type === 'loan_repayment' ? '-' : '+'} {formatCurrency(item.amount)}
                  </Text>
                </View>
              ))}

              {(!historyData?.history || historyData.history.length === 0) && (
                <View className="py-16 items-center">
                  <MaterialCommunityIcons name="history" size={40} color={mutedIconColor} />
                  <Text className="text-foreground/55 mt-3 text-sm font-medium">
                    No loan history recorded yet.
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
