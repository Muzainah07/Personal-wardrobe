/**
 * Turns Supabase / network errors into short messages a person can act on.
 */
export class AppError extends Error {
  constructor(message, { cause, code } = {}) {
    super(message);
    this.name = 'AppError';
    this.cause = cause;
    this.code = code;
  }
}

export function toFriendlyError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error instanceof AppError) return error.message;

  const message = String(error.message || error.error_description || '');
  const lower = message.toLowerCase();
  const code = String(error.code || error.status || '');

  if (lower.includes('network request failed') || lower.includes('failed to fetch') || lower.includes('network error')) {
    return 'Cannot reach the server. Check your internet connection and try again.';
  }
  if (lower.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email first. Check your inbox for the confirmation link.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (lower.includes('password should be at least')) return 'That password is too short.';
  if (lower.includes('rate limit') || code === '429') {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (lower.includes('jwt expired') || lower.includes('refresh token')) {
    return 'Your session has expired. Please log in again.';
  }
  if (code === '23505') return 'That already exists.';
  if (code === '42501' || lower.includes('row-level security')) {
    return 'You do not have permission to do that.';
  }
  if (lower.includes('payload too large') || lower.includes('exceeded the maximum allowed size')) {
    return 'That image is too large. Try a smaller one.';
  }
  if (lower.includes('bucket not found')) {
    return 'The image storage is not set up yet. Run the storage migration in Supabase.';
  }
  if (lower.includes('relation') && lower.includes('does not exist')) {
    return 'The database is not set up yet. Run the SQL migrations in Supabase.';
  }
  if (lower.includes('could not find the table') || code === 'PGRST205') {
    return 'The database is not set up yet. Run the SQL migrations in Supabase.';
  }
  return message && message.length < 160 ? message : fallback;
}

/**
 * Unwraps a Supabase `{ data, error }` result. Throws an AppError with a
 * friendly message when `error` is set, otherwise returns `data`.
 */
export function unwrap(result, fallback) {
  if (result && result.error) {
    throw new AppError(toFriendlyError(result.error, fallback), {
      cause: result.error,
      code: result.error.code,
    });
  }
  return result ? result.data : null;
}
