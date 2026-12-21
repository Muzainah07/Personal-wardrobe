import { LIMITS } from '../constants/options';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email) {
  const value = String(email || '').trim();
  if (!value) return 'Enter your email address.';
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address.';
  return null;
}

export function validatePassword(password) {
  const value = String(password || '');
  if (!value) return 'Enter a password.';
  if (value.length < LIMITS.passwordMin) {
    return `Password must be at least ${LIMITS.passwordMin} characters.`;
  }
  return null;
}

export function validateDisplayName(name, { required = false } = {}) {
  const value = String(name || '').trim();
  if (!value) return required ? 'Enter your name.' : null;
  if (value.length > LIMITS.displayName) {
    return `Name must be ${LIMITS.displayName} characters or fewer.`;
  }
  return null;
}

function collect(errors) {
  const cleaned = Object.fromEntries(Object.entries(errors).filter(([, v]) => v));
  return { valid: Object.keys(cleaned).length === 0, errors: cleaned };
}

export function validateLogin({ email, password }) {
  return collect({
    email: validateEmail(email),
    password: String(password || '') ? null : 'Enter your password.',
  });
}

export function validateRegistration({ displayName, email, password, confirmPassword }) {
  return collect({
    displayName: validateDisplayName(displayName, { required: true }),
    email: validateEmail(email),
    password: validatePassword(password),
    confirmPassword:
      String(confirmPassword || '') !== String(password || '')
        ? 'Passwords do not match.'
        : null,
  });
}
