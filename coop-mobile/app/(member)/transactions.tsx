import React, { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDashboardData } from '../../hooks/useDashboardData';
import { useTheme } from '../../context/ThemeContext';
import { usePrivacy } from '../../hooks/usePrivacy';
import {
  formatCurrency,
  formatDate,
  getTransactionColor,
  getTransactionPrefix,
  getTransactionLabel,
} from '../../lib/utils';
import { ScalePressable } from '../../components/ui/ScalePressable';

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.14)';
}

export default function Transactions() {
  usePrivacy();
  const { transactions, isLoading, refetch } = useDashboardData();
  const { primaryColor, colorScheme } = useTheme();
  const [filter, setFilter] = useState<'all' | 'deposit' | 'withdrawal' | 'loan_repayment'>('all');

  const filteredTransactions =
    filter === 'all' ? transactions : transactions.filter((t: any) => t.type === filter);

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'deposit', label: 'Deposits' },
    { id: 'withdrawal', label: 'Withdrawals' },
    { id: 'loan_repayment', label: 'Repayments' },
  ] as const;

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.4)' : 'rgba(15, 23, 42, 0.4)';

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['left', 'right']}>
      <LinearGradient
        colors={[withAlpha(primaryColor, '1E'), 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 200 }}
        pointerEvents="none"
      />

      <View className="px-5 pt-4 pb-3">
        <Text className="text-foreground/55 text-xs font-medium mb-0.5">Financial Ledger</Text>
        <Text className="text-2xl font-bold text-foreground tracking-tight mb-4">Activity</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <ScalePressable
                key={f.id}
                onPress={() => setFilter(f.id)}
                className={`mr-2.5 px-4 py-2 rounded-xl border ${
                  active ? 'bg-primary border-primary' : 'bg-surface border-border/80'
                }`}
              >
                <Text
                  className={`font-semibold text-xs ${
                    active ? 'text-white' : 'text-foreground/65'
                  }`}
                >
                  {f.label}
                </Text>
              </ScalePressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={primaryColor} />
        }
        ListEmptyComponent={
          <View className="bg-surface border border-border/80 rounded-2xl py-14 px-6 items-center">
            <MaterialCommunityIcons
              name="clipboard-text-outline"
              size={40}
              color={mutedIconColor}
            />
            <Text className="text-foreground/60 mt-3 font-semibold text-sm">
              No transactions found
            </Text>
          </View>
        }
        renderItem={({ item: tx }) => {
          const status = tx.status || 'completed';
          const statusColor =
            status === 'completed' || status === 'approved'
              ? '#10b981'
              : status === 'rejected'
              ? '#ef4444'
              : '#f59e0b';

          return (
            <View className="bg-surface border border-border/80 rounded-2xl p-4 mb-3 flex-row items-center justify-between">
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
                  <Text className="text-foreground/50 text-xs mt-0.5">
                    {getTransactionLabel(tx.type)} · {formatDate(tx.date)}
                  </Text>
                </View>
              </View>
              <View className="items-end shrink-0">
                <Text
                  className="font-semibold text-sm"
                  style={{ color: getTransactionColor(tx.type), fontVariant: ['tabular-nums'] }}
                >
                  {getTransactionPrefix(tx.type)}
                  {formatCurrency(tx.amount)}
                </Text>
                <Text
                  className="text-[11px] font-medium capitalize mt-0.5"
                  style={{ color: statusColor }}
                >
                  {status}
                </Text>
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}
