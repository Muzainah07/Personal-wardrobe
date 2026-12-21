import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { OutfitCollage, PrimaryButton, SecondaryButton } from '../../components';
import { colors, componentRadii, shadows, spacing, textStyles } from '../../theme';

/** One recommended combination, with "Save as outfit" and "Customize". */
export function SuggestionCard({ suggestion, savedOutfitId, saving, onSave, onCustomize, onOpen, compact = false }) {
  return (
    <View style={[styles.card, shadows.sm]}>
      <View style={styles.top}>
        <OutfitCollage items={suggestion.items} style={styles.collage} />
        <View style={styles.info}>
          {suggestion.occasionLabel ? (
            <View style={styles.occasion}>
              <Ionicons name="calendar-outline" size={14} color={colors.primary} />
              <Text style={styles.occasionText}>{suggestion.occasionLabel}</Text>
            </View>
          ) : null}
          <Text numberOfLines={2} style={styles.name}>
            {suggestion.name}
          </Text>
          {suggestion.reasons.map((reason) => (
            <View key={reason} style={styles.reasonRow}>
              <Ionicons name="checkmark-circle" size={14} color={colors.supportingDark} />
              <Text style={styles.reason}>{reason}</Text>
            </View>
          ))}
          <Text numberOfLines={2} style={styles.pieces}>
            {suggestion.items.map((item) => item.name).join(' · ')}
          </Text>
        </View>
      </View>

      {savedOutfitId ? (
        <SecondaryButton
          title="Saved — view outfit"
          variant="soft"
          icon={<Ionicons name="checkmark" size={18} color={colors.onSecondary} />}
          onPress={() => onOpen(savedOutfitId)}
        />
      ) : (
        <View style={styles.buttons}>
          <PrimaryButton
            title="Save as outfit"
            onPress={() => onSave(suggestion)}
            loading={saving}
            fullWidth={!compact}
            style={compact ? styles.flexButton : undefined}
          />
          <SecondaryButton
            title="Customize"
            variant="outlined"
            onPress={() => onCustomize(suggestion)}
            disabled={saving}
            fullWidth={!compact}
            style={compact ? styles.flexButton : undefined}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
    gap: spacing.base,
  },
  top: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  collage: { width: 108, alignSelf: 'flex-start', borderRadius: componentRadii.card },
  info: { flex: 1, gap: spacing.sm },
  occasion: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.primaryTint,
    borderRadius: componentRadii.badge,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  occasionText: { ...textStyles.caption, color: colors.primary, fontWeight: '600' },
  name: { ...textStyles.title, color: colors.text },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  reason: { ...textStyles.caption, color: colors.textSecondary, flex: 1 },
  pieces: { ...textStyles.caption, color: colors.textMuted },
  buttons: { gap: spacing.sm },
  flexButton: { flex: 1 },
});
