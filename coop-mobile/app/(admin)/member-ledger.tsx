import React, { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, Image, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import api from '../../lib/api';
import { User, Transaction } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ScalePressable } from '../../components/ui/ScalePressable';
import { useTheme } from '../../context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';

export default function MemberLedger() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const { primaryColor, colorScheme } = useTheme();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.4)' : 'rgba(15, 23, 42, 0.4)';

  const [startDate] = useState('');
  const [endDate] = useState('');
  const [isRecordPaymentModalVisible, setIsRecordPaymentModalVisible] = useState(false);
  const [paymentData, setPaymentData] = useState({
    amount: '',
    purpose: 'deposit' as 'deposit' | 'loan_repayment',
    description: '',
    receiptImage: null as string | null,
  });

  const { data: member, isLoading: isMemberLoading } = useQuery({
    queryKey: ['member-detail', userId],
    queryFn: async () => {
      const res = await api.get(`/admin/members/${userId}`);
      return res.data.member as User;
    },
  });

  const { data: ledgerData, isLoading: isLedgerLoading, refetch } = useQuery({
    queryKey: ['member-ledger', userId, startDate, endDate],
    queryFn: async () => {
      const params: any = { limit: 100 };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const res = await api.get(`/admin/members/${userId}/payment-ledger`, { params });
      return res.data.paymentRecords as Transaction[];
    },
  });

  const recordPaymentMutation = useMutation({
    mutationFn: async (data: typeof paymentData) => {
      const formData = new FormData();
      formData.append('amount', data.amount);
      formData.append('purpose', data.purpose);
      formData.append('description', data.description);
      formData.append('targetUserId', userId || '');

      if (data.receiptImage) {
        const uri = data.receiptImage;
        // Extract filename from URI; for Android content:// URIs the path may not
        // have an extension, so fall back to 'receipt.jpg'.
        const filename = uri.split('/').pop() || 'receipt.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const rawExt = match ? match[1].toLowerCase() : 'jpeg';
        // Normalise jpg → jpeg; Cloudinary and multer require the canonical MIME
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
      queryClient.invalidateQueries({ queryKey: ['member-ledger', userId] });
      queryClient.invalidateQueries({ queryKey: ['member-detail', userId] });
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
      Alert.alert('Permission Denied', 'Camera access is required.');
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

  const isLoading = isMemberLoading || isLedgerLoading;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['left', 'right', 'bottom']}>
      <LinearGradient
        colors={[`${primaryColor}16`, 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 180 }}
        pointerEvents="none"
      />

      {/* Header */}
      <View className="px-5 pt-4 pb-4 border-b border-border bg-surface">
        <ScalePressable
          onPress={() => router.back()}
          className="flex-row items-center mb-3 self-start"
        >
          <MaterialCommunityIcons name="chevron-left" size={22} color={primaryColor} />
          <Text className="text-primary font-semibold text-sm ml-0.5">Back to Directory</Text>
        </ScalePressable>

        <View className="flex-row justify-between items-center mb-4">
          <View className="flex-1 mr-3">
            <Text className="text-foreground font-bold text-xl" numberOfLines={1}>
              {member?.firstName} {member?.lastName}
            </Text>
            <Text
              className="text-foreground/50 text-xs mt-0.5"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {member?.memberIdentifier || 'N/A'} • {member?.accountNumber} •{' '}
              {member?.isManual ? 'Manual' : 'Self-Managed'}
            </Text>
          </View>
          <View className="bg-emerald-500/10 px-3.5 py-2 rounded-xl border border-emerald-500/20 items-end">
            <Text
              className="text-emerald-500 font-bold text-base"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatCurrency(member?.accountBalance || 0)}
            </Text>
            <Text className="text-emerald-500/75 text-[10px] font-medium">Savings</Text>
          </View>
        </View>

        <ScalePressable
          onPress={() => setIsRecordPaymentModalVisible(true)}
          className="bg-primary py-3.5 rounded-xl flex-row items-center justify-center"
        >
          <MaterialCommunityIcons name="cloud-upload-outline" size={18} color="white" />
          <Text className="text-white font-semibold text-sm ml-2">Upload Member Receipt</Text>
        </ScalePressable>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={primaryColor} />
        }
      >
        <Text className="text-foreground font-semibold text-base mb-3">Transaction History</Text>

        {ledgerData?.map((record, idx) => (
          <Animated.View
            key={record._id}
            entering={
              reduceMotion ? undefined : FadeInDown.delay(Math.min(idx * 35, 210)).duration(220)
            }
          >
            <View className="bg-surface border border-border rounded-2xl p-4 mb-3">
              <View className="flex-row justify-between items-start mb-2">
                <View>
                  <Text
                    className="text-foreground font-semibold text-sm"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatDate(record.date)}
                  </Text>
                  <Text className="text-foreground/50 text-xs capitalize mt-0.5">
                    {record.type.replace('_', ' ')}
                  </Text>
                </View>
                <View className="items-end">
                  <Text
                    className="text-emerald-500 font-bold text-lg"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatCurrency(record.amount)}
                  </Text>
                  <View
                    className={`px-2 py-0.5 rounded-full mt-1 border ${
                      record.status === 'completed'
                        ? 'bg-emerald-500/10 border-emerald-500/20'
                        : record.status === 'pending'
                        ? 'bg-amber-500/10 border-amber-500/20'
                        : 'bg-rose-500/10 border-rose-500/20'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-semibold capitalize ${
                        record.status === 'completed'
                          ? 'text-emerald-500'
                          : record.status === 'pending'
                          ? 'text-amber-500'
                          : 'text-rose-500'
                      }`}
                    >
                      {record.status}
                    </Text>
                  </View>
                </View>
              </View>
              {!!record.description && (
                <Text className="text-foreground/60 text-xs mt-1">{record.description}</Text>
              )}
            </View>
          </Animated.View>
        ))}

        {ledgerData?.length === 0 && !isLoading && (
          <View className="py-20 items-center">
            <View className="w-14 h-14 rounded-2xl bg-surface border border-border items-center justify-center mb-3">
              <MaterialCommunityIcons name="book-open-variant" size={28} color={mutedIconColor} />
            </View>
            <Text className="text-foreground font-semibold text-base">No records found</Text>
            <Text className="text-foreground/50 text-xs mt-1">
              Upload a receipt above to record a payment for this member.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Record Payment Modal */}
      <Modal
        visible={isRecordPaymentModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsRecordPaymentModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/75">
          <View className="bg-surface rounded-t-3xl p-6 pb-10 border-t border-border max-h-[90%]">
            <View className="w-10 h-1 bg-foreground/20 rounded-full self-center mb-5" />

            <View className="flex-row items-center mb-5">
              <View className="w-11 h-11 bg-primary/10 rounded-xl items-center justify-center mr-3 border border-primary/20">
                <MaterialCommunityIcons name="cash-plus" size={22} color={primaryColor} />
              </View>
              <View className="flex-1">
                <Text className="text-foreground font-bold text-lg">Record Payment</Text>
                <Text className="text-foreground/50 text-xs">
                  For {member?.firstName} {member?.lastName}
                </Text>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="max-h-[65%] mb-5">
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
                      paymentData.purpose === 'loan_repayment' ? 'text-white' : 'text-foreground/60'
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
                <View className="relative w-full h-48 rounded-2xl overflow-hidden mb-5 border border-border">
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
                title="Submit Receipt"
                className="flex-1"
                disabled={!paymentData.amount || !paymentData.receiptImage}
                isLoading={recordPaymentMutation.isPending}
                onPress={() => recordPaymentMutation.mutate(paymentData)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
