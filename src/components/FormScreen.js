import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { ScreenContainer } from './ScreenContainer';

/** Scrolling screen that moves out of the way of the keyboard (for forms). */
export function FormScreen({ children, contentContainerStyle, edges = ['top', 'left', 'right'] }) {
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenContainer scrollable edges={edges} contentContainerStyle={contentContainerStyle}>
        {children}
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
