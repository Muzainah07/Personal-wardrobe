import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured } from '../../config/env';
import { clearCategoryCache } from '../../services/categories';
import { clearImageCache } from '../../services/itemImages';
import {
  fetchPreferences,
  fetchProfile,
  savePreferences,
  saveProfile,
} from '../../services/profiles';
import { getSupabase } from '../../services/supabase';
import { AppError, toFriendlyError } from '../../utils/errors';

const AuthContext = createContext(null);

/**
 * status:
 *  'unconfigured'     .env is missing / still has placeholders
 *  'loading'          restoring the saved session or loading the profile
 *  'sessionError'     the saved session could not be restored
 *  'signedOut'        show login / register
 *  'error'            signed in but the profile could not be loaded
 *  'needsOnboarding'  first run: ask for name + style preferences
 *  'ready'            show the app
 */
export async function restoreSession(auth) {
  const { data, error } = await auth.getSession();
  if (error) throw error;
  return data?.session ?? null;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [initializing, setInitializing] = useState(isSupabaseConfigured);
  const [sessionRestoreError, setSessionRestoreError] = useState(null);
  const [sessionRestoreAttempt, setSessionRestoreAttempt] = useState(0);
  const [profile, setProfile] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [profileState, setProfileState] = useState('idle'); // idle | loading | ready | error
  const [profileError, setProfileError] = useState(null);
  const [reloadCounter, setReloadCounter] = useState(0);

  const userId = session?.user?.id ?? null;

  // 1) restore the saved session and listen for sign in / sign out
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    const supabase = getSupabase();
    let active = true;
    let sessionFromAuthEvent = false;

    // Keep this callback synchronous: never await Supabase calls inside it.
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (_event === 'INITIAL_SESSION' && !nextSession) return;
      sessionFromAuthEvent = true;
      setSession(nextSession ?? null);
      setSessionRestoreError(null);
      setInitializing(false);
    });

    const restore = async () => {
      try {
        const restoredSession = await restoreSession(supabase.auth);
        if (!active || sessionFromAuthEvent) return;
        setSession(restoredSession);
        setSessionRestoreError(null);
        setInitializing(false);
      } catch (error) {
        if (!active || sessionFromAuthEvent) return;
        setSessionRestoreError(
          toFriendlyError(error, 'Could not restore your saved session. Check your connection and try again.'),
        );
        setInitializing(false);
      }
    };
    restore();

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [sessionRestoreAttempt]);

  // 2) load profile + preferences whenever the signed-in user changes
  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setPreferences(null);
      setProfileState('idle');
      setProfileError(null);
      return undefined;
    }
    let active = true;
    setProfileState('loading');
    setProfileError(null);

    Promise.all([fetchProfile(userId), fetchPreferences(userId)])
      .then(([loadedProfile, loadedPreferences]) => {
        if (!active) return;
        setProfile(loadedProfile);
        setPreferences(loadedPreferences);
        setProfileState('ready');
      })
      .catch((error) => {
        if (!active) return;
        setProfileError(toFriendlyError(error, 'Could not load your profile.'));
        setProfileState('error');
      });

    return () => {
      active = false;
    };
  }, [userId, reloadCounter]);

  let status;
  if (!isSupabaseConfigured) status = 'unconfigured';
  else if (initializing) status = 'loading';
  else if (sessionRestoreError) status = 'sessionError';
  else if (!session) status = 'signedOut';
  else if (profileState === 'error') status = 'error';
  else if (profileState !== 'ready') status = 'loading';
  else if (!profile?.onboarding_completed) status = 'needsOnboarding';
  else status = 'ready';

  const signIn = useCallback(async ({ email, password }) => {
    const { error } = await getSupabase().auth.signInWithPassword({
      email: String(email).trim(),
      password,
    });
    if (error) throw new AppError(toFriendlyError(error), { cause: error });
  }, []);

  /** Resolves { needsEmailConfirmation } - true when Supabase wants the email confirmed first. */
  const signUp = useCallback(async ({ displayName, email, password }) => {
    const { data, error } = await getSupabase().auth.signUp({
      email: String(email).trim(),
      password,
      options: { data: { display_name: String(displayName).trim() } },
    });
    if (error) throw new AppError(toFriendlyError(error), { cause: error });

    // With email confirmation on, an already-registered address returns no error and an
    // empty identities list (Supabase hides whether the account exists).
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new AppError('An account with this email already exists. Try logging in instead.');
    }
    return { needsEmailConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await getSupabase().auth.signOut();
    clearImageCache();
    clearCategoryCache();
    if (error) throw new AppError(toFriendlyError(error), { cause: error });
  }, []);

  const retryProfile = useCallback(() => setReloadCounter((n) => n + 1), []);
  const retrySessionRestore = useCallback(() => {
    setSessionRestoreError(null);
    setInitializing(true);
    setSessionRestoreAttempt((attempt) => attempt + 1);
  }, []);

  const updateProfile = useCallback(
    async (patch) => {
      if (!userId) throw new AppError('You are signed out.');
      const saved = await saveProfile(userId, patch);
      setProfile(saved);
      return saved;
    },
    [userId],
  );

  const updatePreferences = useCallback(
    async (values) => {
      if (!userId) throw new AppError('You are signed out.');
      const saved = await savePreferences(userId, values);
      setPreferences(saved);
      return saved;
    },
    [userId],
  );

  /** Saves name + preferences and marks onboarding as done in one go. */
  const completeOnboarding = useCallback(
    async ({ displayName, styleTags, favoriteColors }) => {
      if (!userId) throw new AppError('You are signed out.');
      const savedPreferences = await savePreferences(userId, {
        styleTags,
        favoriteColors,
        defaultSort: preferences?.default_sort || 'newest',
      });
      const savedProfile = await saveProfile(userId, { displayName, onboardingCompleted: true });
      setPreferences(savedPreferences);
      setProfile(savedProfile); // flips status to 'ready'
    },
    [userId, preferences],
  );

  const value = useMemo(
    () => ({
      status,
      session,
      user: session?.user ?? null,
      userId,
      profile,
      preferences,
      profileError,
      sessionRestoreError,
      signIn,
      signUp,
      signOut,
      retryProfile,
      retrySessionRestore,
      updateProfile,
      updatePreferences,
      completeOnboarding,
    }),
    [
      status,
      session,
      userId,
      profile,
      preferences,
      profileError,
      sessionRestoreError,
      signIn,
      signUp,
      signOut,
      retryProfile,
      retrySessionRestore,
      updateProfile,
      updatePreferences,
      completeOnboarding,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}
