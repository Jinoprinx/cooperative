import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ExpoLinking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useAdminData } from '../../hooks/useAdminData';
import { formatCurrency } from '../../lib/utils';
import api from '../../lib/api';

export default function AdminSuspendedScreen() {
  const { isMainAdmin, logout } = useAuth();
  const { stats, refetch } = useAdminData();
  const router = useRouter();
  const [paying, setPaying] = useState(false);

  React.useEffect(() => {
    if (stats?.billing && stats.billing.subscriptionStatus !== 'suspended') {
      router.replace('/(admin)');
    }
  }, [stats?.billing?.subscriptionStatus]);

  const handlePayNow = async () => {
    try {
      setPaying(true);
      const appLink = ExpoLinking.createURL('(admin)', {
        queryParams: { payment: 'success' },
      });
      const redirectUrl = `${api.defaults.baseURL}/billing/redirect?target=${encodeURIComponent(appLink)}`;
      const res = await api.post('/billing/initialize', { redirectUrl });
      if (res.data?.checkoutUrl) {
        await Linking.openURL(res.data.checkoutUrl);
      } else {
        Alert.alert('Error', 'Could not initialize payment. Please try again.');
      }
    } catch (err: any) {
      Alert.alert('Payment Error', err.response?.data?.message || 'Failed to initialize payment.');
    } finally {
      setPaying(false);
    }
  };

  const billing = stats?.billing;
  const memberCount = billing?.memberCount ?? stats?.activeMembers ?? 0;
  const rate = billing?.memberMonthlyRate ?? 300;
  const totalDue = billing?.platformDues ?? billing?.platformBalance ?? rate * memberCount;

  return (
    <SafeAreaView className="flex-1 bg-background px-6 justify-center">
      <View className="bg-rose-500/10 border border-rose-500/30 rounded-3xl p-6 items-center">
        <View className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500/30 items-center justify-center mb-5">
          <MaterialCommunityIcons name="lock-alert" size={32} color="#f43f5e" />
        </View>

        <Text className="text-rose-500 text-[10px] font-black uppercase tracking-[0.3em] mb-2">
          Access Suspended
        </Text>
        <Text className="text-foreground text-2xl font-black text-center tracking-tight mb-2">
          Subscription Overdue
        </Text>
        <Text className="text-foreground/60 text-sm text-center leading-5 mb-6">
          Your cooperative has {memberCount} active members and your monthly service payment is overdue. Admin operations are locked until payment is completed.
        </Text>

        {billing && (
          <View className="w-full bg-surface border border-border rounded-2xl p-4 mb-6">
            <View className="flex-row justify-between mb-2">
              <Text className="text-foreground/60 text-xs">
                {formatCurrency(rate)} × {memberCount} members
              </Text>
              <Text className="text-foreground font-bold text-xs">
                {formatCurrency(rate * memberCount)}
              </Text>
            </View>
            {(billing.platformBalance ?? 0) > 0 && (
              <View className="flex-row justify-between mb-2">
                <Text className="text-foreground/60 text-xs">Outstanding Balance</Text>
                <Text className="text-amber-500 font-bold text-xs">
                  {formatCurrency(billing.platformBalance)}
                </Text>
              </View>
            )}
            <View className="flex-row justify-between pt-2 border-t border-border">
              <Text className="text-foreground/70 text-xs font-black uppercase">Total Due</Text>
              <Text className="text-rose-500 font-black text-base">{formatCurrency(totalDue)}</Text>
            </View>
          </View>
        )}

        {isMainAdmin ? (
          <TouchableOpacity
            onPress={handlePayNow}
            disabled={paying}
            className="w-full bg-primary py-4 rounded-2xl flex-row items-center justify-center mb-3"
          >
            {paying ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <MaterialCommunityIcons name="credit-card-outline" size={20} color="white" />
                <Text className="text-white font-black uppercase tracking-wider ml-2">
                  Pay Now & Restore Access
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <View className="w-full bg-amber-500/15 border border-amber-500/30 rounded-2xl p-3 mb-3">
            <Text className="text-amber-500 text-xs font-bold text-center">
              Please notify your Main Admin to complete the subscription payment.
            </Text>
          </View>
        )}

        <TouchableOpacity
          onPress={() => refetch()}
          className="w-full bg-surface border border-border py-3 rounded-2xl items-center mb-2"
        >
          <Text className="text-foreground font-bold text-xs uppercase tracking-wider">
            Refresh Status
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={logout} className="py-2">
          <Text className="text-foreground/50 text-xs font-bold uppercase tracking-wider">
            Sign Out
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
