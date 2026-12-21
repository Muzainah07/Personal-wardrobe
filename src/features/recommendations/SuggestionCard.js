import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { OutfitCollage, PrimaryButton, SecondaryButton } from '../../components';
import { colors, componentRadii, shadows, spacing, textStyles } from '../../theme';

/** One recommended combination, with "Save as outfit" and "Customize". */
export function SuggestionCard({ suggestion, savedOutfitId, saving, onSave, onCustomize, onOpen, compact = false }) {
  return (
    <View style={[styles.card, shadows.xs]}>
      <View style={styles.top}>
        <OutfitCollage items={suggestion.items} style={styles.collage} />
        <View style={styles.info}>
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
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  top: { flexDirection: 'row', gap: spacing.md },
  collage: { width: 104, alignSelf: 'flex-start' },
  info: { flex: 1, gap: spacing.xs },
  name: { ...textStyles.title, color: colors.text },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  reason: { ...textStyles.caption, color: colors.textSecondary, flex: 1 },
  pieces: { ...textStyles.caption, color: colors.textMuted },
  buttons: { gap: spacing.sm },
  flexButton: { flex: 1 },
});
