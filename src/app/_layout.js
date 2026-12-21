import { Stack, SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingIndicator } from '../components';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { ProfileErrorScreen } from '../features/auth/ProfileErrorScreen';
import { SetupRequiredScreen } from '../features/auth/SetupRequiredScreen';
import { colors } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { status } = useAuth();

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync().catch(() => {});
  }, [status]);

  const signedIn = status === 'needsOnboarding' || status === 'ready';

  let overlay = null;
  if (status === 'unconfigured') overlay = <SetupRequiredScreen />;
  else if (status === 'error' || status === 'sessionError') overlay = <ProfileErrorScreen />;
  else if (status === 'loading') overlay = <LoadingIndicator fullScreen message="Loading your wardrobe..." />;

  return (
    <View style={styles.flex}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {/* Not signed in (also shown, hidden behind the overlay, while loading) */}
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>

        {/* Signed in, first run */}
        <Stack.Protected guard={status === 'needsOnboarding'}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>

        {/* Signed in and set up */}
        <Stack.Protected guard={status === 'ready'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="item/[id]" />
          <Stack.Screen name="item/edit/[id]" />
          <Stack.Screen name="outfit/new" />
          <Stack.Screen name="outfit/[id]" />
          <Stack.Screen name="outfit/edit/[id]" />
          <Stack.Screen name="planner" />
          <Stack.Screen name="recommendations" />
          <Stack.Screen name="profile-edit" />
          <Stack.Screen name="preferences" />
        </Stack.Protected>
      </Stack>
      {overlay ? <View style={styles.overlay}>{overlay}</View> : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" backgroundColor={colors.background} />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.background },
});
