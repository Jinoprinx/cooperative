import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, TextInput, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import api from '../../lib/api';
import { useTheme } from '../../context/ThemeContext';
import { Button } from '../../components/ui/Button';
import { ScalePressable } from '../../components/ui/ScalePressable';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.14)';
}

export default function VerifyEmail() {
  const { primaryColor } = useTheme();
  const router = useRouter();
  const { email, tenantId, warning } = useLocalSearchParams<{ email: string; tenantId?: string; warning?: string }>();
  const reducedMotion = useReducedMotion();

  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(warning || null);
  const [success, setSuccess] = useState<string | null>(null);
  const [timer, setTimer] = useState(warning ? 0 : 60);
  const { width: screenWidth } = useWindowDimensions();
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const boxWidth = Math.min(48, Math.floor((screenWidth - 48 - 24) / 6));
  const boxHeight = Math.floor(boxWidth * 1.15);
  const fontSize = boxWidth > 42 ? 22 : 18;

  useEffect(() => {
    if (!email) {
      router.replace('/(auth)/register');
    }
  }, [email]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (text: string, index: number) => {
    const digits = text.replace(/\D/g, '');
    if (!digits && text !== '') return;

    if (digits.length > 1) {
      const next = [...code];
      for (let i = 0; i < 6 && index + i < 6; i++) {
        next[index + i] = digits[i] || next[index + i];
      }
      setCode(next);
      const focusIdx = Math.min(index + digits.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const newCode = [...code];
    newCode[index] = digits;
    setCode(newCode);

    if (digits !== '' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && code[index] === '' && index > 0) {
      inputRefs.current[index - 1]?.focus();
      const newCode = [...code];
      newCode[index - 1] = '';
      setCode(newCode);
    }
  };

  const handleVerify = async () => {
    const otp = code.join('');
    if (otp.length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await api.post('/auth/verify-email', {
        email,
        code: otp,
        ...(tenantId ? { tenantId } : {}),
      });

      setSuccess(response.data?.message || 'Verification successful!');

      setTimeout(() => {
        router.replace('/(auth)/login');
      }, 2000);
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Verification failed. The code may be invalid or expired.'
      );
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;

    setIsResending(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await api.post('/auth/resend-code', {
        email,
        ...(tenantId ? { tenantId } : {}),
      });
      setSuccess(response.data?.message || 'A new verification code has been sent!');
      setTimer(60);
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to resend code. Please try again later.');
    } finally {
      setIsResending(false);
    }
  };

  const entering = (delay = 0) =>
    reducedMotion
      ? FadeIn.duration(180).delay(delay)
      : FadeInDown.duration(320).delay(delay).easing(EASE_OUT);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <LinearGradient
        colors={[withAlpha(primaryColor, '22'), 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 260 }}
        pointerEvents="none"
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1 }} bounces={false}>
          <ScalePressable
            onPress={() => router.replace('/(auth)/register')}
            className="flex-row items-center self-start mb-8 py-1.5 pr-3"
          >
            <MaterialCommunityIcons name="chevron-left" size={22} color={primaryColor} />
            <Text className="text-primary font-semibold ml-1 text-sm">Back to Registration</Text>
          </ScalePressable>

          <Animated.View entering={entering(0)} className="mb-9 items-center">
            <View className="w-16 h-16 bg-primary/10 rounded-2xl items-center justify-center mb-5 border border-primary/20">
              <MaterialCommunityIcons name="email-check-outline" size={30} color={primaryColor} />
            </View>

            <Text className="text-3xl font-bold text-foreground tracking-tight mb-2 text-center">
              Verify Email
            </Text>

            <Text className="text-foreground/60 text-sm leading-relaxed text-center">
              We&apos;ve sent a 6-digit verification code to
            </Text>
            <Text className="text-foreground font-semibold text-sm mt-0.5 text-center">
              {email}
            </Text>
          </Animated.View>

          <Animated.View entering={entering(60)}>
            <View className="flex-row justify-between mb-6">
              {code.map((digit, index) => (
                <TextInput
                  key={`digit-${index}`}
                  ref={(ref) => {
                    inputRefs.current[index] = ref;
                  }}
                  value={digit}
                  onChangeText={(text) => handleChange(text, index)}
                  onKeyPress={(e) => handleKeyPress(e, index)}
                  onFocus={() => setFocusedIndex(index)}
                  onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
                  keyboardType="number-pad"
                  maxLength={6}
                  selectionColor={primaryColor}
                  className={`bg-surface border rounded-xl text-center font-bold text-foreground ${
                    focusedIndex === index ? 'border-primary' : 'border-border/80'
                  }`}
                  style={{
                    width: boxWidth,
                    height: boxHeight,
                    fontSize,
                    textAlign: 'center',
                    fontVariant: ['tabular-nums'],
                  }}
                  selectTextOnFocus
                />
              ))}
            </View>

            {error && (
              <Animated.View
                entering={FadeIn.duration(180)}
                className="bg-red-500/10 border border-red-500/20 rounded-2xl p-3.5 mb-5"
              >
                <Text className="text-red-500 text-xs font-medium text-center">{error}</Text>
              </Animated.View>
            )}

            {success && (
              <Animated.View
                entering={FadeIn.duration(180)}
                className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-3.5 mb-5"
              >
                <Text className="text-emerald-500 text-xs font-medium text-center">{success}</Text>
              </Animated.View>
            )}

            <Button
              title="Verify Email"
              onPress={handleVerify}
              isLoading={isLoading}
              disabled={code.some((d) => !d) || isLoading}
              className="mb-8"
            />
          </Animated.View>

          <View className="items-center mt-auto pb-10">
            <Text className="text-foreground/55 text-xs mb-3">Didn&apos;t receive the code?</Text>

            <ScalePressable
              onPress={handleResend}
              disabled={timer > 0 || isResending}
              className={`py-2.5 px-5 rounded-full border border-border/80 ${
                timer > 0 ? 'bg-surface opacity-60' : 'bg-primary/10 border-primary/20'
              }`}
            >
              <Text
                className={`font-semibold text-xs ${
                  timer > 0 ? 'text-foreground/50' : 'text-primary'
                }`}
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {isResending
                  ? 'Resending...'
                  : timer > 0
                  ? `Resend Code in ${timer}s`
                  : 'Resend Code Now'}
              </Text>
            </ScalePressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
