import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Banner, PrimaryButton, TextField } from '../../components';
import { AuthShell } from '../../features/auth/AuthShell';
import { useAuth } from '../../features/auth/AuthContext';
import { colors, spacing, textStyles } from '../../theme';
import { toFriendlyError } from '../../utils/errors';
import { validateLogin } from '../../validation';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const passwordRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (submitting) return;
    const result = validateLogin({ email, password });
    setErrors(result.errors);
    setFormError(null);
    if (!result.valid) return;

    setSubmitting(true);
    try {
      await signIn({ email, password });
      // The root layout switches to the app as soon as the session is active.
    } catch (error) {
      setFormError(toFriendlyError(error, 'Could not log in.'));
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to open your wardrobe.">
      <Banner type="error" message={formError} />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        testID="login-email"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        placeholder="Your password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password"
        textContentType="password"
        returnKeyType="go"
        inputRef={passwordRef}
        onSubmitEditing={submit}
        testID="login-password"
      />
      <PrimaryButton title="Log in" onPress={submit} loading={submitting} testID="login-submit" />
      <View style={styles.footer}>
        <Text style={styles.footerText}>New here? </Text>
        <Link href="/register" style={styles.link}>
          Create an account
        </Link>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
  footerText: { ...textStyles.body, color: colors.textSecondary },
  link: { ...textStyles.body, color: colors.textLink, fontWeight: '600', marginTop: spacing.xxs },
});
