import React, { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import api from '../../lib/api';
import { useDashboardData } from '../../hooks/useDashboardData';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency, formatDate } from '../../lib/utils';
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

interface SuretyRequest {
  _id: string;
  amount: number;
  durationMonths: number;
  purpose: string;
  createdAt: string;
  user: {
    firstName: string;
    lastName: string;
  };
}

export default function Surety() {
  const { suretyRequests, isLoading: isDashboardLoading, refetch: refetchDashboard } =
    useDashboardData();
  const { user: currentUser } = useAuth();
  const { primaryColor, colorScheme } = useTheme();
  const reducedMotion = useReducedMotion();

  const {
    data: suretyHistory,
    isLoading: isHistoryLoading,
    refetch: refetchHistory,
  } = useQuery({
    queryKey: ['surety-history'],
    queryFn: async () => {
      const res = await api.get('/loans/surety-history');
      return res.data;
    },
  });

  const isLoading = isDashboardLoading || isHistoryLoading;
  const refetch = () => {
    refetchDashboard();
    refetchHistory();
  };

  const [selectedRequest, setSelectedRequest] = useState<SuretyRequest | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  const queryClient = useQueryClient();

  const entering = (delay = 0) =>
    reducedMotion
      ? FadeIn.duration(180).delay(delay)
      : FadeInDown.duration(300).delay(delay).easing(EASE_OUT);

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.45)' : 'rgba(15, 23, 42, 0.45)';

  const responseMutation = useMutation({
    mutationFn: async ({
      loanId,
      status,
      reason,
    }: {
      loanId: string;
      status: 'approved' | 'rejected';
      reason?: string;
    }) => api.put(`/loans/${loanId}/surety-response`, { status, rejectionReason: reason }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['surety-requests'] });
      queryClient.invalidateQueries({ queryKey: ['surety-history'] });
      setIsModalVisible(false);
      setSelectedRequest(null);
      setRejectionReason('');
      setIsRejecting(false);
      Alert.alert('Success', `You have ${variables.status} the surety request.`);
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to respond to request');
    },
  });

  const handleAction = (request: SuretyRequest) => {
    setSelectedRequest(request);
    setIsRejecting(false);
    setRejectionReason('');
    setIsModalVisible(true);
  };

  const onConfirm = (status: 'approved' | 'rejected') => {
    if (!selectedRequest) return;
    if (status === 'rejected' && !rejectionReason.trim()) {
      Alert.alert('Required', 'Please provide a reason for rejection.');
      return;
    }
    responseMutation.mutate({
      loanId: selectedRequest._id,
      status,
      reason: status === 'rejected' ? rejectionReason.trim() : undefined,
    });
  };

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
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={primaryColor} />
        }
      >
        <Animated.View entering={entering(0)} className="mb-6">
          <Text className="text-foreground/55 text-xs font-medium mb-0.5">Guarantors</Text>
          <Text className="text-2xl font-bold text-foreground tracking-tight mb-1">
            Pending Requests
          </Text>
          <Text className="text-foreground/60 text-sm">
            You have {suretyRequests?.length || 0} active surety request
            {(suretyRequests?.length || 0) === 1 ? '' : 's'} awaiting response.
          </Text>
        </Animated.View>

        <Animated.View entering={entering(50)}>
          {suretyRequests?.map((request: any) => (
            <ScalePressable
              key={request._id}
              onPress={() => handleAction(request)}
              className="bg-surface border border-border/80 rounded-2xl p-5 mb-3.5"
            >
              <View className="flex-row justify-between items-start mb-4">
                <View className="flex-1 mr-3">
                  <Text className="text-foreground/50 text-xs mb-0.5">Applicant</Text>
                  <Text className="text-foreground font-bold text-lg" numberOfLines={1}>
                    {request.user?.firstName} {request.user?.lastName}
                  </Text>
                </View>
                <View className="w-10 h-10 bg-primary/10 rounded-xl items-center justify-center">
                  <MaterialCommunityIcons name="shield-account-outline" size={20} color={primaryColor} />
                </View>
              </View>

              <View className="flex-row justify-between items-end mb-4 bg-foreground/5 p-3.5 rounded-xl">
                <View>
                  <Text className="text-foreground/50 text-xs mb-0.5">Loan Amount</Text>
                  <Text
                    className="text-foreground font-bold text-base"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatCurrency(request.amount)}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-foreground/50 text-xs mb-0.5">Duration</Text>
                  <Text className="text-foreground font-semibold text-sm">
                    {request.durationMonths} Months
                  </Text>
                </View>
              </View>

              <Text className="text-foreground/60 text-xs leading-relaxed" numberOfLines={2}>
                &ldquo;{request.purpose}&rdquo;
              </Text>
            </ScalePressable>
          ))}

          {(!suretyRequests || suretyRequests.length === 0) && (
            <View className="bg-surface border border-border/80 rounded-2xl py-10 px-6 items-center">
              <View className="w-14 h-14 bg-emerald-500/10 rounded-2xl items-center justify-center mb-4">
                <MaterialCommunityIcons name="shield-check-outline" size={28} color="#10b981" />
              </View>
              <Text className="text-foreground font-bold text-base mb-1">All Clear</Text>
              <Text className="text-foreground/55 text-center text-xs leading-relaxed">
                You don&apos;t have any pending surety requests at the moment.
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Surety History */}
        <Animated.View entering={entering(100)} className="mt-8 pt-6 border-t border-border/60">
          <View className="flex-row items-center mb-4">
            <MaterialCommunityIcons name="history" size={18} color={primaryColor} />
            <Text className="text-foreground font-bold text-base ml-2 tracking-tight">
              Surety History
            </Text>
          </View>

          {suretyHistory && suretyHistory.length > 0 ? (
            suretyHistory.map((item: any) => {
              const isApplicant =
                item.user?._id === currentUser?._id || item.user === currentUser?._id;
              const mySuretyObj = item.sureties?.find(
                (s: any) => s.user?._id === currentUser?._id || s.user === currentUser?._id
              );
              const myStatus = mySuretyObj?.status || 'unknown';
              const approvedCount =
                item.sureties?.filter((s: any) => s.status === 'approved').length || 0;
              const totalCount = item.sureties?.length || 0;
              const hasRejected = item.sureties?.some((s: any) => s.status === 'rejected');

              const getStatusColor = (statusVal: string) => {
                if (statusVal === 'approved') return '#10b981';
                if (statusVal === 'rejected') return '#ef4444';
                return '#f59e0b';
              };

              return (
                <View
                  key={item._id}
                  className="bg-surface border border-border/80 rounded-2xl p-4 mb-3"
                >
                  <View className="flex-row justify-between items-center mb-3">
                    <View className="flex-row items-center">
                      <View
                        className={`px-2.5 py-0.5 rounded-full ${
                          isApplicant ? 'bg-blue-500/10' : 'bg-purple-500/10'
                        }`}
                      >
                        <Text
                          className={`text-[11px] font-semibold ${
                            isApplicant ? 'text-blue-400' : 'text-purple-400'
                          }`}
                        >
                          {isApplicant ? 'Applicant' : 'Surety'}
                        </Text>
                      </View>
                      <Text className="text-foreground/50 text-xs ml-2">
                        {formatDate(item.createdAt)}
                      </Text>
                    </View>
                    <Text
                      className="text-foreground font-semibold text-sm"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(item.amount)}
                    </Text>
                  </View>

                  <View className="mb-3">
                    {isApplicant ? (
                      <View>
                        <Text className="text-foreground/45 text-[11px] mb-0.5">Your Sureties</Text>
                        <Text className="text-foreground font-medium text-xs" numberOfLines={2}>
                          {item.sureties && item.sureties.length > 0
                            ? item.sureties
                                .map((s: any) => {
                                  const name = s.user
                                    ? `${s.user.firstName} ${s.user.lastName}`
                                    : 'Unknown member';
                                  return `${name} (${s.status})`;
                                })
                                .join(', ')
                            : 'No sureties assigned'}
                        </Text>
                      </View>
                    ) : (
                      <View>
                        <Text className="text-foreground/45 text-[11px] mb-0.5">Applicant</Text>
                        <Text className="text-foreground font-medium text-xs">
                          {item.user
                            ? `${item.user.firstName} ${item.user.lastName}`
                            : 'Cooperative Member'}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View className="flex-row justify-between items-center pt-3 border-t border-border/50">
                    <Text className="text-foreground/45 text-[11px] font-medium">Status</Text>
                    <View className="flex-row items-center">
                      {isApplicant ? (
                        <>
                          <MaterialCommunityIcons
                            name={
                              approvedCount === totalCount
                                ? 'check-circle-outline'
                                : hasRejected
                                ? 'close-circle-outline'
                                : 'clock-outline'
                            }
                            size={14}
                            color={
                              approvedCount === totalCount
                                ? '#10b981'
                                : hasRejected
                                ? '#ef4444'
                                : '#f59e0b'
                            }
                          />
                          <Text
                            className="text-xs font-semibold ml-1"
                            style={{
                              color:
                                approvedCount === totalCount
                                  ? '#10b981'
                                  : hasRejected
                                  ? '#ef4444'
                                  : '#f59e0b',
                              fontVariant: ['tabular-nums'],
                            }}
                          >
                            {approvedCount}/{totalCount} Approved
                          </Text>
                        </>
                      ) : (
                        <>
                          <MaterialCommunityIcons
                            name={
                              myStatus === 'approved'
                                ? 'check-circle-outline'
                                : myStatus === 'rejected'
                                ? 'close-circle-outline'
                                : 'clock-outline'
                            }
                            size={14}
                            color={getStatusColor(myStatus)}
                          />
                          <Text
                            className="text-xs font-semibold capitalize ml-1"
                            style={{ color: getStatusColor(myStatus) }}
                          >
                            {myStatus}
                          </Text>
                        </>
                      )}
                    </View>
                  </View>
                </View>
              );
            })
          ) : (
            <View className="py-8 bg-surface rounded-2xl border border-dashed border-border/80 items-center">
              <MaterialCommunityIcons name="history" size={28} color={mutedIconColor} />
              <Text className="text-foreground/50 text-xs font-medium mt-2">
                No past endorsements in archive
              </Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* Surety Action Sheet */}
      <Modal
        visible={isModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border/80">
            <ScalePressable
              onPress={() => setIsModalVisible(false)}
              hitSlop={{ top: 16, bottom: 16, left: 32, right: 32 }}
              className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-6"
            >
              <View />
            </ScalePressable>

            <Text className="text-foreground font-bold text-xl mb-1.5 tracking-tight">
              Surety Request
            </Text>
            <Text className="text-foreground/60 mb-6 text-sm leading-relaxed">
              By approving, you agree to stand as a surety for {selectedRequest?.user?.firstName}
              &apos;s loan of {formatCurrency(selectedRequest?.amount || 0)}.
            </Text>

            {isRejecting ? (
              <View className="mb-2">
                <Input
                  label="Reason for Declining"
                  placeholder="e.g. Unable to commit at this time"
                  value={rejectionReason}
                  onChangeText={setRejectionReason}
                  multiline
                  numberOfLines={3}
                  className="h-20 pt-2"
                />
                <View className="flex-row gap-3">
                  <Button
                    title="Back"
                    variant="outline"
                    className="flex-1"
                    onPress={() => setIsRejecting(false)}
                  />
                  <Button
                    title="Confirm Decline"
                    className="flex-1 bg-red-500"
                    isLoading={responseMutation.isPending}
                    onPress={() => onConfirm('rejected')}
                  />
                </View>
              </View>
            ) : (
              <>
                <View className="flex-row gap-3">
                  <Button
                    title="Decline"
                    variant="outline"
                    className="flex-1 border-red-500/30"
                    onPress={() => setIsRejecting(true)}
                  />
                  <Button
                    title="Approve"
                    className="flex-1"
                    isLoading={responseMutation.isPending}
                    onPress={() => onConfirm('approved')}
                  />
                </View>

                <Button
                  title="Maybe Later"
                  variant="ghost"
                  className="mt-3"
                  onPress={() => setIsModalVisible(false)}
                />
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
