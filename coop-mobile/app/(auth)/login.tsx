import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Link, Redirect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { useTheme } from '../../context/ThemeContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ScalePressable } from '../../components/ui/ScalePressable';
import api from '../../lib/api';

WebBrowser.maybeCompleteAuthSession();

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.14)';
}

export default function Login() {
  const { primaryColor, colorScheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login, handleGoogleAuthSuccess } = useAuth();
  const { tenant, tenantDetails, clearTenant } = useTenant();
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const [showPicker, setShowPicker] = useState(false);
  const [availableTenants, setAvailableTenants] = useState<any[]>([]);
  const [googleIdToken, setGoogleIdToken] = useState('');

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  });

  React.useEffect(() => {
    if (response?.type === 'success') {
      const { id_token } = response.params;
      handleGoogleLoginResponse(id_token);
    }
  }, [response]);

  const handleGoogleLoginResponse = async (idToken: string) => {
    setGoogleIdToken(idToken);
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/google/login', { idToken });

      if (res.data.needsSelection) {
        setAvailableTenants(res.data.tenants);
        setShowPicker(true);
      } else {
        await handleGoogleAuthSuccess(res.data.token, res.data.refreshToken, res.data.user);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Google Sign In failed');
    } finally {
      setIsLoading(false);
    }
  };

  const selectTenant = async (selectedTenantId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/google/select-tenant', {
        idToken: googleIdToken,
        tenantId: selectedTenantId,
      });
      await handleGoogleAuthSuccess(res.data.token, res.data.refreshToken, res.data.user);
      setShowPicker(false);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Tenant selection failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Redirect to tenant-select if no tenant is chosen
  if (!tenant) {
    return <Redirect href="/tenant-select" />;
  }

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const tenantId = tenantDetails ? (tenantDetails as any).id || (tenantDetails as any)._id : undefined;
      await login(email, password, tenantId);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  const entering = (delay = 0) =>
    reducedMotion
      ? FadeIn.duration(180).delay(delay)
      : FadeInDown.duration(320).delay(delay).easing(EASE_OUT);

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.5)' : 'rgba(15, 23, 42, 0.5)';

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
            onPress={() => {
              clearTenant();
              router.replace('/tenant-select');
            }}
            className="flex-row items-center self-start mb-10 py-1.5 pr-3"
          >
            <MaterialCommunityIcons name="chevron-left" size={22} color={primaryColor} />
            <Text className="text-primary font-semibold ml-1 text-sm">Change Cooperative</Text>
          </ScalePressable>

          <Animated.View entering={entering(0)} className="mb-9">
            <View className="self-start bg-primary/10 border border-primary/20 px-3 py-1 rounded-full mb-4">
              <Text className="text-primary text-xs font-semibold">
                {tenant?.name || 'Cooperative'}
              </Text>
            </View>
            <Text className="text-3xl font-bold text-foreground tracking-tight mb-2 leading-tight">
              Welcome back
            </Text>
            <Text className="text-foreground/60 text-base leading-relaxed">
              Sign in to access your savings ledger and cooperative portal.
            </Text>
          </Animated.View>

          <Animated.View entering={entering(60)} className="mb-6">
            <Input
              label="Email Address"
              placeholder="name@example.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Link href="/(auth)/forgot-password" asChild>
              <ScalePressable className="self-end py-1">
                <Text className="text-primary font-semibold text-xs">Forgot password?</Text>
              </ScalePressable>
            </Link>

            {error && (
              <Animated.View
                entering={FadeIn.duration(180)}
                className="bg-red-500/10 border border-red-500/20 rounded-2xl p-3.5 mt-3"
              >
                <Text className="text-red-500 text-xs font-medium text-center">{error}</Text>
              </Animated.View>
            )}
          </Animated.View>

          <Button
            title="Sign In"
            onPress={handleLogin}
            isLoading={isLoading && !showPicker}
            className="mb-6"
          />

          <View className="flex-row items-center mb-6">
            <View className="flex-1 h-[1px] bg-border" />
            <Text className="mx-4 text-xs font-medium text-foreground/45">or</Text>
            <View className="flex-1 h-[1px] bg-border" />
          </View>

          <Button
            title="Sign In with Google"
            variant="outline"
            onPress={() => promptAsync()}
            disabled={!request}
            className="mb-8"
          />

          <View className="flex-row justify-center items-center mt-auto pb-4">
            <Text className="text-foreground/55 text-sm">Don&apos;t have an account? </Text>
            <Link href="/(auth)/register" asChild>
              <ScalePressable className="py-1 px-1">
                <Text className="text-primary font-semibold text-sm">Join now</Text>
              </ScalePressable>
            </Link>
          </View>

          <Link href="/" asChild>
            <ScalePressable className="pb-10 pt-2 flex-row justify-center items-center">
              <Text className="text-foreground/50 font-semibold text-xs mr-1">
                Skip to Homepage
              </Text>
              <MaterialCommunityIcons name="arrow-right" size={14} color={mutedIconColor} />
            </ScalePressable>
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>

      {showPicker && (
        <Animated.View
          entering={FadeIn.duration(180)}
          className="absolute inset-0 bg-background/90 justify-center px-6 z-50"
        >
          <Animated.View
            entering={entering(0)}
            className="bg-surface border border-border/80 p-6 rounded-2xl w-full max-w-md shadow-2xl"
          >
            <Text className="text-2xl font-bold text-foreground mb-1.5 tracking-tight">
              Select Cooperative
            </Text>
            <Text className="text-sm text-foreground/60 mb-5 leading-relaxed">
              You are a member of multiple cooperatives. Choose one to continue.
            </Text>

            <View className="gap-2.5 mb-5">
              {availableTenants.map((t) => (
                <ScalePressable
                  key={t.id}
                  onPress={() => selectTenant(t.id)}
                  disabled={isLoading}
                  className="w-full p-4 rounded-2xl border border-border/80 bg-background flex-row items-center justify-between"
                >
                  <View className="flex-row items-center flex-1 mr-3">
                    <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center mr-3.5">
                      <Text className="text-primary font-bold text-base">{t.name[0]}</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>
                        {t.name}
                      </Text>
                      <Text className="text-xs text-foreground/50 mt-0.5" numberOfLines={1}>
                        {t.subdomain}.cooperatives.io
                      </Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={primaryColor} />
                </ScalePressable>
              ))}
            </View>

            <ScalePressable
              onPress={() => setShowPicker(false)}
              className="py-3.5 border border-border/80 rounded-2xl items-center"
            >
              <Text className="text-xs font-semibold text-foreground/60">Cancel</Text>
            </ScalePressable>
          </Animated.View>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}
