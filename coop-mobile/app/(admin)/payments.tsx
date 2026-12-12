import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, Image, Alert, Modal, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import api from '../../lib/api';
import { Transaction } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { ScalePressable } from '../../components/ui/ScalePressable';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

type Tab = 'pending' | 'history';

interface ExtendedTransaction extends Transaction {
  user: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    accountNumber: string;
  };
  receiptUrl?: string;
  rejectionReason?: string;
  isProxyPayment?: boolean;
  initiatedBy?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
  approvedBy?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
}

export default function AdminPayments() {
  const [activeTab, setActiveTab] = useState<Tab>('pending');
  const [selectedTx, setSelectedTx] = useState<ExtendedTransaction | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isRejectModalVisible, setIsRejectModalVisible] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const { primaryColor, colorScheme } = useTheme();
  const { isMainAdmin } = useAuth();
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

  const { data: pendingPayments, isLoading: isPendingLoading, refetch: refetchPending } = useQuery({
    queryKey: ['admin-pending-payments'],
    queryFn: async () => {
      const res = await api.get('/admin/pending-payments');
      return res.data.pendingPayments as ExtendedTransaction[];
    },
    enabled: activeTab === 'pending',
    staleTime: 0,
    refetchOnMount: 'always',
    refetchInterval: activeTab === 'pending' ? 20_000 : false, // Poll every 20s while on tab
  });

  const { data: allTransactions, isLoading: isHistoryLoading, refetch: refetchHistory } = useQuery({
    queryKey: ['admin-all-transactions'],
    queryFn: async () => {
      const res = await api.get('/transactions');
      return res.data as ExtendedTransaction[];
    },
    enabled: activeTab === 'history',
  });

  const approveMutation = useMutation({
    mutationFn: async (transactionId: string) => {
      return api.post(`/transactions/approve/${transactionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-all-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setIsModalVisible(false);
      setSelectedTx(null);
      Alert.alert('Success', 'Payment approved and balance updated');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to approve payment');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ transactionId, reason }: { transactionId: string; reason: string }) => {
      return api.post(`/transactions/reject/${transactionId}`, { rejectionReason: reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-all-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setIsRejectModalVisible(false);
      setIsModalVisible(false);
      setSelectedTx(null);
      setRejectionReason('');
      Alert.alert('Success', 'Payment rejected');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to reject payment');
    },
  });

  const onRefresh = () => {
    if (activeTab === 'pending') refetchPending();
    else refetchHistory();
  };

  const handleTxPress = (tx: ExtendedTransaction) => {
    setSelectedTx(tx);
    setIsModalVisible(true);
  };

  const handleRejectPress = () => {
    setIsRejectModalVisible(true);
  };

  const submitRejection = () => {
    if (!selectedTx) return;
    if (!rejectionReason.trim()) {
      Alert.alert('Required', 'Please provide a reason for rejection');
      return;
    }
    rejectMutation.mutate({
      transactionId: selectedTx._id,
      reason: rejectionReason,
    });
  };

  const isLoading = isPendingLoading || isHistoryLoading;
  const currentData = activeTab === 'pending' ? pendingPayments : allTransactions;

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
            onPress={() => setActiveTab('pending')}
            className={`flex-1 py-2.5 rounded-xl items-center ${activeTab === 'pending' ? 'bg-primary' : ''}`}
          >
            <View className="flex-row items-center">
              <Text
                className={`font-semibold text-sm ${
                  activeTab === 'pending' ? 'text-white' : 'text-foreground/60'
                }`}
              >
                Pending
              </Text>
              {pendingPayments && pendingPayments.length > 0 && (
                <View className="ml-2 bg-rose-500 px-1.5 py-0.5 rounded-full">
                  <Text
                    className="text-white text-[10px] font-bold"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {pendingPayments.length}
                  </Text>
                </View>
              )}
            </View>
          </ScalePressable>
          <ScalePressable
            onPress={() => setActiveTab('history')}
            className={`flex-1 py-2.5 rounded-xl items-center ${activeTab === 'history' ? 'bg-primary' : ''}`}
          >
            <Text
              className={`font-semibold text-sm ${
                activeTab === 'history' ? 'text-white' : 'text-foreground/60'
              }`}
            >
              History
            </Text>
          </ScalePressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={primaryColor} />
        }
      >
        {currentData?.map((tx, idx) => (
          <Animated.View
            key={tx._id}
            entering={
              reduceMotion ? undefined : FadeInDown.delay(Math.min(idx * 35, 210)).duration(220)
            }
          >
            <ScalePressable
              onPress={() => handleTxPress(tx)}
              className="bg-surface border border-border rounded-2xl p-4 mb-3"
            >
              <View className="flex-row justify-between items-start mb-3">
                <View className="flex-1 mr-3">
                  <Text className="text-foreground font-semibold text-base" numberOfLines={1}>
                    {tx.user?.firstName} {tx.user?.lastName}
                  </Text>
                  <Text className="text-foreground/50 text-xs capitalize mt-0.5">
                    {tx.type.replace('_', ' ')}
                  </Text>
                </View>
                <View className="items-end">
                  <Text
                    className="text-foreground/50 text-xs"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatDate(tx.date)}
                  </Text>
                  {activeTab === 'history' && (
                    <Text
                      className="text-[11px] font-semibold capitalize mt-1"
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
                  )}
                </View>
              </View>

              <View className="flex-row justify-between items-center">
                <Text
                  className="text-foreground font-bold text-xl"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatCurrency(tx.amount)}
                </Text>
                <View className="flex-row items-center gap-2">
                  {tx.receiptUrl && (
                    <View className="bg-primary/10 px-2.5 py-1 rounded-lg flex-row items-center">
                      <MaterialCommunityIcons
                        name="file-image-outline"
                        size={14}
                        color={primaryColor}
                      />
                      <Text className="text-primary text-xs font-semibold ml-1">Receipt</Text>
                    </View>
                  )}
                  {tx.isProxyPayment && (
                    <View className="bg-amber-500/10 px-2.5 py-1 rounded-lg flex-row items-center">
                      <MaterialCommunityIcons
                        name="account-arrow-right"
                        size={14}
                        color="#f59e0b"
                      />
                      <Text className="text-amber-500 text-xs font-semibold ml-1">Proxy</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Audit: Initiated By (main admin only) */}
              {isMainAdmin && tx.initiatedBy && (
                <View className="mt-3 bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-xl flex-row items-center">
                  <MaterialCommunityIcons name="account-edit" size={13} color="#a855f7" />
                  <Text className="text-purple-400 text-xs font-medium ml-1.5">
                    Initiated by {tx.initiatedBy.firstName} {tx.initiatedBy.lastName}
                  </Text>
                </View>
              )}
              {isMainAdmin && tx.approvedBy && tx.status !== 'pending' && (
                <View className="mt-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl flex-row items-center">
                  <MaterialCommunityIcons name="check-decagram" size={13} color="#10b981" />
                  <Text className="text-emerald-500 text-xs font-medium ml-1.5">
                    {tx.status === 'rejected' ? 'Rejected' : 'Approved'} by{' '}
                    {tx.approvedBy.firstName} {tx.approvedBy.lastName}
                  </Text>
                </View>
              )}
            </ScalePressable>
          </Animated.View>
        ))}

        {currentData?.length === 0 && !isLoading && (
          <View className="py-20 items-center">
            <View className="w-14 h-14 rounded-2xl bg-surface border border-border items-center justify-center mb-3">
              <MaterialCommunityIcons name="cash-check" size={28} color={mutedIconColor} />
            </View>
            <Text className="text-foreground font-semibold text-base">No payments found</Text>
            <Text className="text-foreground/50 text-xs mt-1">
              {activeTab === 'pending'
                ? 'All member payments have been reviewed.'
                : 'No payment history recorded yet.'}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Payment Details Modal */}
      <Modal
        visible={isModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border max-h-[90%]">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-6" />

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text className="text-foreground/50 text-xs font-semibold mb-1">
                Transaction Proof
              </Text>
              <Text className="text-foreground font-bold text-xl mb-5">Payment Verification</Text>

              <Card className="mb-5 bg-foreground/5 p-5 rounded-2xl">
                <View className="mb-4">
                  <Text className="text-foreground/50 text-xs font-medium mb-0.5">Member</Text>
                  <Text className="text-foreground font-semibold text-base">
                    {selectedTx?.user?.firstName} {selectedTx?.user?.lastName}
                  </Text>
                  <Text className="text-foreground/50 text-xs">{selectedTx?.user?.email}</Text>
                </View>
                <View className="flex-row justify-between pt-3 border-t border-border">
                  <View>
                    <Text className="text-foreground/50 text-xs font-medium mb-0.5">Amount</Text>
                    <Text
                      className="text-foreground font-bold text-xl"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(selectedTx?.amount || 0)}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-foreground/50 text-xs font-medium mb-0.5">Type</Text>
                    <Text className="text-foreground font-semibold text-sm capitalize">
                      {selectedTx?.type.replace('_', ' ')}
                    </Text>
                  </View>
                </View>
              </Card>

              {selectedTx?.receiptUrl ? (
                <View className="mb-6">
                  <Text className="text-foreground/60 text-xs font-semibold mb-2">
                    Receipt Attachment
                  </Text>
                  <ScalePressable
                    onPress={() => Linking.openURL(selectedTx.receiptUrl!)}
                    className="w-full h-56 bg-black/40 rounded-2xl overflow-hidden border border-border items-center justify-center"
                  >
                    <Image
                      source={{ uri: selectedTx.receiptUrl }}
                      className="w-full h-full opacity-70"
                      resizeMode="cover"
                    />
                    <View className="absolute bg-black/65 px-4 py-2 rounded-full flex-row items-center">
                      <MaterialCommunityIcons name="fullscreen" size={18} color="white" />
                      <Text className="text-white font-semibold text-xs ml-1.5">
                        View Full Receipt
                      </Text>
                    </View>
                  </ScalePressable>
                </View>
              ) : (
                <View className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex-row items-center">
                  <MaterialCommunityIcons name="alert-circle-outline" size={20} color="#f43f5e" />
                  <Text className="text-rose-500 font-medium text-xs ml-2.5 flex-1">
                    No receipt image provided for this transaction.
                  </Text>
                </View>
              )}

              {selectedTx?.status === 'pending' && (
                <>
                  {selectedTx?.isProxyPayment && !isMainAdmin ? (
                    <View className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl flex-row items-center">
                      <MaterialCommunityIcons name="lock-outline" size={22} color="#f59e0b" />
                      <View className="ml-3 flex-1">
                        <Text className="text-amber-500 font-semibold text-sm">
                          Requires Main Admin
                        </Text>
                        <Text className="text-amber-500/75 text-xs mt-0.5">
                          Only the main admin can approve or reject payments made on behalf of
                          manual members.
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <View className="flex-row gap-3">
                      <Button
                        title="Reject"
                        variant="outline"
                        className="flex-1 border-rose-500/30"
                        onPress={handleRejectPress}
                      />
                      <Button
                        title="Approve & Credit"
                        className="flex-1"
                        isLoading={approveMutation.isPending}
                        onPress={() => approveMutation.mutate(selectedTx!._id)}
                      />
                    </View>
                  )}
                </>
              )}

              {/* Audit info in modal (main admin only) */}
              {isMainAdmin && selectedTx?.initiatedBy && (
                <View className="mt-5 bg-purple-500/10 border border-purple-500/20 p-3.5 rounded-2xl flex-row items-center">
                  <MaterialCommunityIcons name="account-edit" size={18} color="#a855f7" />
                  <View className="ml-3">
                    <Text className="text-purple-400 text-[11px] font-semibold">Initiated By</Text>
                    <Text className="text-purple-300 font-semibold text-sm">
                      {selectedTx.initiatedBy.firstName} {selectedTx.initiatedBy.lastName}
                    </Text>
                  </View>
                </View>
              )}
              {isMainAdmin && selectedTx?.approvedBy && selectedTx?.status !== 'pending' && (
                <View className="mt-2.5 bg-emerald-500/10 border border-emerald-500/20 p-3.5 rounded-2xl flex-row items-center">
                  <MaterialCommunityIcons name="check-decagram" size={18} color="#10b981" />
                  <View className="ml-3">
                    <Text className="text-emerald-500 text-[11px] font-semibold">
                      {selectedTx.status === 'rejected' ? 'Rejected By' : 'Approved By'}
                    </Text>
                    <Text className="text-emerald-400 font-semibold text-sm">
                      {selectedTx.approvedBy.firstName} {selectedTx.approvedBy.lastName}
                    </Text>
                  </View>
                </View>
              )}

              <Button
                title="Close"
                variant="ghost"
                className="mt-4"
                onPress={() => setIsModalVisible(false)}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Rejection Reason Modal */}
      <Modal
        visible={isRejectModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsRejectModalVisible(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/75 px-5">
          <View className="bg-surface w-full p-6 rounded-3xl border border-border">
            <View className="w-12 h-12 bg-rose-500/10 rounded-2xl items-center justify-center mb-4 self-center">
              <MaterialCommunityIcons name="alert-circle-outline" size={26} color="#f43f5e" />
            </View>

            <Text className="text-foreground font-bold text-xl mb-1 text-center">
              Reject Payment
            </Text>
            <Text className="text-foreground/55 text-xs mb-6 text-center">
              Enter the reason why this payment receipt is being rejected.
            </Text>

            <Input
              label="Rejection Reason"
              placeholder="e.g. Image not clear, wrong amount, etc."
              value={rejectionReason}
              onChangeText={setRejectionReason}
              multiline
              numberOfLines={3}
              className="bg-foreground/5 border-border text-foreground"
            />

            <View className="flex-row gap-3 mt-6">
              <Button
                title="Cancel"
                variant="ghost"
                className="flex-1"
                onPress={() => setIsRejectModalVisible(false)}
              />
              <Button
                title="Confirm Reject"
                className="flex-1 bg-rose-600"
                isLoading={rejectMutation.isPending}
                onPress={submitRejection}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
