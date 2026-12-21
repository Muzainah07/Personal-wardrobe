import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, componentRadii, spacing, textStyles } from '../theme';

/**
 * Labelled text input with inline error text, optional helper text,
 * character counter and a show/hide toggle for passwords.
 */
export function TextField({
  label,
  value,
  onChangeText,
  error,
  helper,
  placeholder,
  secureTextEntry = false,
  multiline = false,
  maxLength,
  showCounter = false,
  editable = true,
  inputRef,
  style,
  inputStyle,
  testID,
  ...rest
}) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const isPassword = secureTextEntry;

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          focused && styles.focused,
          Boolean(error) && styles.errorField,
          !editable && styles.disabled,
          multiline && styles.multilineField,
        ]}
      >
        <TextInput
          ref={inputRef}
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword && hidden}
          multiline={multiline}
          maxLength={maxLength}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          style={[styles.input, multiline && styles.multilineInput, inputStyle]}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((current) => !current)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.footerRow}>
        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : helper ? (
          <Text style={styles.helper}>{helper}</Text>
        ) : (
          <View />
        )}
        {showCounter && maxLength ? (
          <Text style={styles.counter}>
            {String(value || '').length}/{maxLength}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { ...textStyles.label, color: colors.text },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: componentRadii.input,
    paddingHorizontal: spacing.base,
    minHeight: 48,
    gap: spacing.sm,
  },
  multilineField: { alignItems: 'flex-start', paddingVertical: spacing.sm },
  focused: { borderColor: colors.borderFocus },
  errorField: { borderColor: colors.error },
  disabled: { backgroundColor: colors.surfaceMuted },
  input: {
    flex: 1,
    ...textStyles.body,
    color: colors.text,
    paddingVertical: spacing.sm,
    ...Platform.select({ web: { outlineStyle: 'none' }, default: {} }),
  },
  multilineInput: { minHeight: 88, textAlignVertical: 'top' },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  error: { ...textStyles.caption, color: colors.error, flex: 1 },
  helper: { ...textStyles.caption, color: colors.textMuted, flex: 1 },
  counter: { ...textStyles.caption, color: colors.textMuted },
});
