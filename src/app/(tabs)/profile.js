import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  LoadingIndicator,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  StatTile,
} from '../../components';
import { useAuth } from '../../features/auth/AuthContext';
import { useScreenData } from '../../hooks/useScreenData';
import { listOutfits } from '../../services/outfits';
import { listItems } from '../../services/wardrobe';
import { colors, componentRadii, radii, shadows, spacing, textStyles } from '../../theme';
import { confirmAction } from '../../utils/confirm';
import { buildDashboardStats } from '../../utils/dashboard';
import { toFriendlyError } from '../../utils/errors';

function initialsOf(name, email) {
  const source = (name || email || '?').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

export default function ProfileScreen() {
  const router = useRouter();
  const { user, userId, profile, preferences, signOut } = useAuth();
  const [error, setError] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const {
    data: wardrobeData,
    loading: wardrobeLoading,
    error: wardrobeError,
    reload: reloadWardrobe,
  } = useScreenData(async () => {
    const [items, outfits] = await Promise.all([listItems(userId), listOutfits(userId)]);
    return { items, outfits };
  }, [userId]);

  const name = profile?.display_name || '';
  const tags = preferences?.style_tags || [];
  const favoriteColors = preferences?.favorite_colors || [];
  const wardrobeStats = wardrobeData
    ? buildDashboardStats(wardrobeData.items, wardrobeData.outfits)
    : null;

  const rows = [
    {
      icon: 'person-outline',
      label: 'Edit profile',
      value: name || 'Add your name',
      onPress: () => router.push('/profile-edit'),
    },
    {
      icon: 'color-palette-outline',
      label: 'Style preferences',
      value: tags.length || favoriteColors.length ? `${tags.length} styles · ${favoriteColors.length} colours` : 'Not set',
      onPress: () => router.push('/preferences'),
    },
    {
      icon: 'sparkles-outline',
      label: 'Outfit ideas',
      value: 'Built from your closet',
      onPress: () => router.push('/recommendations'),
    },
  ];

  const logout = async () => {
    const ok = await confirmAction({
      title: 'Log out?',
      message: 'You will need to log in again to see your wardrobe.',
      confirmText: 'Log out',
    });
    if (!ok) return;
    setSigningOut(true);
    setError(null);
    try {
      await signOut();
    } catch (e) {
      setError(toFriendlyError(e));
      setSigningOut(false);
    }
  };

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      <View style={[styles.profileCard, shadows.sm]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initialsOf(name, user?.email)}</Text>
        </View>
        <View style={styles.profileMeta}>
          <Text numberOfLines={1} style={styles.profileName}>
            {name || 'Your style, your way'}
          </Text>
          <Text numberOfLines={1} style={styles.profileCaption}>
            {user?.email}
          </Text>
        </View>
        <Ionicons name="sparkles" size={20} color={colors.accent} />
      </View>

      {wardrobeData ? (
        <View style={styles.statsSection}>
          <SectionHeader title="Your wardrobe" subtitle="A snapshot of what you have built" />
          <View style={styles.statsRow}>
            <StatTile icon="shirt-outline" label="Items" value={wardrobeStats.totalItems} />
            <StatTile
              icon="layers-outline"
              label="Outfits"
              value={wardrobeStats.outfitCount}
              tint={colors.secondaryLight}
            />
            <StatTile
              icon="heart-outline"
              label="Favourites"
              value={wardrobeStats.favoriteCount}
              tint={colors.accentSoft}
            />
          </View>
        </View>
      ) : wardrobeLoading ? (
        <LoadingIndicator message="Loading wardrobe stats..." />
      ) : (
        <Banner
          type="error"
          message={wardrobeError}
          actionLabel={wardrobeError ? 'Retry' : undefined}
          onAction={wardrobeError ? reloadWardrobe : undefined}
        />
      )}

      <SectionHeader title="Account" />
      <View style={[styles.listCard, shadows.xs]}>
        {rows.map((row, index) => (
          <Pressable
            key={row.label}
            onPress={row.onPress}
            accessibilityRole="button"
            accessibilityLabel={row.label}
            style={({ pressed }) => [
              styles.row,
              index < rows.length - 1 && styles.rowBorder,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.rowLeft}>
              <Ionicons name={row.icon} size={20} color={colors.primary} />
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{row.label}</Text>
                <Text numberOfLines={1} style={styles.rowValue}>
                  {row.value}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>

      <View style={styles.privacy}>
        <Ionicons name="lock-closed-outline" size={18} color={colors.supportingDark} />
        <Text style={styles.privacyText}>
          Your items, photos and outfits are private. Only you can see them.
        </Text>
      </View>

      <Banner type="error" message={error} />

      <SecondaryButton
        title="Log out"
        variant="outlined"
        onPress={logout}
        loading={signingOut}
        icon={<Ionicons name="log-out-outline" size={18} color={colors.primary} />}
        testID="logout"
      />

      <Text style={styles.version}>Personal Wardrobe v{Constants.expoConfig?.version || '1.0.0'}</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.massive },
  header: { gap: spacing.xxs },
  title: { ...textStyles.h1, color: colors.primary },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...textStyles.title, color: colors.onSecondary },
  profileMeta: { flex: 1, gap: spacing.xxs },
  profileName: { ...textStyles.title, color: colors.text },
  profileCaption: { ...textStyles.caption, color: colors.textSecondary },
  statsSection: { gap: spacing.md },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rowPressed: { backgroundColor: colors.surfaceMuted },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  rowText: { flex: 1 },
  rowLabel: { ...textStyles.body, color: colors.text },
  rowValue: { ...textStyles.caption, color: colors.textMuted },
  privacy: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.supportingTint,
    borderRadius: componentRadii.card,
    padding: spacing.md,
  },
  privacyText: { ...textStyles.bodySmall, color: colors.supportingDark, flex: 1 },
  version: { ...textStyles.caption, color: colors.textMuted, textAlign: 'center' },
});
