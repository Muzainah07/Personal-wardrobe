import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ITEM_COLORS } from '../constants/colors';
import { colors, radii, spacing, textStyles } from '../theme';

/**
 * Colour swatches. Single-select by default; pass `multiple` with an array value
 * (and `max`) to pick several.
 */
export function ColorPicker({ value, onChange, multiple = false, max, allowClear = true }) {
  const selected = multiple ? value || [] : value ? [value] : [];
  const isSelected = (name) => selected.some((c) => c.toLowerCase() === name.toLowerCase());

  const toggle = (name) => {
    if (multiple) {
      if (isSelected(name)) onChange(selected.filter((c) => c.toLowerCase() !== name.toLowerCase()));
      else if (!max || selected.length < max) onChange([...selected, name]);
    } else if (isSelected(name) && allowClear) {
      onChange(null);
    } else {
      onChange(name);
    }
  };

  return (
    <View style={styles.grid}>
      {ITEM_COLORS.map((color) => {
        const active = isSelected(color.name);
        return (
          <Pressable
            key={color.name}
            onPress={() => toggle(color.name)}
            accessibilityRole="button"
            accessibilityLabel={`${color.name}${active ? ', selected' : ''}`}
            accessibilityState={{ selected: active }}
            style={styles.cell}
          >
            <View style={[styles.ring, active && styles.ringActive]}>
              {color.hex ? (
                <View style={[styles.swatch, { backgroundColor: color.hex }]}>
                  {active ? (
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={color.group === 'neutral' && color.name !== 'Black' && color.name !== 'Denim' ? colors.primary : colors.onPrimary}
                    />
                  ) : null}
                </View>
              ) : (
                <View style={[styles.swatch, styles.multi]}>
                  <Ionicons name={active ? 'checkmark' : 'color-palette-outline'} size={18} color={colors.primary} />
                </View>
              )}
            </View>
            <Text numberOfLines={1} style={[styles.name, active && styles.nameActive]}>
              {color.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cell: { width: 64, alignItems: 'center', gap: spacing.xs },
  ring: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ringActive: { borderColor: colors.primary },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  multi: { backgroundColor: colors.secondaryLight },
  name: { ...textStyles.caption, color: colors.textSecondary },
  nameActive: { color: colors.primary, fontWeight: '600' },
});
