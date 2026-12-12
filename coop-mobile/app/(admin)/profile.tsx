import React, { useEffect } from 'react';
import { View, Text, ScrollView, Image, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { useTheme } from '../../context/ThemeContext';
import { Card } from '../../components/ui/Card';
import { ScalePressable } from '../../components/ui/ScalePressable';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useUser } from '../../hooks/useUser';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { useRouter } from 'expo-router';

export default function AdminProfile() {
  const { logout, refreshUser, isMainAdmin } = useAuth();
  const { user, refetch: refetchUser } = useUser();
  const { tenant } = useTenant();
  const { primaryColor, colorScheme } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();

  const mutedIconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.45)' : 'rgba(15, 23, 42, 0.45)';
  const chevronColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.35)' : 'rgba(15, 23, 42, 0.35)';

  useEffect(() => {
    refreshUser();
  }, []);

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return api.post('/auth/profile/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      refetchUser();
      Alert.alert('Success', 'Profile photo updated successfully');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to upload profile photo');
    },
  });

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      handleUpload(result.assets[0]);
    }
  };

  const handleUpload = (asset: ImagePicker.ImagePickerAsset) => {
    const formData = new FormData();
    const uriParts = asset.uri.split('.');
    const fileType = uriParts[uriParts.length - 1];

    formData.append('profileImage', {
      uri: asset.uri,
      name: `profile.${fileType}`,
      type: `image/${fileType}`,
    } as any);

    uploadMutation.mutate(formData);
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        onPress: async () => {
          await logout();
        },
        style: 'destructive',
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <LinearGradient
        colors={[`${primaryColor}16`, 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
        pointerEvents="none"
      />

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
        {/* Profile Header */}
        <Animated.View
          entering={reduceMotion ? undefined : FadeInDown.duration(260)}
          className="items-center mb-7 mt-4"
        >
          <View className="relative">
            <View className="w-24 h-24 bg-surface border-2 border-primary/25 rounded-full items-center justify-center overflow-hidden">
              {uploadMutation.isPending ? (
                <ActivityIndicator color={primaryColor} />
              ) : user?.profileImage ? (
                <Image source={{ uri: user.profileImage }} className="w-full h-full" />
              ) : (
                <MaterialCommunityIcons name="account" size={48} color={mutedIconColor} />
              )}
            </View>
            <ScalePressable
              onPress={pickImage}
              disabled={uploadMutation.isPending}
              className="absolute bottom-0 right-0 w-9 h-9 bg-primary rounded-full items-center justify-center border-2 border-background"
            >
              <MaterialCommunityIcons name="camera" size={16} color="white" />
            </ScalePressable>
          </View>

          <Text className="text-2xl font-bold text-foreground mt-4 tracking-tight">
            {user?.firstName} {user?.lastName}
          </Text>
          <View className="mt-1.5 px-3 py-0.5 rounded-full bg-primary/10 border border-primary/20">
            <Text className="text-primary text-xs font-semibold">
              Cooperative {isMainAdmin ? 'Executive' : 'Admin'}
            </Text>
          </View>
        </Animated.View>

        {/* Navigation Actions */}
        <Animated.View
          entering={reduceMotion ? undefined : FadeInDown.delay(50).duration(260)}
          className="gap-2.5 mb-5"
        >
          {isMainAdmin && (
            <ScalePressable
              onPress={() => router.push('/settings')}
              className="bg-surface border border-border p-4 rounded-2xl flex-row items-center justify-between"
            >
              <View className="flex-row items-center">
                <View className="w-9 h-9 bg-primary/10 rounded-xl items-center justify-center mr-3">
                  <MaterialCommunityIcons name="cog-outline" size={19} color={primaryColor} />
                </View>
                <Text className="text-foreground font-semibold text-sm">Cooperative Settings</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={chevronColor} />
            </ScalePressable>
          )}

          <ScalePressable
            onPress={() => router.push('/(member)')}
            className="bg-surface border border-border p-4 rounded-2xl flex-row items-center justify-between"
          >
            <View className="flex-row items-center">
              <View className="w-9 h-9 bg-emerald-500/10 rounded-xl items-center justify-center mr-3">
                <MaterialCommunityIcons name="account-convert" size={19} color="#10b981" />
              </View>
              <Text className="text-foreground font-semibold text-sm">Switch to Member Hub</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={chevronColor} />
          </ScalePressable>

          {user?.role === 'super-admin' && (
            <ScalePressable
              onPress={() => {
                Alert.alert(
                  'Global Access',
                  'The Super Admin Console is optimized for Desktop management. Please access it at cooperatives.io/super-admin'
                );
              }}
              className="bg-amber-500/10 border border-amber-500/25 p-4 rounded-2xl flex-row items-center justify-between"
            >
              <View className="flex-row items-center">
                <View className="w-9 h-9 bg-amber-500/15 rounded-xl items-center justify-center mr-3">
                  <MaterialCommunityIcons name="crown" size={19} color="#f59e0b" />
                </View>
                <Text className="text-amber-500 font-semibold text-sm">
                  Global Platform Console
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color="#f59e0b" />
            </ScalePressable>
          )}
        </Animated.View>

        {/* Cooperative Badge */}
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(100).duration(260)}>
          <View className="bg-surface border border-border rounded-2xl p-4 mb-5 flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 mr-3">
              <View className="w-10 h-10 bg-primary/10 rounded-xl items-center justify-center mr-3">
                <MaterialCommunityIcons name="office-building" size={20} color={primaryColor} />
              </View>
              <View className="flex-1">
                <Text className="text-foreground/50 text-xs font-medium">Organization</Text>
                <Text className="text-foreground font-semibold text-base" numberOfLines={1}>
                  {tenant?.name || 'Cooperative Ltd'}
                </Text>
              </View>
            </View>
            <MaterialCommunityIcons name="shield-check" size={22} color={primaryColor} />
          </View>
        </Animated.View>

        {/* Account Info */}
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(150).duration(260)}>
          <Card title="Admin Details" className="mb-6">
            <View className="gap-4">
              {user?.memberIdentifier && (
                <View className="flex-row items-center">
                  <MaterialCommunityIcons
                    name="card-account-details-outline"
                    size={18}
                    color={mutedIconColor}
                  />
                  <View className="ml-3.5 flex-1">
                    <Text className="text-foreground/50 text-xs">Member ID</Text>
                    <Text
                      className="text-foreground font-semibold text-sm mt-0.5"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {user.memberIdentifier}
                    </Text>
                  </View>
                </View>
              )}

              <View className="flex-row items-center">
                <MaterialCommunityIcons name="identifier" size={18} color={mutedIconColor} />
                <View className="ml-3.5 flex-1">
                  <Text className="text-foreground/50 text-xs">Admin Account Number</Text>
                  <Text
                    className="text-foreground font-semibold text-sm mt-0.5"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {user?.accountNumber || 'ADM-001'}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center">
                <MaterialCommunityIcons name="email-outline" size={18} color={mutedIconColor} />
                <View className="ml-3.5 flex-1">
                  <Text className="text-foreground/50 text-xs">Official Email</Text>
                  <Text className="text-foreground font-semibold text-sm mt-0.5" numberOfLines={1}>
                    {user?.email}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center">
                <MaterialCommunityIcons name="phone-outline" size={18} color={mutedIconColor} />
                <View className="ml-3.5 flex-1">
                  <Text className="text-foreground/50 text-xs">Phone Number</Text>
                  <Text
                    className="text-foreground font-semibold text-sm mt-0.5"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {user?.phoneNumber || 'Not provided'}
                  </Text>
                </View>
              </View>
            </View>
          </Card>
        </Animated.View>

        {/* Logout Button */}
        <ScalePressable
          onPress={handleLogout}
          className="bg-red-500/10 border border-red-500/20 py-3.5 rounded-2xl items-center mb-6"
        >
          <Text className="text-red-500 font-semibold text-sm">Sign Out</Text>
        </ScalePressable>

        <Text className="text-foreground/40 text-center text-xs">
          Cooperatives Admin Platform v1.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
