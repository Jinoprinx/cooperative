import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, Image, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { User } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ScalePressable } from '../../components/ui/ScalePressable';
import { useTheme } from '../../context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';

type Tab = 'active' | 'pending';

export default function Members() {
  const [activeTab, setActiveTab] = useState<Tab>('active');
  const [search, setSearch] = useState('');
  const [isApprovalModalVisible, setIsApprovalModalVisible] = useState(false);
  const [isEnrollModalVisible, setIsEnrollModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [initialDeposit, setInitialDeposit] = useState('0');
  const [initialLoan, setInitialLoan] = useState('0');
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [isRecordPaymentModalVisible, setIsRecordPaymentModalVisible] = useState(false);
  const [isSuretyHistoryVisible, setIsSuretyHistoryVisible] = useState(false);
  const [memberSuretyHistory, setMemberSuretyHistory] = useState<any[]>([]);
  const [isLoadingSurety, setIsLoadingSurety] = useState(false);
  const [isTransferModalVisible, setIsTransferModalVisible] = useState(false);
  const [transferTarget, setTransferTarget] = useState<User | null>(null);
  const [transferPassword, setTransferPassword] = useState('');
  const [transferConfirmPhrase, setTransferConfirmPhrase] = useState('');
  const [postTransferRole, setPostTransferRole] = useState<'admin' | 'member'>('admin');
  const [isTransferring, setIsTransferring] = useState(false);
  const [paymentData, setPaymentData] = useState({
    amount: '',
    purpose: 'deposit' as 'deposit' | 'loan_repayment',
    description: '',
    receiptImage: null as string | null,
  });

  const { primaryColor, colorScheme } = useTheme();
  const reduceMotion = useReducedMotion();

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.45)' : 'rgba(15, 23, 42, 0.45)';

  const [newMember, setNewMember] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    email: '',
    joinDate: new Date().toISOString().split('T')[0],
    accountBalance: '0',
  });

  const { initialTab } = useLocalSearchParams<{ initialTab: Tab }>();
  const router = useRouter();
  const { user, isMainAdmin, refreshUser } = useAuth();
  const currentUserId = String(user?._id || user?.id || '');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const queryClient = useQueryClient();

  const {
    data: membersData,
    isLoading: isMembersLoading,
    refetch: refetchMembers,
  } = useQuery({
    queryKey: ['admin-members', search],
    queryFn: async () => {
      const res = await api.get('/admin/members', { params: { search, limit: 100 } });
      return res.data.members as User[];
    },
    enabled: activeTab === 'active',
  });

  const {
    data: pendingData,
    isLoading: isPendingLoading,
    refetch: refetchPending,
  } = useQuery({
    queryKey: ['admin-pending-registrations'],
    queryFn: async () => {
      const res = await api.get('/admin/registrations/pending');
      return res.data as User[];
    },
    enabled: activeTab === 'pending',
  });

  const approveMutation = useMutation({
    mutationFn: async ({
      userId,
      initialDepositAmount,
      initialLoanBalance,
    }: {
      userId: string;
      initialDepositAmount: number;
      initialLoanBalance: number;
    }) => {
      return api.put(`/admin/registrations/${userId}/approve`, {
        initialDepositAmount,
        initialLoanBalance,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setIsApprovalModalVisible(false);
      setSelectedUser(null);
      setInitialDeposit('0');
      setInitialLoan('0');
      Alert.alert('Success', 'Member approved successfully');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to approve member');
    },
  });

  const enrollMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post('/admin/members', {
        ...data,
        accountBalance: parseFloat(data.accountBalance) || 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setIsEnrollModalVisible(false);
      setNewMember({
        firstName: '',
        lastName: '',
        phoneNumber: '',
        email: '',
        joinDate: new Date().toISOString().split('T')[0],
        accountBalance: '0',
      });
      Alert.alert('Success', 'Manual member enrolled successfully');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to enroll member');
    },
  });

  const executeToggleAdmin = async (member: User) => {
    try {
      const newRole = member.role === 'admin' ? 'member' : 'admin';
      await api.put(`/admin/members/${member._id}`, { isAdmin: newRole === 'admin' });
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      Alert.alert('Success', `Role updated to ${newRole}`);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleToggleAdmin = async (member: User) => {
    if (!isMainAdmin) return;
    if (member.isMainAdmin || (currentUserId && String(member._id) === currentUserId)) {
      Alert.alert(
        'Protected Role',
        'You cannot remove your own Main Admin role. Transfer Main Admin ownership to another active member first.'
      );
      return;
    }
    if (member.role === 'admin') {
      Alert.alert(
        'Remove Admin Role',
        `Remove admin privileges from ${member.firstName} ${member.lastName}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove Admin',
            style: 'destructive',
            onPress: () => executeToggleAdmin(member),
          },
        ]
      );
      return;
    }
    await executeToggleAdmin(member);
  };

  const handleOpenOwnershipTransfer = (member: User) => {
    if (!isMainAdmin) return;
    if (member.isMainAdmin || (currentUserId && String(member._id) === currentUserId)) return;
    if (member.isManual) {
      Alert.alert(
        'Manual Account',
        'Cannot transfer Main Admin ownership to a Manual (offline) member. Switch them to a Regular Member and elevate them to Admin first.'
      );
      return;
    }
    if (member.role !== 'admin') {
      Alert.alert(
        'Admin Role Required',
        'Promote this member to Admin first before transferring Main Admin ownership.'
      );
      return;
    }
    setTransferTarget(member);
    setTransferPassword('');
    setTransferConfirmPhrase('');
    setPostTransferRole('admin');
    setIsTransferModalVisible(true);
  };

  const handleConfirmOwnershipTransfer = async () => {
    if (!transferTarget || !isMainAdmin) return;
    if (transferConfirmPhrase.trim().toUpperCase() !== 'TRANSFER') {
      Alert.alert('Confirmation Required', 'Please type TRANSFER to confirm ownership handover.');
      return;
    }
    if (user?.authProvider !== 'google' && !transferPassword) {
      Alert.alert('Password Required', 'Please enter your current password to authorize this transfer.');
      return;
    }
    setIsTransferring(true);
    try {
      const res = await api.post(`/admin/members/${transferTarget._id}/transfer-main-admin`, {
        confirmPhrase: transferConfirmPhrase.trim(),
        password: transferPassword || undefined,
        postTransferRole,
      });
      setIsTransferModalVisible(false);
      setTransferTarget(null);
      setTransferPassword('');
      setTransferConfirmPhrase('');
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      Alert.alert(
        'Ownership Transferred',
        res.data?.message || 'Main Admin ownership transferred successfully.'
      );
    } catch (err: any) {
      Alert.alert('Transfer Failed', err.response?.data?.message || 'Failed to transfer Main Admin ownership');
    } finally {
      setIsTransferring(false);
    }
  };

  const handleViewSuretyHistory = async (targetUser: User | null) => {
    if (!targetUser) return;
    setIsSuretyHistoryVisible(true);
    setIsLoadingSurety(true);
    try {
      const res = await api.get(`/admin/members/${targetUser._id}/surety-history`);
      setMemberSuretyHistory(res.data);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to fetch surety records');
      setIsSuretyHistoryVisible(false);
    } finally {
      setIsLoadingSurety(false);
    }
  };

  const handleDeleteMember = async (member: User) => {
    if (!isMainAdmin) return;
    if (member.isMainAdmin || (currentUserId && String(member._id) === currentUserId)) {
      Alert.alert(
        'Protected Account',
        'The Main Admin account cannot be removed. Transfer Main Admin ownership to another active member first.'
      );
      return;
    }
    Alert.alert(
      'Delete Member',
      `Are you sure you want to permanently remove ${member.firstName} ${member.lastName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/admin/members/${member._id}`);
              queryClient.invalidateQueries({ queryKey: ['admin-members'] });
              Alert.alert('Success', 'Member removed');
            } catch (err: any) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to delete member');
            }
          },
        },
      ]
    );
  };

  const recordPaymentMutation = useMutation({
    mutationFn: async (data: typeof paymentData) => {
      const formData = new FormData();
      formData.append('amount', data.amount);
      formData.append('purpose', data.purpose);
      formData.append('description', data.description);
      formData.append('targetUserId', selectedUser?._id || '');

      if (data.receiptImage) {
        const uri = data.receiptImage;
        const filename = uri.split('/').pop() || 'receipt.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const rawExt = match ? match[1].toLowerCase() : 'jpeg';
        const ext = rawExt === 'jpg' ? 'jpeg' : rawExt;
        const type = `image/${ext}`;

        // @ts-ignore
        formData.append('receipt', {
          uri,
          name: filename.includes('.') ? filename : `receipt.${ext}`,
          type,
        });
      }

      return api.post('/transactions/upload-receipt', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-pending-payments'] });
      setIsRecordPaymentModalVisible(false);
      setPaymentData({ amount: '', purpose: 'deposit', description: '', receiptImage: null });
      Alert.alert('Success', 'Payment record uploaded and pending approval.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to record payment');
    },
  });

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      setPaymentData({ ...paymentData, receiptImage: result.assets[0].uri });
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera access is required to take a photo of the receipt.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      setPaymentData({ ...paymentData, receiptImage: result.assets[0].uri });
    }
  };

  const onRefresh = () => {
    if (activeTab === 'active') refetchMembers();
    else refetchPending();
  };

  const isLoading = isMembersLoading || isPendingLoading;
  const currentData = activeTab === 'active' ? membersData : pendingData;

  const handleApprovePress = (targetUser: User) => {
    setSelectedUser(targetUser);
    setIsApprovalModalVisible(true);
  };

  const confirmApproval = () => {
    if (!selectedUser) return;
    approveMutation.mutate({
      userId: selectedUser._id,
      initialDepositAmount: parseFloat(initialDeposit) || 0,
      initialLoanBalance: parseFloat(initialLoan) || 0,
    });
  };

  const handleRejectPress = (targetUser: User) => {
    Alert.alert(
      'Reject Registration',
      `Are you sure you want to reject ${targetUser.firstName} ${targetUser.lastName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.put(`/admin/registrations/${targetUser._id}/reject`);
              queryClient.invalidateQueries({ queryKey: ['admin-pending-registrations'] });
              queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
              Alert.alert('Success', 'Registration rejected');
            } catch (err: any) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to reject registration');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['left', 'right']}>
      <LinearGradient
        colors={[`${primaryColor}16`, 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 180 }}
        pointerEvents="none"
      />

      <View className="px-5 pt-4 pb-2">
        <View className="flex-row justify-between items-center mb-4">
          <View>
            <Text className="text-foreground font-bold text-xl tracking-tight">Directory</Text>
            <Text className="text-foreground/50 text-xs mt-0.5">Cooperative Registry</Text>
          </View>
          {activeTab === 'active' && (
            <ScalePressable
              onPress={() => setIsEnrollModalVisible(true)}
              className="bg-primary/15 border border-primary/25 px-3.5 py-2 rounded-xl flex-row items-center"
            >
              <MaterialCommunityIcons name="account-plus" size={16} color={primaryColor} />
              <Text className="text-primary font-semibold ml-1.5 text-xs">Enroll</Text>
            </ScalePressable>
          )}
        </View>

        <View className="flex-row bg-surface border border-border p-1 rounded-2xl mb-4">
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
              Active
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
                Pending
              </Text>
              {pendingData && pendingData.length > 0 && (
                <View className="ml-2 bg-rose-500 px-1.5 py-0.5 rounded-full">
                  <Text
                    className="text-white text-[10px] font-bold"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {pendingData.length}
                  </Text>
                </View>
              )}
            </View>
          </ScalePressable>
        </View>

        {activeTab === 'active' && (
          <Input
            placeholder="Search members..."
            value={search}
            onChangeText={setSearch}
            containerClassName="mb-2"
            autoCapitalize="none"
          />
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={primaryColor} />
        }
      >
        {currentData?.map((memberItem, idx) => {
          const isCurrentUserRow = Boolean(
            currentUserId && String(memberItem._id) === currentUserId
          );
          const isTargetMainAdmin =
            Boolean(memberItem.isMainAdmin) || (isMainAdmin && isCurrentUserRow);
          const isProtectedRow = isTargetMainAdmin || isCurrentUserRow;
          const canTransferOwnership =
            memberItem.role === 'admin' && !memberItem.isManual;

          return (
          <Animated.View
            key={memberItem._id}
            entering={
              reduceMotion ? undefined : FadeInDown.delay(Math.min(idx * 30, 180)).duration(220)
            }
          >
            <View className="bg-surface border border-border rounded-2xl p-4 mb-3">
              <ScalePressable
                onPress={() =>
                  router.push({
                    pathname: '/(admin)/member-ledger',
                    params: { userId: memberItem._id },
                  })
                }
                className="flex-row items-center mb-3.5"
              >
                <View className="w-12 h-12 bg-primary/10 rounded-xl items-center justify-center mr-3.5 border border-primary/20 overflow-hidden">
                  {memberItem.profileImageUrl ? (
                    <Image
                      source={{ uri: memberItem.profileImageUrl }}
                      className="w-full h-full"
                    />
                  ) : (
                    <MaterialCommunityIcons name="account" size={26} color={primaryColor} />
                  )}
                </View>
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center flex-wrap gap-1.5">
                    <Text className="text-foreground font-semibold text-base" numberOfLines={1}>
                      {memberItem.firstName} {memberItem.lastName}
                    </Text>
                    {isCurrentUserRow && (
                      <View className="bg-primary/15 border border-primary/25 px-1.5 py-0.5 rounded-md">
                        <Text className="text-primary text-[10px] font-bold">You</Text>
                      </View>
                    )}
                    {memberItem.isManual && (
                      <View className="bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                        <Text className="text-amber-500 text-[10px] font-semibold">Manual</Text>
                      </View>
                    )}
                  </View>
                  <Text className="text-foreground/50 text-xs mt-0.5" numberOfLines={1}>
                    {memberItem.email || memberItem.phoneNumber}
                  </Text>
                </View>
                {isTargetMainAdmin ? (
                  <View className="bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/25 flex-row items-center">
                    <MaterialCommunityIcons name="crown-outline" size={12} color="#10b981" />
                    <Text className="text-emerald-500 text-[11px] font-semibold ml-1">
                      Main Admin
                    </Text>
                  </View>
                ) : memberItem.role === 'admin' ? (
                  <View className="bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/20">
                    <Text className="text-purple-400 text-[11px] font-semibold">Admin</Text>
                  </View>
                ) : null}
              </ScalePressable>

              {activeTab === 'active' ? (
                <View className="flex-row justify-between items-center border-t border-border pt-3">
                  <View>
                    <Text className="text-foreground/50 text-xs mb-0.5">Balance</Text>
                    <Text
                      className="text-foreground font-bold text-lg"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(memberItem.accountBalance)}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    {isMainAdmin && (
                      isProtectedRow ? (
                        <View className="bg-foreground/5 px-2.5 py-2 rounded-xl border border-border flex-row items-center">
                          <MaterialCommunityIcons
                            name="lock-outline"
                            size={14}
                            color={mutedIconColor}
                          />
                          <Text className="text-foreground/50 text-[11px] font-semibold ml-1">
                            Protected
                          </Text>
                        </View>
                      ) : (
                        <>
                          <ScalePressable
                            onPress={() => handleToggleAdmin(memberItem)}
                            className="bg-purple-500/10 p-2.5 rounded-xl border border-purple-500/20"
                          >
                            <MaterialCommunityIcons
                              name="shield-account-variant"
                              size={18}
                              color="#c084fc"
                            />
                          </ScalePressable>
                          <ScalePressable
                            disabled={!canTransferOwnership}
                            onPress={() => canTransferOwnership && handleOpenOwnershipTransfer(memberItem)}
                            className={
                              canTransferOwnership
                                ? 'bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/25'
                                : 'bg-foreground/5 p-2.5 rounded-xl border border-border opacity-35'
                            }
                          >
                            <MaterialCommunityIcons
                              name="crown-outline"
                              size={18}
                              color={canTransferOwnership ? '#10b981' : mutedIconColor}
                            />
                          </ScalePressable>
                          <ScalePressable
                            onPress={() => handleDeleteMember(memberItem)}
                            className="bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20"
                          >
                            <MaterialCommunityIcons
                              name="trash-can-outline"
                              size={18}
                              color="#fb7185"
                            />
                          </ScalePressable>
                        </>
                      )
                    )}
                    <ScalePressable
                      onPress={() => {
                        setSelectedUser(memberItem);
                        setIsDetailModalVisible(true);
                      }}
                      className="bg-foreground/5 p-2.5 rounded-xl border border-border"
                    >
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={18}
                        color={mutedIconColor}
                      />
                    </ScalePressable>
                  </View>
                </View>
              ) : (
                <View className="flex-row gap-3 border-t border-border pt-3">
                  <ScalePressable
                    onPress={() => handleApprovePress(memberItem)}
                    className="flex-1 bg-primary/10 border border-primary/20 py-2.5 rounded-xl items-center"
                  >
                    <Text className="text-primary font-semibold text-sm">Approve</Text>
                  </ScalePressable>
                  <ScalePressable
                    onPress={() => handleRejectPress(memberItem)}
                    className="flex-1 bg-rose-500/10 border border-rose-500/20 py-2.5 rounded-xl items-center"
                  >
                    <Text className="text-rose-500 font-semibold text-sm">Reject</Text>
                  </ScalePressable>
                </View>
              )}
            </View>
          </Animated.View>
          );
        })}

        {currentData?.length === 0 && !isLoading && (
          <View className="py-20 items-center">
            <View className="w-14 h-14 rounded-2xl bg-surface border border-border items-center justify-center mb-3">
              <MaterialCommunityIcons
                name="account-search-outline"
                size={28}
                color={mutedIconColor}
              />
            </View>
            <Text className="text-foreground font-semibold text-base">No members found</Text>
            <Text className="text-foreground/50 text-xs mt-1">
              {activeTab === 'pending'
                ? 'No registrations awaiting approval.'
                : 'Try adjusting your search query.'}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Member Detail Modal */}
      <Modal
        visible={isDetailModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsDetailModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border max-h-[85%]">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-6" />

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="items-center mb-6">
                <View className="w-20 h-20 bg-primary/10 rounded-full items-center justify-center mb-3 border border-primary/20 overflow-hidden">
                  {selectedUser?.profileImageUrl ? (
                    <Image
                      source={{ uri: selectedUser.profileImageUrl }}
                      className="w-full h-full"
                    />
                  ) : (
                    <MaterialCommunityIcons name="account" size={44} color={primaryColor} />
                  )}
                </View>
                <Text className="text-foreground font-bold text-2xl">
                  {selectedUser?.firstName} {selectedUser?.lastName}
                </Text>
                <Text
                  className="text-foreground/50 text-xs mt-1"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {selectedUser?.memberIdentifier || 'N/A'} •{' '}
                  {selectedUser?.accountNumber || 'PENDING'}
                </Text>
              </View>

              <View className="bg-foreground/5 rounded-2xl p-5 mb-5 border border-border">
                <View className="flex-row justify-between mb-4">
                  <View>
                    <Text className="text-foreground/50 text-xs mb-0.5">Savings Balance</Text>
                    <Text
                      className="text-foreground font-bold text-xl"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatCurrency(selectedUser?.accountBalance || 0)}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-foreground/50 text-xs mb-0.5">Join Date</Text>
                    <Text
                      className="text-foreground font-semibold text-sm"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {selectedUser?.joinDate ? formatDate(selectedUser.joinDate) : 'N/A'}
                    </Text>
                  </View>
                </View>

                <View className="h-[1px] bg-border mb-4" />

                <View className="gap-3">
                  <View>
                    <Text className="text-foreground/50 text-xs mb-0.5">Email Address</Text>
                    <Text className="text-foreground font-medium text-sm">
                      {selectedUser?.email || 'N/A'}
                    </Text>
                  </View>
                  <View>
                    <Text className="text-foreground/50 text-xs mb-0.5">Phone Number</Text>
                    <Text
                      className="text-foreground font-medium text-sm"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {selectedUser?.phoneNumber || 'N/A'}
                    </Text>
                  </View>
                </View>
              </View>

              {selectedUser?.isManual && (
                <View className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl mb-5 flex-row items-center">
                  <MaterialCommunityIcons name="account-cog" size={22} color="#f59e0b" />
                  <View className="ml-3 flex-1">
                    <Text className="text-amber-500 font-semibold text-sm">Manual Account</Text>
                    <Text className="text-amber-500/75 text-xs">
                      Managed directly by the cooperative administration.
                    </Text>
                  </View>
                </View>
              )}

              <Button
                title="Record Payment"
                className="mb-3"
                onPress={() => {
                  setIsDetailModalVisible(false);
                  setIsRecordPaymentModalVisible(true);
                }}
              />

              <Button
                title="Surety History"
                variant="outline"
                className="mb-3"
                onPress={() => {
                  setIsDetailModalVisible(false);
                  handleViewSuretyHistory(selectedUser);
                }}
              />

              <Button
                title="Close Profile"
                variant="ghost"
                onPress={() => {
                  setIsDetailModalVisible(false);
                  setSelectedUser(null);
                }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Member Surety History Modal */}
      <Modal
        visible={isSuretyHistoryVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsSuretyHistoryVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border max-h-[85%]">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-6" />

            <View className="mb-5">
              <Text className="text-foreground font-bold text-xl" numberOfLines={1}>
                Surety History
              </Text>
              <Text className="text-primary text-xs font-semibold mt-0.5">
                {selectedUser?.firstName} {selectedUser?.lastName}
              </Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="mb-5">
              {isLoadingSurety ? (
                <View className="py-16 items-center justify-center">
                  <Text className="text-foreground/50 text-xs font-medium">Loading records...</Text>
                </View>
              ) : memberSuretyHistory.length === 0 ? (
                <View className="py-16 items-center justify-center bg-foreground/5 rounded-2xl border border-dashed border-border">
                  <Text className="text-foreground/50 text-xs text-center px-8">
                    No surety history records found for this member.
                  </Text>
                </View>
              ) : (
                memberSuretyHistory.map((item: any) => {
                  const isApplicant =
                    item.user?._id === selectedUser?._id || item.user === selectedUser?._id;
                  const mySuretyObj = item.sureties?.find(
                    (s: any) => s.user?._id === selectedUser?._id || s.user === selectedUser?._id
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
                      className="bg-foreground/5 rounded-2xl p-4 mb-3 border border-border"
                    >
                      <View className="flex-row justify-between items-start mb-2.5">
                        <View className="flex-row items-center gap-2">
                          <View
                            className={`px-2 py-0.5 rounded-full border ${
                              isApplicant
                                ? 'bg-blue-500/10 border-blue-500/20'
                                : 'bg-purple-500/10 border-purple-500/20'
                            }`}
                          >
                            <Text
                              className={`text-[10px] font-semibold ${
                                isApplicant ? 'text-blue-400' : 'text-purple-400'
                              }`}
                            >
                              {isApplicant ? 'Applicant' : 'Surety'}
                            </Text>
                          </View>
                          <Text
                            className="text-foreground/50 text-xs"
                            style={{ fontVariant: ['tabular-nums'] }}
                          >
                            {formatDate(item.createdAt)}
                          </Text>
                        </View>
                        <Text
                          className="text-foreground font-bold text-base"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {formatCurrency(item.amount)}
                        </Text>
                      </View>

                      <View className="mb-3">
                        {isApplicant ? (
                          <View>
                            <Text className="text-foreground/50 text-[11px] mb-0.5">
                              Their Sureties
                            </Text>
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
                            <Text className="text-foreground/50 text-[11px] mb-0.5">Applicant</Text>
                            <Text className="text-foreground font-semibold text-xs">
                              {item.user
                                ? `${item.user.firstName} ${item.user.lastName}`
                                : 'System Subject'}
                            </Text>
                          </View>
                        )}
                      </View>

                      <View className="flex-row justify-between items-center pt-2.5 border-t border-border">
                        <Text className="text-foreground/50 text-xs">Status</Text>
                        <View className="flex-row items-center gap-1.5">
                          {isApplicant ? (
                            <>
                              <MaterialCommunityIcons
                                name={
                                  approvedCount === totalCount
                                    ? 'check-circle'
                                    : hasRejected
                                    ? 'close-circle'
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
                                className="text-xs font-semibold"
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
                                    ? 'check-circle'
                                    : myStatus === 'rejected'
                                    ? 'close-circle'
                                    : 'clock-outline'
                                }
                                size={14}
                                color={getStatusColor(myStatus)}
                              />
                              <Text
                                className="text-xs font-semibold capitalize"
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
              )}
            </ScrollView>

            <Button
              title="Close Record"
              variant="outline"
              onPress={() => {
                setIsSuretyHistoryVisible(false);
                setMemberSuretyHistory([]);
                setIsDetailModalVisible(true);
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Enroll Manual Member Modal */}
      <Modal
        visible={isEnrollModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsEnrollModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/75">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-5" />

            <Text className="text-foreground font-bold text-xl mb-1">Enroll Member</Text>
            <Text className="text-foreground/55 text-xs mb-5">
              Create a manual record for a member without digital access.
            </Text>

            <ScrollView showsVerticalScrollIndicator={false} className="max-h-[60%] mb-5">
              <View className="flex-row gap-3">
                <Input
                  label="First Name"
                  containerClassName="flex-1"
                  value={newMember.firstName}
                  onChangeText={val => setNewMember({ ...newMember, firstName: val })}
                />
                <Input
                  label="Last Name"
                  containerClassName="flex-1"
                  value={newMember.lastName}
                  onChangeText={val => setNewMember({ ...newMember, lastName: val })}
                />
              </View>
              <Input
                label="Phone Number"
                keyboardType="phone-pad"
                value={newMember.phoneNumber}
                onChangeText={val => setNewMember({ ...newMember, phoneNumber: val })}
              />
              <Input
                label="Email (Optional)"
                keyboardType="email-address"
                autoCapitalize="none"
                value={newMember.email}
                onChangeText={val => setNewMember({ ...newMember, email: val })}
              />
              <View className="flex-row gap-3">
                <Input
                  label="Join Date (YYYY-MM-DD)"
                  containerClassName="flex-1"
                  value={newMember.joinDate}
                  onChangeText={val => setNewMember({ ...newMember, joinDate: val })}
                />
                <Input
                  label="Opening Balance (₦)"
                  containerClassName="flex-1"
                  keyboardType="numeric"
                  value={newMember.accountBalance}
                  onChangeText={val => setNewMember({ ...newMember, accountBalance: val })}
                />
              </View>
            </ScrollView>

            <View className="flex-row gap-3">
              <Button
                title="Cancel"
                variant="outline"
                className="flex-1"
                onPress={() => setIsEnrollModalVisible(false)}
              />
              <Button
                title="Enroll Member"
                className="flex-1"
                isLoading={enrollMutation.isPending}
                onPress={() => enrollMutation.mutate(newMember)}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        visible={isRecordPaymentModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsRecordPaymentModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/75">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-5" />

            <View className="flex-row items-center mb-5">
              <View className="w-11 h-11 bg-primary/10 rounded-xl items-center justify-center mr-3 border border-primary/20">
                <MaterialCommunityIcons name="cash-plus" size={22} color={primaryColor} />
              </View>
              <View className="flex-1">
                <Text className="text-foreground font-bold text-lg">Record Payment</Text>
                <Text className="text-foreground/50 text-xs">
                  {selectedUser?.firstName} {selectedUser?.lastName}
                </Text>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="max-h-[60%] mb-5">
              <View className="flex-row bg-foreground/5 p-1 rounded-xl mb-5">
                <ScalePressable
                  onPress={() => setPaymentData({ ...paymentData, purpose: 'deposit' })}
                  className={`flex-1 py-2.5 rounded-lg items-center ${
                    paymentData.purpose === 'deposit' ? 'bg-primary' : ''
                  }`}
                >
                  <Text
                    className={`font-semibold text-xs ${
                      paymentData.purpose === 'deposit' ? 'text-white' : 'text-foreground/60'
                    }`}
                  >
                    Savings
                  </Text>
                </ScalePressable>
                <ScalePressable
                  onPress={() => setPaymentData({ ...paymentData, purpose: 'loan_repayment' })}
                  className={`flex-1 py-2.5 rounded-lg items-center ${
                    paymentData.purpose === 'loan_repayment' ? 'bg-primary' : ''
                  }`}
                >
                  <Text
                    className={`font-semibold text-xs ${
                      paymentData.purpose === 'loan_repayment'
                        ? 'text-white'
                        : 'text-foreground/60'
                    }`}
                  >
                    Loan Repayment
                  </Text>
                </ScalePressable>
              </View>

              <Input
                label="Amount (₦)"
                placeholder="0.00"
                keyboardType="numeric"
                value={paymentData.amount}
                onChangeText={val => setPaymentData({ ...paymentData, amount: val })}
              />

              <Input
                label="Description / Note"
                placeholder="e.g. Cash received in office"
                value={paymentData.description}
                onChangeText={val => setPaymentData({ ...paymentData, description: val })}
              />

              <Text className="text-foreground/60 text-xs font-semibold mb-2.5">
                Proof of Payment
              </Text>

              {paymentData.receiptImage ? (
                <View className="relative w-full h-44 rounded-2xl overflow-hidden mb-5 border border-border">
                  <Image source={{ uri: paymentData.receiptImage }} className="w-full h-full" />
                  <ScalePressable
                    onPress={() => setPaymentData({ ...paymentData, receiptImage: null })}
                    className="absolute top-3 right-3 bg-black/65 w-9 h-9 rounded-full items-center justify-center"
                  >
                    <MaterialCommunityIcons name="close" size={18} color="white" />
                  </ScalePressable>
                </View>
              ) : (
                <View className="flex-row gap-3 mb-5">
                  <ScalePressable
                    onPress={takePhoto}
                    className="flex-1 bg-foreground/5 border border-dashed border-border p-5 rounded-2xl items-center justify-center"
                  >
                    <MaterialCommunityIcons
                      name="camera-outline"
                      size={26}
                      color={mutedIconColor}
                    />
                    <Text className="text-foreground/60 text-xs font-medium mt-2">Take Photo</Text>
                  </ScalePressable>
                  <ScalePressable
                    onPress={pickImage}
                    className="flex-1 bg-foreground/5 border border-dashed border-border p-5 rounded-2xl items-center justify-center"
                  >
                    <MaterialCommunityIcons
                      name="image-outline"
                      size={26}
                      color={mutedIconColor}
                    />
                    <Text className="text-foreground/60 text-xs font-medium mt-2">Gallery</Text>
                  </ScalePressable>
                </View>
              )}
            </ScrollView>

            <View className="flex-row gap-3">
              <Button
                title="Cancel"
                variant="outline"
                className="flex-1"
                onPress={() => setIsRecordPaymentModalVisible(false)}
              />
              <Button
                title="Record & Upload"
                className="flex-1"
                disabled={!paymentData.amount || !paymentData.receiptImage}
                isLoading={recordPaymentMutation.isPending}
                onPress={() => recordPaymentMutation.mutate(paymentData)}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Transfer Main Admin Ownership Modal */}
      <Modal
        visible={isTransferModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => !isTransferring && setIsTransferModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/70">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-5" />

            <Text className="text-foreground font-bold text-xl mb-1">
              Transfer Main Admin
            </Text>
            <Text className="text-foreground/60 text-xs mb-4">
              Hand over Main Admin authority to {transferTarget?.firstName}{' '}
              {transferTarget?.lastName}. Only the new Main Admin can transfer ownership back.
            </Text>

            <Text className="text-foreground/60 text-xs font-semibold mb-2">
              Your Role After Handover
            </Text>
            <View className="flex-row bg-foreground/5 p-1 rounded-xl mb-4">
              <ScalePressable
                onPress={() => setPostTransferRole('admin')}
                className={`flex-1 py-2.5 rounded-lg items-center ${
                  postTransferRole === 'admin' ? 'bg-primary' : ''
                }`}
              >
                <Text
                  className={`font-semibold text-xs ${
                    postTransferRole === 'admin' ? 'text-white' : 'text-foreground/60'
                  }`}
                >
                  Remain Co-Admin
                </Text>
              </ScalePressable>
              <ScalePressable
                onPress={() => setPostTransferRole('member')}
                className={`flex-1 py-2.5 rounded-lg items-center ${
                  postTransferRole === 'member' ? 'bg-primary' : ''
                }`}
              >
                <Text
                  className={`font-semibold text-xs ${
                    postTransferRole === 'member' ? 'text-white' : 'text-foreground/60'
                  }`}
                >
                  Step Down to Member
                </Text>
              </ScalePressable>
            </View>

            {user?.authProvider !== 'google' && (
              <Input
                label="Your Current Password"
                placeholder="Enter password"
                secureTextEntry
                value={transferPassword}
                onChangeText={setTransferPassword}
              />
            )}

            <Input
              label="Type TRANSFER to Confirm"
              placeholder="TRANSFER"
              autoCapitalize="characters"
              value={transferConfirmPhrase}
              onChangeText={setTransferConfirmPhrase}
            />

            <View className="flex-row gap-3 mt-4">
              <Button
                title="Cancel"
                variant="outline"
                className="flex-1"
                disabled={isTransferring}
                onPress={() => setIsTransferModalVisible(false)}
              />
              <Button
                title="Transfer"
                className="flex-1"
                isLoading={isTransferring}
                onPress={handleConfirmOwnershipTransfer}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Approval Modal */}
      <Modal
        visible={isApprovalModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsApprovalModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-5" />

            <Text className="text-foreground font-bold text-xl mb-1">Approve Registration</Text>
            <Text className="text-foreground/55 text-xs mb-5">
              Set initial balances for {selectedUser?.firstName}. These fields are usually for
              migration purposes.
            </Text>

            <Input
              label="Initial Savings Balance (₦)"
              keyboardType="numeric"
              value={initialDeposit}
              onChangeText={setInitialDeposit}
            />

            <Input
              label="Initial Loan Balance (₦)"
              keyboardType="numeric"
              value={initialLoan}
              onChangeText={setInitialLoan}
            />

            <View className="flex-row gap-3 mt-4">
              <Button
                title="Cancel"
                variant="outline"
                className="flex-1"
                onPress={() => setIsApprovalModalVisible(false)}
              />
              <Button
                title="Approve"
                className="flex-1"
                isLoading={approveMutation.isPending}
                onPress={confirmApproval}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
