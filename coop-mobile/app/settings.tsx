import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Alert, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ScalePressable } from '../components/ui/ScalePressable';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import api from '../lib/api';
import { useMutation } from '@tanstack/react-query';

const DEFAULT_PRIMARY = '#F59E0B';

const COLORS = [
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Emerald', value: '#10b981' },
  { name: 'Indigo', value: '#6366f1' },
  { name: 'Rose', value: '#f43f5e' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Violet', value: '#8b5cf6' },
];

export default function AdminSettings() {
  const router = useRouter();
  const { isMainAdmin, user, refreshUser } = useAuth();
  const { tenantDetails, refreshTenantDetails } = useTenant();
  const { colorScheme, toggleColorScheme, primaryColor: currentPrimary } = useTheme();
  const reduceMotion = useReducedMotion();

  const [deductAtSource, setDeductAtSource] = useState(false);
  const [selectedColor, setSelectedColor] = useState(DEFAULT_PRIMARY);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  useEffect(() => {
    if (tenantDetails) {
      setDeductAtSource(!!tenantDetails.settings?.loanRules?.deductInterestAtSource);
      setSelectedColor(tenantDetails.branding?.primaryColor || DEFAULT_PRIMARY);
    }
  }, [tenantDetails]);

  const updateTenantMutation = useMutation({
    mutationFn: async (payload: { settings?: any; branding?: any }) => {
      return api.patch('/tenants', payload);
    },
    onSuccess: () => {
      refreshTenantDetails();
      Alert.alert('Success', 'Cooperative settings updated');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update settings');
    },
  });

  const handleToggleInterest = (value: boolean) => {
    setDeductAtSource(value);
    updateTenantMutation.mutate({
      settings: {
        loanRules: {
          ...tenantDetails?.settings?.loanRules,
          deductInterestAtSource: value,
        },
      },
    });
  };

  const handleColorSelect = (color: string) => {
    setSelectedColor(color);
    updateTenantMutation.mutate({
      branding: {
        primaryColor: color,
      },
    });
  };

  const updatePinMutation = useMutation({
    mutationFn: async (newPin: string) => {
      return api.post('/admin/setup-pin', { pin: newPin });
    },
    onSuccess: () => {
      refreshUser();
      setPin('');
      setConfirmPin('');
      Alert.alert('Success', 'Security PIN updated successfully');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update PIN');
    },
  });

  const handleUpdatePin = () => {
    if (pin.length !== 4) {
      Alert.alert('Error', 'PIN must be 4 digits');
      return;
    }
    if (pin !== confirmPin) {
      Alert.alert('Error', 'PINs do not match');
      return;
    }
    updatePinMutation.mutate(pin);
  };

  if (!isMainAdmin) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center p-8">
        <View className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 items-center justify-center mb-4">
          <MaterialCommunityIcons name="lock-outline" size={26} color="#f59e0b" />
        </View>
        <Text className="text-foreground font-bold text-xl text-center">Restricted Area</Text>
        <Text className="text-foreground/50 text-xs text-center mt-1.5">
          Only the main administrator can modify cooperative settings.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <LinearGradient
        colors={[`${currentPrimary}16`, 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 180 }}
        pointerEvents="none"
      />

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <View className="mb-6">
          <ScalePressable
            onPress={() => router.back()}
            className="flex-row items-center mb-3 self-start"
          >
            <MaterialCommunityIcons name="chevron-left" size={22} color={currentPrimary} />
            <Text className="text-primary font-semibold text-sm ml-0.5">Back</Text>
          </ScalePressable>
          <Text className="text-foreground font-bold text-2xl tracking-tight">Settings</Text>
          <Text className="text-foreground/50 text-xs mt-0.5">Cooperative Configuration</Text>
        </View>

        {/* Appearance */}
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(240)}>
          <Card title="Appearance" className="mb-5">
            <View className="flex-row justify-between items-center py-1 mb-5">
              <View className="flex-1 mr-4">
                <Text className="text-foreground font-semibold text-sm">Dark Mode</Text>
                <Text className="text-foreground/50 text-xs mt-0.5">
                  Switch between dark and light themes.
                </Text>
              </View>
              <Switch
                value={colorScheme === 'dark'}
                onValueChange={toggleColorScheme}
                trackColor={{ false: '#94a3b8', true: currentPrimary }}
                thumbColor="#ffffff"
              />
            </View>

            <Text className="text-foreground/60 text-xs font-semibold mb-3">Brand Color</Text>
            <View className="flex-row flex-wrap gap-3">
              {COLORS.map(c => (
                <ScalePressable
                  key={c.value}
                  onPress={() => handleColorSelect(c.value)}
                  style={{
                    backgroundColor: c.value,
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: selectedColor === c.value ? 3 : 0,
                    borderColor:
                      colorScheme === 'dark' ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.45)',
                  }}
                >
                  {selectedColor === c.value && (
                    <MaterialCommunityIcons name="check" size={20} color="white" />
                  )}
                </ScalePressable>
              ))}
            </View>
          </Card>
        </Animated.View>

        {/* Loan Rules */}
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(50).duration(240)}>
          <Card title="Loan Configuration" className="mb-5">
            <View className="flex-row justify-between items-center py-1">
              <View className="flex-1 mr-4">
                <Text className="text-foreground font-semibold text-sm">
                  Deduct Interest at Source
                </Text>
                <Text className="text-foreground/50 text-xs mt-0.5">
                  Subtract total interest immediately upon loan disbursement.
                </Text>
              </View>
              <Switch
                value={deductAtSource}
                onValueChange={handleToggleInterest}
                trackColor={{ false: '#94a3b8', true: currentPrimary }}
                thumbColor="#ffffff"
              />
            </View>
          </Card>
        </Animated.View>

        {/* Security PIN */}
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(100).duration(240)}>
          <Card title="Security PIN" className="mb-5">
            <Text className="text-foreground/50 text-xs mb-4">
              Required to unlock financial totals on the admin dashboard.
            </Text>

            <View className="flex-row gap-3">
              <Input
                label="New 4-Digit PIN"
                placeholder="0000"
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
                containerClassName="flex-1"
                value={pin}
                onChangeText={setPin}
              />
              <Input
                label="Confirm PIN"
                placeholder="0000"
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
                containerClassName="flex-1"
                value={confirmPin}
                onChangeText={setConfirmPin}
              />
            </View>

            <Button
              title={user?.hasPin ? 'Update Security PIN' : 'Set Up Security PIN'}
              onPress={handleUpdatePin}
              isLoading={updatePinMutation.isPending}
              className="mt-2"
            />
          </Card>
        </Animated.View>

        {/* System Info */}
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(150).duration(240)}>
          <View className="bg-surface border border-border p-5 rounded-2xl mb-6">
            <View className="flex-row items-center mb-3.5">
              <MaterialCommunityIcons name="information-outline" size={18} color={currentPrimary} />
              <Text className="text-foreground font-semibold text-sm ml-2">Technical Details</Text>
            </View>
            <View className="gap-2.5">
              <View className="flex-row justify-between items-center">
                <Text className="text-foreground/50 text-xs">Subdomain</Text>
                <Text className="text-foreground text-xs font-semibold">
                  {tenantDetails?.subdomain || 'unknown'}.cooperatives.io
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="text-foreground/50 text-xs">Organization ID</Text>
                <Text
                  className="text-foreground text-xs font-semibold"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {tenantDetails?._id || 'pending'}
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="text-foreground/50 text-xs">Version</Text>
                <Text
                  className="text-foreground text-xs font-semibold"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  1.2.5
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        <Text className="text-foreground/40 text-center text-xs">Cooperatives Platform</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
