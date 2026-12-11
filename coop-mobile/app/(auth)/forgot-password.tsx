import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import api from '../../lib/api';
import { useTheme } from '../../context/ThemeContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ScalePressable } from '../../components/ui/ScalePressable';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.14)';
}

export default function ForgotPassword() {
  const { primaryColor } = useTheme();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const entering = (delay = 0) =>
    reducedMotion
      ? FadeIn.duration(180).delay(delay)
      : FadeInDown.duration(320).delay(delay).easing(EASE_OUT);

  const handleResetRequest = async () => {
    if (!email) {
      Alert.alert('Required', 'Please enter your email address');
      return;
    }

    setIsLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setIsSubmitted(true);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to send reset email');
    } finally {
      setIsLoading(false);
    }
  };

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
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1 }}>
          <ScalePressable
            onPress={() => router.back()}
            className="flex-row items-center self-start mb-10 py-1.5 pr-3"
          >
            <MaterialCommunityIcons name="chevron-left" size={22} color={primaryColor} />
            <Text className="text-primary font-semibold ml-1 text-sm">Back to Login</Text>
          </ScalePressable>

          {!isSubmitted ? (
            <>
              <Animated.View entering={entering(0)} className="mb-9">
                <View className="self-start bg-primary/10 border border-primary/20 px-3 py-1 rounded-full mb-4">
                  <Text className="text-primary text-xs font-semibold">Password Recovery</Text>
                </View>
                <Text className="text-3xl font-bold text-foreground tracking-tight mb-2 leading-tight">
                  Forgot Password?
                </Text>
                <Text className="text-foreground/60 text-base leading-relaxed">
                  Enter your email address and we&apos;ll send you a link to reset your password.
                </Text>
              </Animated.View>

              <Animated.View entering={entering(60)}>
                <View className="mb-6">
                  <Input
                    label="Email Address"
                    placeholder="name@example.com"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                </View>

                <Button
                  title="Send Reset Link"
                  onPress={handleResetRequest}
                  isLoading={isLoading}
                  className="mb-8"
                />
              </Animated.View>
            </>
          ) : (
            <Animated.View entering={entering(0)} className="flex-1 justify-center items-center py-12">
              <View className="w-20 h-20 bg-emerald-500/10 rounded-2xl items-center justify-center mb-6 border border-emerald-500/20">
                <MaterialCommunityIcons name="email-check-outline" size={38} color="#10b981" />
              </View>
              <Text className="text-foreground font-bold text-2xl mb-2.5 text-center tracking-tight">
                Check Your Email
              </Text>
              <Text className="text-foreground/60 text-center px-4 leading-relaxed mb-8 text-sm">
                We&apos;ve sent a password reset link to{' '}
                <Text className="text-primary font-semibold">{email}</Text>. Follow the instructions in the email to continue.
              </Text>
              <Button
                title="Back to Login"
                variant="outline"
                onPress={() => router.replace('/(auth)/login')}
                className="w-full"
              />
            </Animated.View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
