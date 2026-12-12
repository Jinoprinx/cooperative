import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ScalePressable } from './ui/ScalePressable';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.16)';
}

export function LockScreen() {
  const { unlockApp, logout, user } = useAuth();
  const { primaryColor } = useTheme();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    unlockApp();
  }, []);

  const entering = reducedMotion
    ? FadeIn.duration(180)
    : FadeInDown.duration(320).easing(EASE_OUT);

  return (
    <View style={styles.container} className="bg-background">
      <LinearGradient
        colors={[withAlpha(primaryColor, '24'), 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 320 }}
        pointerEvents="none"
      />
      <SafeAreaView className="flex-1 justify-between items-center px-6 py-12">
        <Animated.View entering={entering} className="items-center mt-10">
          <View className="w-24 h-24 rounded-3xl bg-primary/10 border border-primary/25 items-center justify-center mb-6">
            <Ionicons name="shield-checkmark-outline" size={44} color={primaryColor} />
          </View>
          <Text className="text-foreground font-bold text-2xl tracking-tight mb-2">
            Secure Access
          </Text>
          <Text className="text-foreground/60 text-base">
            Welcome back, {user?.firstName || 'Member'}
          </Text>
        </Animated.View>

        <View className="w-full max-w-sm gap-3">
          <ScalePressable
            onPress={() => unlockApp()}
            className="bg-primary h-14 rounded-2xl flex-row items-center justify-center gap-2.5 shadow-lg shadow-primary/25"
          >
            <Ionicons name="finger-print" size={22} color="#ffffff" />
            <Text className="text-white font-semibold text-base">Unlock with Biometrics</Text>
          </ScalePressable>

          <ScalePressable
            onPress={() => logout()}
            className="h-12 rounded-2xl items-center justify-center"
          >
            <Text className="text-red-500 font-semibold text-sm">Switch Account / Sign Out</Text>
          </ScalePressable>
        </View>

        <Text className="text-foreground/45 text-xs">
          Your cooperative records are encrypted and protected.
        </Text>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
});
