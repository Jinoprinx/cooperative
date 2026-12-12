import React from 'react';
import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { ScalePressable } from '../../components/ui/ScalePressable';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.14)';
}

export default function ComingSoon() {
  const router = useRouter();
  const { primaryColor } = useTheme();
  const reducedMotion = useReducedMotion();

  const entering = reducedMotion
    ? FadeIn.duration(180)
    : FadeInDown.duration(320).easing(EASE_OUT);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <LinearGradient
        colors={[withAlpha(primaryColor, '24'), 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 320 }}
        pointerEvents="none"
      />

      <View className="flex-1 items-center justify-center px-6">
        <Animated.View
          entering={entering}
          className="bg-surface border border-border/80 p-8 rounded-2xl items-center w-full max-w-sm shadow-sm"
        >
          <View className="w-16 h-16 bg-primary/10 rounded-2xl items-center justify-center mb-6 border border-primary/20">
            <MaterialCommunityIcons name="qrcode-scan" size={32} color={primaryColor} />
          </View>

          <Text className="text-foreground font-bold text-2xl text-center mb-2 tracking-tight">
            QR Payments Coming Soon
          </Text>

          <Text className="text-foreground/60 text-center text-sm mb-7 leading-relaxed">
            We&apos;re building a fast, verifiable QR payment experience for cooperative members.
          </Text>

          <ScalePressable
            onPress={() => router.back()}
            className="bg-primary py-3.5 px-6 rounded-2xl w-full items-center"
          >
            <Text className="text-white font-semibold text-sm">Go Back</Text>
          </ScalePressable>
        </Animated.View>

        <View className="mt-8 flex-row items-center gap-2">
          <View className="w-2 h-2 rounded-full bg-primary" />
          <Text className="text-foreground/50 font-medium text-xs">
            Development in progress
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
