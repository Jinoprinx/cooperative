import React, { useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Redirect } from 'expo-router';
import Animated, { Easing, FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ScalePressable } from '../components/ui/ScalePressable';
import { Tenant } from '../types';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export default function TenantSelect() {
  const { primaryColor } = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Tenant[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const { tenant, isLoading: isTenantLoading, setActiveTenant, searchTenants, clearTenant } = useTenant();
  const { isAuthenticated, user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const scrollViewRef = React.useRef<ScrollView>(null);
  const reducedMotion = useReducedMotion();

  if (isAuthLoading || isTenantLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color={primaryColor} />
      </View>
    );
  }

  if (isAuthenticated && tenant && user) {
    const isAdmin = user.role === 'admin' || user.role === 'super-admin';
    return <Redirect href={isAdmin ? '/(admin)' : '/(member)'} />;
  }

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsSearching(true);
    setHasSearched(false);
    setSearchError(null);
    try {
      const dbResults = await searchTenants(query);
      setResults(dbResults);

      if (dbResults.length > 0) {
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    } catch (err: any) {
      setResults([]);
      const msg = err?.message || '';
      if (msg.includes('Network error') || msg.includes('connect')) {
        setSearchError('Cannot connect to server. Please check your internet connection.');
      } else if (msg.includes('Server error')) {
        setSearchError('Server is temporarily unavailable. Please try again later.');
      } else {
        setSearchError('Something went wrong. Please try again.');
      }
    } finally {
      setIsSearching(false);
      setHasSearched(true);
    }
  };

  const handleSelect = async (selected: Tenant) => {
    await setActiveTenant({ subdomain: selected.subdomain, name: selected.name });
    router.replace('/(auth)/login');
  };

  const resultEntering = (idx: number) => {
    const delay = Math.min(idx * 50, 150);
    return reducedMotion
      ? FadeIn.duration(180).delay(delay)
      : FadeInDown.duration(280).delay(delay).easing(EASE_OUT);
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{ padding: 24, paddingTop: 20 }}
      >
        <ScalePressable
          onPress={() => router.push('/')}
          className="flex-row items-center self-start mb-8 py-1.5 pr-3"
        >
          <MaterialCommunityIcons name="chevron-left" size={22} color={primaryColor} />
          <Text className="text-primary font-semibold ml-1 text-sm">Back to Home</Text>
        </ScalePressable>

        <View className="mb-10">
          <View className="w-14 h-14 bg-primary rounded-2xl items-center justify-center mb-5 shadow-lg shadow-primary/25">
            <MaterialCommunityIcons name="office-building" size={28} color="white" />
          </View>
          <Text className="text-3xl font-bold text-foreground tracking-tight mb-3 leading-tight">
            Find your Cooperative
          </Text>
          <Text className="text-foreground/60 text-base leading-relaxed">
            Enter the name or subdomain of your society to open your portal.
          </Text>
        </View>

        <Input
          label="Cooperative Name"
          placeholder="e.g. Ogba Citizens"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />

        <Button
          title="Search"
          onPress={handleSearch}
          isLoading={isSearching}
        />

        <View className="flex-row items-center justify-center my-6 opacity-60">
          <View className="h-[1px] bg-border flex-1" />
          <Text className="text-xs font-semibold uppercase tracking-widest text-foreground/50 mx-4">OR</Text>
          <View className="h-[1px] bg-border flex-1" />
        </View>

        <ScalePressable
          onPress={async () => {
            await clearTenant();
            router.push('/(auth)/register');
          }}
          className="w-full py-4 bg-surface border border-border/80 rounded-2xl items-center justify-center mb-8"
        >
          <Text className="text-primary font-semibold text-base">Register a New Cooperative</Text>
        </ScalePressable>

        {results.length > 0 && (
          <View className="gap-3">
            <Text className="text-foreground/40 text-xs font-semibold uppercase tracking-wider mb-1">
              Search Results
            </Text>
            {results.map((item, idx) => (
              <Animated.View key={item.subdomain} entering={resultEntering(idx)}>
                <ScalePressable
                  onPress={() => handleSelect(item)}
                  className="bg-surface border border-border/80 rounded-2xl p-5 flex-row items-center justify-between shadow-sm"
                >
                  <View className="flex-row items-center flex-1 mr-3">
                    <View className="w-11 h-11 bg-primary/10 rounded-xl items-center justify-center mr-3.5">
                      <Text className="text-primary font-bold text-lg">
                        {item.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-semibold text-base" numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text className="text-foreground/45 text-xs font-medium mt-0.5" numberOfLines={1}>
                        {item.subdomain}.cooperatives.io
                      </Text>
                    </View>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={22} color={primaryColor} />
                </ScalePressable>
              </Animated.View>
            ))}
          </View>
        )}

        {searchError && (
          <View className="items-center py-8">
            <MaterialCommunityIcons name="wifi-off" size={44} color="rgba(239,68,68,0.6)" />
            <Text className="text-red-400 text-sm font-medium mt-3 text-center">
              {searchError}
            </Text>
          </View>
        )}

        {hasSearched && !searchError && results.length === 0 && (
          <View className="items-center py-8">
            <MaterialCommunityIcons name="magnify-close" size={44} color="rgba(148,163,184,0.35)" />
            <Text className="text-foreground/55 text-sm font-medium mt-3 text-center">
              No cooperatives found for &quot;{query}&quot;
            </Text>
            <Text className="text-foreground/35 text-xs mt-1 text-center">
              Try a different name or check the spelling
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
