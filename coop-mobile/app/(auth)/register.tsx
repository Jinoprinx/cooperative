import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import api from '../../lib/api';
import { useTenant } from '../../context/TenantContext';
import { useTheme } from '../../context/ThemeContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ScalePressable } from '../../components/ui/ScalePressable';

WebBrowser.maybeCompleteAuthSession();

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function withAlpha(hex: string, alphaHex: string) {
  if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return `${hex}${alphaHex}`;
  }
  return 'rgba(245, 158, 11, 0.14)';
}

export default function Register() {
  const { primaryColor } = useTheme();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    countryCode: '+234',
    coopName: '',
    subdomain: '',
    superAdminKey: '',
    referredByName: '',
    referredByPhone: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [googleIdToken, setGoogleIdToken] = useState('');
  const [googlePhone, setGooglePhone] = useState('');
  const [googleRefName, setGoogleRefName] = useState('');
  const [googleRefPhone, setGoogleRefPhone] = useState('');

  const { tenant, tenantDetails } = useTenant();
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  });

  React.useEffect(() => {
    if (response?.type === 'success') {
      const { id_token } = response.params;
      handleGoogleSuccess(id_token);
    }
  }, [response]);

  const handleGoogleSuccess = (idToken: string) => {
    setGoogleIdToken(idToken);
    setShowCompletionModal(true);
  };

  const submitGoogleSignup = async () => {
    if (!googlePhone || googlePhone.trim().length < 7) {
      setError('A valid phone number is required');
      setShowCompletionModal(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      let resolvedTenantId = tenantDetails ? ((tenantDetails as any).id || (tenantDetails as any)._id) : null;
      if (tenant && !resolvedTenantId) {
        const resolved = await api.get(`/tenants/resolve?subdomain=${encodeURIComponent(tenant.subdomain)}`);
        resolvedTenantId = resolved.data?.id || resolved.data?._id || null;
      }
      if (!resolvedTenantId) {
        setError('Could not load cooperative details. Please try again.');
        setShowCompletionModal(false);
        return;
      }
      const payload: any = {
        idToken: googleIdToken,
        tenantId: resolvedTenantId,
        phoneNumber: googlePhone,
      };
      if (googleRefName || googleRefPhone) {
        payload.referredBy = {
          name: googleRefName,
          phoneNumber: googleRefPhone,
        };
      }
      await api.post('/auth/google/register', payload);
      router.replace('/(auth)/login');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Google Sign Up failed');
      setShowCompletionModal(false);
    } finally {
      setIsLoading(false);
    }
  };

  const updateForm = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleRegister = async () => {
    const { firstName, lastName, email, password, confirmPassword, phone, coopName, subdomain, superAdminKey } = formData;

    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      setError('Please fill in all required personal fields');
      return;
    }

    if (!phone || phone.trim().length < 7) {
      setError('A valid phone number is required');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!tenant) {
      if (!coopName || !subdomain) {
        setError('Cooperative Name and Subdomain are required to create a new society.');
        return;
      }

      const subdomainRegex = /^[a-z0-9-]+$/;
      if (!subdomainRegex.test(subdomain)) {
        setError('Subdomain can only contain lowercase letters, numbers, and hyphens');
        return;
      }
    }

    setIsLoading(true);
    setError(null);
    try {
      let resolvedTenantId = tenantDetails ? ((tenantDetails as any).id || (tenantDetails as any)._id) : undefined;
      if (tenant && !resolvedTenantId) {
        const resolved = await api.get(`/tenants/resolve?subdomain=${encodeURIComponent(tenant.subdomain)}`);
        resolvedTenantId = resolved.data?.id || resolved.data?._id;
      }
      if (tenant && !resolvedTenantId) {
        setError('Could not load cooperative details. Please check your connection and try again.');
        return;
      }

      const localPhone = phone.trim().replace(/^0+/, '');
      const endpoint = tenant ? '/auth/register/member' : '/auth/register';
      const payload: any = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phoneNumber: `${formData.countryCode}${localPhone}`,
        ...(tenant && resolvedTenantId && { tenantId: resolvedTenantId }),
        ...(!tenant && { coopName, subdomain, superAdminKey }),
      };

      if (tenant && (formData.referredByName || formData.referredByPhone)) {
        payload.referredBy = {
          name: formData.referredByName,
          phoneNumber: formData.referredByPhone,
        };
      }

      const res = await api.post(endpoint, payload);
      const returnedTenantId = res.data?.tenantId || res.data?.tenant?.id || resolvedTenantId || '';
      const warningMsg = res.data?.emailSent === false ? (res.data?.warning || res.data?.message || '') : '';

      router.replace({
        pathname: '/(auth)/verify-email',
        params: {
          email: email.trim().toLowerCase(),
          ...(returnedTenantId ? { tenantId: String(returnedTenantId) } : {}),
          ...(warningMsg ? { warning: warningMsg } : {}),
        },
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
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
          {/* Top Navigation Row */}
          {tenant ? (
            <Link href="/(auth)/login" asChild>
              <ScalePressable className="flex-row items-center self-start mb-8 py-1.5 pr-3">
                <MaterialCommunityIcons name="chevron-left" size={22} color={primaryColor} />
                <Text className="text-primary font-semibold ml-1 text-sm">Back to Login</Text>
              </ScalePressable>
            </Link>
          ) : (
            <ScalePressable
              onPress={() => router.push('/')}
              className="flex-row items-center self-start mb-8 py-1.5 pr-3"
            >
              <MaterialCommunityIcons name="chevron-left" size={22} color={primaryColor} />
              <Text className="text-primary font-semibold ml-1 text-sm">Back to Home</Text>
            </ScalePressable>
          )}

          <Animated.View entering={entering(0)} className="mb-8">
            <View className="self-start bg-primary/10 border border-primary/20 px-3 py-1 rounded-full mb-4">
              <Text className="text-primary text-xs font-semibold">
                {tenant ? `Join ${tenant.name}` : 'New Cooperative'}
              </Text>
            </View>
            <Text className="text-3xl font-bold text-foreground tracking-tight mb-2 leading-tight">
              {tenant ? 'Member Registration' : 'Register Society'}
            </Text>
            <Text className="text-foreground/60 text-sm leading-relaxed">
              {tenant
                ? 'Create your account to start saving and borrowing with your cooperative.'
                : 'Fill in these details to register your cooperative and become the super admin.'}
            </Text>
          </Animated.View>

          <Animated.View entering={entering(60)}>
            {/* Conditional Cooperative Details Section */}
            {!tenant && (
              <View className="bg-surface border border-border/80 p-5 rounded-2xl mb-6">
                <View className="flex-row items-center mb-4">
                  <MaterialCommunityIcons name="domain" size={18} color={primaryColor} />
                  <Text className="text-foreground font-semibold text-sm ml-2">
                    Cooperative Details
                  </Text>
                </View>

                <Input
                  label="Cooperative Name"
                  placeholder="e.g. Coop Alpha"
                  value={formData.coopName}
                  onChangeText={(v) => updateForm('coopName', v)}
                />

                <Input
                  label="Desired Subdomain"
                  placeholder="coopa"
                  value={formData.subdomain}
                  onChangeText={(v) => updateForm('subdomain', v.toLowerCase())}
                  autoCapitalize="none"
                  containerClassName="mb-1.5"
                />
                <Text className="text-xs text-foreground/50 ml-1 mb-4">
                  Portal URL: {formData.subdomain || 'subdomain'}.cooperatives.io
                </Text>

                <Input
                  label="Super Admin Key (Optional)"
                  placeholder="Enter key if applicable"
                  value={formData.superAdminKey}
                  onChangeText={(v) => updateForm('superAdminKey', v)}
                  secureTextEntry
                  containerClassName="mb-0"
                />
              </View>
            )}

            {/* Personal Details Section */}
            <View className="mb-6">
              {!tenant && (
                <View className="flex-row items-center mb-4 pt-1">
                  <MaterialCommunityIcons name="account-outline" size={18} color={primaryColor} />
                  <Text className="text-foreground font-semibold text-sm ml-2">Admin Details</Text>
                </View>
              )}

              <View className="flex-row">
                <Input
                  label="First Name"
                  placeholder="John"
                  value={formData.firstName}
                  onChangeText={(v) => updateForm('firstName', v)}
                  containerClassName="flex-1"
                />
                <View className="w-3" />
                <Input
                  label="Last Name"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChangeText={(v) => updateForm('lastName', v)}
                  containerClassName="flex-1"
                />
              </View>

              <Input
                label="Email Address"
                placeholder="name@example.com"
                value={formData.email}
                onChangeText={(v) => updateForm('email', v)}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <View className="mb-4">
                <Text className="text-foreground/70 text-xs font-semibold mb-1.5">
                  Phone Number
                </Text>
                <View className="flex-row">
                  <ScalePressable
                    onPress={() => {
                      Alert.alert(
                        'Select Country Code',
                        'Choose your country code',
                        [
                          { text: '🇳🇬 Nigeria (+234)', onPress: () => updateForm('countryCode', '+234') },
                          { text: '🇺🇸 USA (+1)', onPress: () => updateForm('countryCode', '+1') },
                          { text: '🇬🇧 UK (+44)', onPress: () => updateForm('countryCode', '+44') },
                          { text: '🇬🇭 Ghana (+233)', onPress: () => updateForm('countryCode', '+233') },
                          { text: '🇰🇪 Kenya (+254)', onPress: () => updateForm('countryCode', '+254') },
                          { text: '🇿🇦 South Africa (+27)', onPress: () => updateForm('countryCode', '+27') },
                          { text: 'Cancel', style: 'cancel' },
                        ]
                      );
                    }}
                    className="bg-surface border border-border/80 rounded-2xl px-4 h-14 justify-center items-center mr-3 min-w-[78px]"
                  >
                    <Text className="text-foreground text-base font-semibold">
                      {formData.countryCode}
                    </Text>
                  </ScalePressable>
                  <Input
                    placeholder="803 123 4567"
                    value={formData.phone}
                    onChangeText={(v) => updateForm('phone', v)}
                    keyboardType="phone-pad"
                    containerClassName="flex-1 mb-0"
                  />
                </View>
              </View>

              <Input
                label="Password"
                placeholder="Min. 8 characters"
                value={formData.password}
                onChangeText={(v) => updateForm('password', v)}
                secureTextEntry
              />

              <Input
                label="Confirm Password"
                placeholder="Repeat password"
                value={formData.confirmPassword}
                onChangeText={(v) => updateForm('confirmPassword', v)}
                secureTextEntry
              />

              {tenant && (
                <View className="mt-2 pt-5 border-t border-border/60">
                  <View className="flex-row items-center mb-4">
                    <MaterialCommunityIcons name="account-group-outline" size={18} color={primaryColor} />
                    <Text className="text-foreground font-semibold text-sm ml-2">
                      Referral (Optional)
                    </Text>
                  </View>

                  <Input
                    label="Referrer Name"
                    placeholder="Full name"
                    value={formData.referredByName}
                    onChangeText={(v) => updateForm('referredByName', v)}
                  />

                  <Input
                    label="Referrer Phone"
                    placeholder="Phone number"
                    value={formData.referredByPhone}
                    onChangeText={(v) => updateForm('referredByPhone', v)}
                    keyboardType="phone-pad"
                  />
                </View>
              )}

              {error && (
                <Animated.View
                  entering={FadeIn.duration(180)}
                  className="bg-red-500/10 border border-red-500/20 rounded-2xl p-3.5 mt-1"
                >
                  <Text className="text-red-500 text-xs font-medium text-center">{error}</Text>
                </Animated.View>
              )}
            </View>

            <Button
              title={tenant ? 'Create Member Account' : 'Register Cooperative'}
              onPress={handleRegister}
              isLoading={isLoading && !showCompletionModal}
              className={tenant ? 'mb-6' : 'mb-12'}
            />

            {tenant && (
              <>
                <View className="flex-row items-center mb-6">
                  <View className="flex-1 h-[1px] bg-border" />
                  <Text className="mx-4 text-xs font-medium text-foreground/45">or</Text>
                  <View className="flex-1 h-[1px] bg-border" />
                </View>

                <Button
                  title="Sign Up with Google"
                  variant="outline"
                  onPress={() => promptAsync()}
                  disabled={!request}
                  className="mb-12"
                />
              </>
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {showCompletionModal && (
        <Animated.View
          entering={FadeIn.duration(180)}
          className="absolute inset-0 bg-background/90 justify-center px-6 z-50"
        >
          <Animated.View
            entering={entering(0)}
            className="bg-surface border border-border/80 p-6 rounded-2xl w-full max-w-md shadow-2xl"
          >
            <Text className="text-2xl font-bold text-foreground mb-1.5 tracking-tight">
              Complete Profile
            </Text>
            <Text className="text-sm text-foreground/60 mb-5 leading-relaxed">
              Just one more step to finish your cooperative account.
            </Text>

            <View className="mb-5">
              <Input
                label="Phone Number"
                placeholder="803 123 4567"
                value={googlePhone}
                onChangeText={setGooglePhone}
                keyboardType="phone-pad"
              />
              <Input
                label="Referred By Name (Optional)"
                placeholder="Name"
                value={googleRefName}
                onChangeText={setGoogleRefName}
              />
              <Input
                label="Referred By Phone (Optional)"
                placeholder="Phone number"
                value={googleRefPhone}
                onChangeText={setGoogleRefPhone}
                keyboardType="phone-pad"
                containerClassName="mb-0"
              />
            </View>

            <View className="flex-row gap-3">
              <ScalePressable
                onPress={() => setShowCompletionModal(false)}
                className="flex-1 py-3.5 border border-border/80 rounded-2xl items-center"
              >
                <Text className="text-xs font-semibold text-foreground/70">Cancel</Text>
              </ScalePressable>
              <ScalePressable
                onPress={submitGoogleSignup}
                disabled={isLoading}
                className="flex-1 py-3.5 bg-primary rounded-2xl items-center"
              >
                <Text className="text-xs font-semibold text-white">Complete</Text>
              </ScalePressable>
            </View>
          </Animated.View>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}
