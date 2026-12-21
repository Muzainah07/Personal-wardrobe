import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../../components';
import { configProblem } from '../../config/env';
import { colors, componentRadii, radii, spacing, textStyles } from '../../theme';

/** Shown instead of the app when the Supabase settings are missing or still placeholders. */
export function SetupRequiredScreen() {
  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <View style={styles.icon}>
        <Ionicons name="settings-outline" size={32} color={colors.primary} />
      </View>
      <Text style={styles.title}>Connect Supabase to continue</Text>
      <Text style={styles.body}>{configProblem}</Text>

      <View style={styles.card}>
        <Text style={styles.step}>1. Copy the file ".env.example" to ".env" in the project folder.</Text>
        <Text style={styles.step}>
          2. Paste your Supabase project URL and publishable (anon) key into ".env".
        </Text>
        <Text style={styles.step}>3. Stop the app and run: npx expo start -c</Text>
        <Text style={styles.note}>
          Never use the "secret" or "service_role" key in this app. The README has the full guide.
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, justifyContent: 'center' },
  icon: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...textStyles.h1, color: colors.primary },
  body: { ...textStyles.body, color: colors.textSecondary },
  card: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  step: { ...textStyles.body, color: colors.text },
  note: { ...textStyles.caption, color: colors.textMuted },
});
