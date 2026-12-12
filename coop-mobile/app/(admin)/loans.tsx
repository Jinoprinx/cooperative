import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import api from '../../lib/api';
import { Loan } from '../../types';
import { formatCurrency, formatDate, getLoanProgress } from '../../lib/utils';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ScalePressable } from '../../components/ui/ScalePressable';
import { useTheme } from '../../context/ThemeContext';

type Tab = 'active' | 'pending';

interface ExtendedLoan extends Loan {
  user: {
    _id: string;
    firstName: string;
    lastName: string;
    accountNumber: string;
  };
  sureties: Array<{
    user: {
      _id: string;
      firstName: string;
      lastName: string;
      phoneNumber: string;
    };
    status: 'pending' | 'approved' | 'rejected';
    rejectionReason?: string;
  }>;
  createdAt?: string;
  durationMonths?: number;
  interestRate?: number;
  approvalDate?: string;
  startDate?: string;
  endDate?: string;
  repaymentHistory?: Array<{
    date: string;
    amount: number;
    reference?: string;
  }>;
}

export default function AdminLoans() {
  const [activeTab, setActiveTab] = useState<Tab>('active');
  const [selectedLoan, setSelectedLoan] = useState<ExtendedLoan | null>(null);
  const [isDetailsVisible, setIsDetailsVisible] = useState(false);
  const { primaryColor, colorScheme } = useTheme();
  const reduceMotion = useReducedMotion();

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.4)' : 'rgba(15, 23, 42, 0.4)';

  const { initialTab } = useLocalSearchParams<{ initialTab: Tab }>();

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const queryClient = useQueryClient();

  const {
    data: allLoans,
    isLoading: isLoansLoading,
    refetch: refetchLoans,
  } = useQuery({
    queryKey: ['admin-loans'],
    queryFn: async () => {
      const res = await api.get('/loans');
      return res.data as ExtendedLoan[];
    },
    enabled: activeTab === 'active',
  });

  const {
    data: pendingLoans,
    isLoading: isPendingLoading,
    refetch: refetchPending,
  } = useQuery({
    queryKey: ['admin-pending-loans'],
    queryFn: async () => {
      const res = await api.get('/loans/pending');
      return res.data as ExtendedLoan[];
    },
    enabled: activeTab === 'pending',
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ loanId, status }: { loanId: string; status: 'approved' | 'rejected' }) => {
      return api.put(`/loans/${loanId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-loans'] });
      queryClient.invalidateQueries({ queryKey: ['admin-loans'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setIsDetailsVisible(false);
      setSelectedLoan(null);
      Alert.alert('Success', 'Loan status updated successfully');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update loan status');
    },
  });

  const onRefresh = () => {
    if (activeTab === 'active') refetchLoans();
    else refetchPending();
  };

  const handleLoanPress = (loan: ExtendedLoan) => {
    setSelectedLoan(loan);
    setIsDetailsVisible(true);
  };

  const isLoading = isLoansLoading || isPendingLoading;
  const currentData =
    activeTab === 'active'
      ? allLoans?.filter(l => ['active', 'approved', 'completed'].includes(l.status))
      : pendingLoans;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'approved':
        return primaryColor;
      case 'completed':
        return '#10b981';
      case 'rejected':
        return '#ef4444';
      case 'pending':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['left', 'right']}>
      <LinearGradient
        colors={[`${primaryColor}16`, 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 180 }}
        pointerEvents="none"
      />

      <View className="px-5 pt-4 pb-2">
        <View className="flex-row bg-surface border border-border p-1 rounded-2xl">
          <ScalePressable
            onPress={() => setActiveTab('active')}
            className={`flex-1 py-2.5 rounded-xl items-center ${
              activeTab === 'active' ? 'bg-primary' : ''
            }`}
          >
            <Text
              className={`font-semibold text-sm ${
                activeTab === 'active' ? 'text-white' : 'text-foreground/60'
              }`}
            >
              Registry
            </Text>
          </ScalePressable>
          <ScalePressable
            onPress={() => setActiveTab('pending')}
            className={`flex-1 py-2.5 rounded-xl items-center ${
              activeTab === 'pending' ? 'bg-primary' : ''
            }`}
          >
            <View className="flex-row items-center">
              <Text
                className={`font-semibold text-sm ${
                  activeTab === 'pending' ? 'text-white' : 'text-foreground/60'
                }`}
              >
                Requests
              </Text>
              {pendingLoans && pendingLoans.length > 0 && (
                <View className="ml-2 bg-amber-500 px-1.5 py-0.5 rounded-full">
                  <Text
                    className="text-white text-[10px] font-bold"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {pendingLoans.length}
                  </Text>
                </View>
              )}
            </View>
          </ScalePressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={primaryColor} />
        }
      >
        {currentData?.map((loan, idx) => (
          <Animated.View
            key={loan._id}
            entering={
              reduceMotion ? undefined : FadeInDown.delay(Math.min(idx * 35, 210)).duration(220)
            }
          >
            <ScalePressable
              onPress={() => handleLoanPress(loan)}
              className="bg-surface border border-border rounded-2xl p-4 mb-3"
            >
              <View className="flex-row justify-between items-start mb-3">
                <View className="flex-1 mr-3">
                  <Text className="text-foreground font-semibold text-base" numberOfLines={1}>
                    {loan.user?.firstName} {loan.user?.lastName}
                  </Text>
                  <Text
                    className="text-foreground/50 text-xs mt-0.5"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    Applied {formatDate(loan.createdAt)}
                  </Text>
                </View>
                <View
                  className="px-2.5 py-0.5 rounded-full border"
                  style={{
                    backgroundColor: `${getStatusColor(loan.status)}15`,
                    borderColor: `${getStatusColor(loan.status)}30`,
                  }}
                >
                  <Text
                    className="text-[11px] font-semibold capitalize"
                    style={{ color: getStatusColor(loan.status) }}
                  >
                    {loan.status}
                  </Text>
                </View>
              </View>

              <View className="flex-row justify-between items-end">
                <View>
                  <Text className="text-foreground/50 text-xs mb-0.5">
                    {loan.status === 'pending' ? 'Requested Amount' : 'Remaining Balance'}
                  </Text>
                  <Text
                    className="text-foreground font-bold text-xl"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatCurrency(loan.status === 'pending' ? loan.amount : loan.remainingAmount)}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-foreground/50 text-xs mb-0.5">Duration</Text>
                  <Text
                    className="text-foreground font-semibold text-sm"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {loan.durationMonths} Months
                  </Text>
                </View>
              </View>

              {['active', 'approved'].includes(loan.status) && (
                <View className="mt-3.5 pt-3 border-t border-border">
                  <View className="h-1.5 w-full bg-foreground/10 rounded-full overflow-hidden mb-1.5">
                    <View
                      className="h-full bg-primary rounded-full"
                      style={{
                        width: `${getLoanProgress(loan.amountPaid, loan.totalRepayment)}%`,
                      }}
                    />
                  </View>
                  <Text
                    className="text-foreground/50 text-xs font-medium text-right"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {Math.round(getLoanProgress(loan.amountPaid, loan.totalRepayment))}% paid
                  </Text>
                </View>
              )}
            </ScalePressable>
          </Animated.View>
        ))}

        {currentData?.length === 0 && !isLoading && (
          <View className="py-20 items-center">
            <View className="w-14 h-14 rounded-2xl bg-surface border border-border items-center justify-center mb-3">
              <MaterialCommunityIcons name="bank-off-outline" size={28} color={mutedIconColor} />
            </View>
            <Text className="text-foreground font-semibold text-base">No loans found</Text>
            <Text className="text-foreground/50 text-xs mt-1">
              {activeTab === 'pending'
                ? 'No loan applications awaiting review.'
                : 'No active or completed loans yet.'}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Loan Details Modal */}
      <Modal
        visible={isDetailsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsDetailsVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border max-h-[90%]">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-6" />

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="flex-row justify-between items-center mb-5">
                <View className="flex-1 mr-3">
                  <Text className="text-foreground/50 text-xs font-medium mb-0.5">
                    Loan Details
                  </Text>
                  <Text className="text-foreground font-bold text-xl" numberOfLines={1}>
                    {selectedLoan?.user?.firstName} {selectedLoan?.user?.lastName}
                  </Text>
                </View>
                <View
                  className="px-2.5 py-0.5 rounded-full border"
                  style={{
                    backgroundColor: `${getStatusColor(selectedLoan?.status || '')}15`,
                    borderColor: `${getStatusColor(selectedLoan?.status || '')}30`,
                  }}
                >
                  <Text
                    className="text-xs font-semibold capitalize"
                    style={{ color: getStatusColor(selectedLoan?.status || '') }}
                  >
                    {selectedLoan?.status}
                  </Text>
                </View>
              </View>

              <Card className="mb-5 bg-foreground/5 p-5 rounded-2xl">
                <View className="flex-row justify-between mb-3.5">
                  <View>
                    <Text className="text-foreground/50 text-xs mb-0.5">Principal</Text>
                    <Text
                      className="text-foreground font-bold text-base"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(selectedLoan?.amount || 0)}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-foreground/50 text-xs mb-0.5">Current Balance</Text>
                    <Text
                      className="text-rose-500 font-bold text-base"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(selectedLoan?.remainingAmount || 0)}
                    </Text>
                  </View>
                </View>
                <View className="flex-row justify-between mb-3.5">
                  <View>
                    <Text className="text-foreground/50 text-xs mb-0.5">Total Repayment</Text>
                    <Text
                      className="text-foreground font-bold text-base"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(selectedLoan?.totalRepayment || 0)}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-foreground/50 text-xs mb-0.5">Interest Rate</Text>
                    <Text
                      className="text-foreground font-bold text-base"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {selectedLoan?.interestRate || 0}%
                    </Text>
                  </View>
                </View>
                <View className="flex-row justify-between pt-3 border-t border-border">
                  <View>
                    <Text className="text-foreground/50 text-xs mb-0.5">Monthly Pay</Text>
                    <Text
                      className="text-foreground font-bold text-base"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(selectedLoan?.monthlyPayment || 0)}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-foreground/50 text-xs mb-0.5">Amount Paid</Text>
                    <Text
                      className="text-emerald-500 font-bold text-base"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(selectedLoan?.amountPaid || 0)}
                    </Text>
                  </View>
                </View>
              </Card>

              <Text className="text-foreground/60 text-xs font-semibold mb-2">
                Schedule & Dates
              </Text>
              <View className="bg-foreground/5 p-4 rounded-2xl mb-5 border border-border gap-2">
                <View className="flex-row justify-between">
                  <Text className="text-foreground/50 text-xs">Approval Date</Text>
                  <Text
                    className="text-foreground font-semibold text-xs"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {selectedLoan?.approvalDate ? formatDate(selectedLoan.approvalDate) : 'N/A'}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-foreground/50 text-xs">Start Date</Text>
                  <Text
                    className="text-foreground font-semibold text-xs"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {selectedLoan?.startDate ? formatDate(selectedLoan.startDate) : 'N/A'}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-foreground/50 text-xs">End Date</Text>
                  <Text
                    className="text-foreground font-semibold text-xs"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {selectedLoan?.endDate ? formatDate(selectedLoan.endDate) : 'N/A'}
                  </Text>
                </View>
              </View>

              <Text className="text-foreground/60 text-xs font-semibold mb-2">Loan Purpose</Text>
              <View className="bg-foreground/5 p-4 rounded-2xl mb-5 border border-border">
                <Text className="text-foreground text-sm">{selectedLoan?.purpose || '—'}</Text>
              </View>

              <Text className="text-foreground/60 text-xs font-semibold mb-2">
                Sureties Status
              </Text>
              <View className="gap-2.5 mb-5">
                {selectedLoan?.sureties.map((surety, idx) => (
                  <View
                    key={idx}
                    className="bg-foreground/5 p-3.5 rounded-2xl border border-border flex-row items-center justify-between"
                  >
                    <View className="flex-1 mr-3">
                      <Text className="text-foreground font-semibold text-sm">
                        {surety.user.firstName} {surety.user.lastName}
                      </Text>
                      <Text
                        className="text-foreground/50 text-xs"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {surety.user.phoneNumber}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <MaterialCommunityIcons
                        name={
                          surety.status === 'approved'
                            ? 'check-circle'
                            : surety.status === 'rejected'
                            ? 'close-circle'
                            : 'clock-outline'
                        }
                        size={16}
                        color={
                          surety.status === 'approved'
                            ? '#10b981'
                            : surety.status === 'rejected'
                            ? '#ef4444'
                            : '#f59e0b'
                        }
                      />
                      <Text
                        className="text-xs font-semibold capitalize"
                        style={{
                          color:
                            surety.status === 'approved'
                              ? '#10b981'
                              : surety.status === 'rejected'
                              ? '#ef4444'
                              : '#f59e0b',
                        }}
                      >
                        {surety.status}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>

              <Text className="text-foreground/60 text-xs font-semibold mb-2">
                Repayment History
              </Text>
              <View className="bg-foreground/5 p-4 rounded-2xl border border-border mb-6 gap-2.5">
                {selectedLoan?.repaymentHistory && selectedLoan.repaymentHistory.length > 0 ? (
                  selectedLoan.repaymentHistory.map((payment, idx) => (
                    <View
                      key={idx}
                      className="flex-row justify-between items-center pb-2 border-b border-border last:border-none last:pb-0"
                    >
                      <View>
                        <Text
                          className="text-foreground font-semibold text-xs"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {formatDate(payment.date)}
                        </Text>
                        {payment.reference && (
                          <Text className="text-foreground/50 text-[11px] font-mono">
                            {payment.reference}
                          </Text>
                        )}
                      </View>
                      <Text
                        className="text-emerald-500 font-semibold text-xs"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        +{formatCurrency(payment.amount)}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text className="text-foreground/50 text-xs py-2 text-center">
                    No repayments recorded for this loan yet.
                  </Text>
                )}
              </View>

              {selectedLoan?.status === 'pending' && (
                <View className="flex-row gap-3">
                  <Button
                    title="Reject"
                    variant="outline"
                    className="flex-1 border-rose-500/30"
                    onPress={() =>
                      updateStatusMutation.mutate({
                        loanId: selectedLoan._id,
                        status: 'rejected',
                      })
                    }
                  />
                  <Button
                    title="Approve Loan"
                    className="flex-1"
                    isLoading={updateStatusMutation.isPending}
                    onPress={() =>
                      updateStatusMutation.mutate({
                        loanId: selectedLoan._id,
                        status: 'approved',
                      })
                    }
                  />
                </View>
              )}

              <Button
                title="Close"
                variant="ghost"
                className="mt-4"
                onPress={() => setIsDetailsVisible(false)}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
