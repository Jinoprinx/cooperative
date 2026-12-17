import React, { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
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

const fmtKobo = (kobo: number = 0) => formatCurrency(Number(kobo || 0) / 100);

export default function Transactions() {
  usePrivacy();
  const { primaryColor, colorScheme } = useTheme();
  const [activeMode, setActiveMode] = useState<'passbook' | 'activity'>('passbook');
  const [filter, setFilter] = useState<'all' | 'deposit' | 'withdrawal' | 'loan_repayment'>('all');

  const passbookQuery = useQuery({
    queryKey: ['mobile-my-passbook'],
    queryFn: async () => {
      const res = await api.get('/accounting/books/my-passbook');
      return res.data;
    },
  });

  const activityQuery = useQuery({
    queryKey: ['mobile-transactions-50'],
    queryFn: async () => {
      const res = await api.get('/transactions/history', { params: { limit: 50 } });
      return res.data?.transactions || [];
    },
  });

  const transactions = activityQuery.data || [];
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

  const passbook = passbookQuery.data;
  const summary = passbook?.summary || {};
  const legacy = passbook?.legacyFallback;
  const rows = passbook?.rows || [];

  const shareKobo = rows.length > 0 ? summary.shareCapitalKobo : legacy?.shareCapitalKobo ?? summary.shareCapitalKobo ?? 0;
  const thriftKobo = rows.length > 0 ? summary.thriftSavingsKobo : legacy?.thriftSavingsKobo ?? summary.thriftSavingsKobo ?? 0;
  const depositKobo = rows.length > 0 ? summary.voluntaryDepositKobo : legacy?.voluntaryDepositKobo ?? summary.voluntaryDepositKobo ?? 0;
  const capMobKobo = rows.length > 0 ? summary.capitalMobilizationKobo : legacy?.capitalMobilizationKobo ?? summary.capitalMobilizationKobo ?? 0;
  const loanKobo = summary.loanKobo || 0;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['left', 'right']}>
      <LinearGradient
        colors={[withAlpha(primaryColor, '1E'), 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 200 }}
        pointerEvents="none"
      />

      <View className="px-5 pt-4 pb-3">
        <Text className="text-foreground/55 text-xs font-medium mb-0.5">Personal Ledger</Text>
        <Text className="text-2xl font-bold text-foreground tracking-tight mb-3">
          Passbook &amp; Activity
        </Text>

        {/* Passbook vs Activity Mode Switcher */}
        <View className="flex-row bg-surface border border-border/80 rounded-2xl p-1 mb-3">
          {(['passbook', 'activity'] as const).map((m) => {
            const active = activeMode === m;
            return (
              <ScalePressable
                key={m}
                onPress={() => setActiveMode(m)}
                className={`flex-1 min-h-[44px] justify-center rounded-xl items-center ${active ? 'bg-primary' : ''}`}
              >
                <Text
                  className={`text-xs font-bold capitalize ${
                    active ? 'text-white' : 'text-foreground/60'
                  }`}
                >
                  {m === 'passbook' ? '1:1 Passbook' : 'Activity (50)'}
                </Text>
              </ScalePressable>
            );
          })}
        </View>

        {activeMode === 'activity' && (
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
        )}
      </View>

      {activeMode === 'passbook' ? (
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingTop: 4, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={passbookQuery.isLoading}
              onRefresh={() => passbookQuery.refetch()}
              tintColor={primaryColor}
            />
          }
        >
          {/* 4 Statutory Buckets + Loan Summary */}
          <View className="flex-row flex-wrap justify-between gap-y-3 mb-5">
            {[
              { label: 'Share Capital', val: fmtKobo(shareKobo) },
              { label: 'Thrift Savings', val: fmtKobo(thriftKobo) },
              { label: 'Voluntary Deposit', val: fmtKobo(depositKobo) },
              { label: 'Cap. Mobilization', val: fmtKobo(capMobKobo) },
              { label: 'Loan Balance', val: fmtKobo(loanKobo) },
            ].map((card) => (
              <View
                key={card.label}
                className="w-[48%] bg-surface border border-border/80 rounded-2xl p-3.5"
              >
                <Text className="text-foreground/55 text-[11px] font-medium">{card.label}</Text>
                <Text
                  className="text-foreground font-bold text-base mt-1"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {card.val}
                </Text>
              </View>
            ))}
          </View>

          {(passbook?.otherFundsSummary || []).length > 0 && (
            <View className="bg-surface border border-border/80 rounded-2xl p-4 mb-5">
              <Text className="text-foreground/60 text-xs font-bold uppercase mb-2">
                Other Society Funds
              </Text>
              {passbook.otherFundsSummary.map((f: any) => (
                <View key={f.accountCode} className="flex-row justify-between py-1">
                  <Text className="text-foreground text-xs">{f.accountName}</Text>
                  <Text
                    className="text-foreground font-semibold text-xs"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {fmtKobo(f.balanceKobo)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <Text className="text-foreground/60 text-xs font-bold uppercase mb-3">
            Passbook Ledger Entries
          </Text>

          {rows.length === 0 ? (
            <View className="bg-surface border border-border/80 rounded-2xl py-12 px-6 items-center">
              <MaterialCommunityIcons name="book-open-outline" size={36} color={mutedIconColor} />
              <Text className="text-foreground/60 mt-3 font-semibold text-sm text-center">
                No passbook journal entries yet
              </Text>
            </View>
          ) : (
            rows.map((r: any, idx: number) => (
              <View
                key={`${r.entryNumber}-${idx}`}
                className="bg-surface border border-border/80 rounded-2xl p-4 mb-3"
              >
                <View className="flex-row justify-between items-start mb-2">
                  <View className="flex-1 mr-3">
                    <Text className="text-foreground font-semibold text-sm" numberOfLines={2}>
                      {r.particular}
                    </Text>
                    <Text className="text-foreground/50 text-[11px] mt-0.5">
                      {r.refNo} · {formatDate(r.date)}
                    </Text>
                  </View>
                  <Text
                    className="text-primary font-bold text-sm"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {fmtKobo(r.totalEquityKobo)}
                  </Text>
                </View>
                <View className="flex-row flex-wrap gap-x-4 gap-y-1 pt-2 border-t border-border/50">
                  <Text className="text-[11px] text-foreground/65">
                    S/C: {fmtKobo(r.shareCapital?.balKobo)}
                  </Text>
                  <Text className="text-[11px] text-foreground/65">
                    T/S: {fmtKobo(r.thriftSavings?.balKobo)}
                  </Text>
                  <Text className="text-[11px] text-foreground/65">
                    V/D: {fmtKobo(r.voluntaryDeposit?.balKobo)}
                  </Text>
                  <Text className="text-[11px] text-foreground/65">
                    Loan: {fmtKobo(r.loan?.balKobo)}
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      ) : (
        <FlatList
          data={filteredTransactions}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={activityQuery.isLoading}
              onRefresh={() => activityQuery.refetch()}
              tintColor={primaryColor}
            />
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
      )}
    </SafeAreaView>
  );
}
