import { Link, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Banner, PrimaryButton, SecondaryButton, TextField } from '../../components';
import { AuthShell } from '../../features/auth/AuthShell';
import { useAuth } from '../../features/auth/AuthContext';
import { colors, spacing, textStyles } from '../../theme';
import { toFriendlyError } from '../../utils/errors';
import { validateRegistration } from '../../validation';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const router = useRouter();
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmEmailSent, setConfirmEmailSent] = useState(false);

  const submit = async () => {
    if (submitting) return;
    const result = validateRegistration({ displayName, email, password, confirmPassword });
    setErrors(result.errors);
    setFormError(null);
    if (!result.valid) return;

    setSubmitting(true);
    try {
      const { needsEmailConfirmation } = await signUp({ displayName, email, password });
      if (needsEmailConfirmation) {
        setConfirmEmailSent(true);
        setSubmitting(false);
      }
      // Otherwise a session exists and the root layout moves on to onboarding.
    } catch (error) {
      setFormError(toFriendlyError(error, 'Could not create your account.'));
      setSubmitting(false);
    }
  };

  if (confirmEmailSent) {
    return (
      <AuthShell title="Check your email" subtitle="One more step before you can log in.">
        <Banner
          type="success"
          message={`We sent a confirmation link to ${email.trim()}. Open it, then come back and log in.`}
        />
        <SecondaryButton title="Go to log in" onPress={() => router.replace('/login')} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account" subtitle="Your wardrobe stays private to you.">
      <Banner type="error" message={formError} />
      <TextField
        label="Your name"
        value={displayName}
        onChangeText={setDisplayName}
        error={errors.displayName}
        placeholder="Alex"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={60}
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        testID="register-name"
      />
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
        inputRef={emailRef}
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        testID="register-email"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        helper="At least 8 characters."
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        inputRef={passwordRef}
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        testID="register-password"
      />
      <TextField
        label="Confirm password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirmPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        inputRef={confirmRef}
        returnKeyType="go"
        onSubmitEditing={submit}
        testID="register-confirm"
      />
      <PrimaryButton title="Create account" onPress={submit} loading={submitting} testID="register-submit" />
      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <Link href="/login" style={styles.link}>
          Log in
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
