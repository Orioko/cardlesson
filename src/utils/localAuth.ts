import { ApiError } from '../../shared/api/client';
import { apiRequest } from '../api/client';
import {
  USER_CHANGE_EVENT,
  dispatchUserChange,
  getCurrentUser,
  getSavedAccounts,
  getUserId,
  removeAccount,
  saveAccount,
  setCurrentUser,
  type LocalUser,
} from '../api/session';
import { applyUserSettingsForCurrentUser } from './applyUserSettings';
import { migrateLegacyData } from './legacyMigration';

export type { LocalUser };
export { getCurrentUser, getUserId };

interface AuthResponse {
  token: string;
  user: LocalUser;
}

const toError = (error: unknown, fallback: string): Error =>
  error instanceof Error ? error : new Error(fallback);

// Signing in stores the token and moves data of the old serverless version to the server.
const startSession = async ({ token, user }: AuthResponse): Promise<LocalUser> => {
  saveAccount(user, token);
  setCurrentUser(user);
  await migrateLegacyData(user);
  await applyUserSettingsForCurrentUser();
  dispatchUserChange(user);
  return user;
};

export const login = async (email: string, password: string): Promise<LocalUser> => {
  try {
    const resp = await apiRequest<AuthResponse>(
      'POST',
      '/api/auth/login',
      { email, password },
      { auth: false }
    );
    return await startSession(resp);
  } catch (error) {
    console.error('Failed to sign in:', error);
    throw toError(error, 'Ошибка входа');
  }
};

export const register = async (email: string, password: string): Promise<LocalUser> => {
  try {
    const resp = await apiRequest<AuthResponse>(
      'POST',
      '/api/auth/register',
      { email, password },
      { auth: false }
    );
    return await startSession(resp);
  } catch (error) {
    console.error('Failed to sign up:', error);
    throw toError(error, 'Ошибка регистрации');
  }
};

// logout is "Sign out": back to the sign-in page, keeping the profile in the switch menu
// to return to it without a password. logoutAll signs out fully and revokes the tokens.
export const logout = async (): Promise<void> => {
  setCurrentUser(null);
  dispatchUserChange(null);
};

// logoutAll is "Sign out of all accounts": closes every session of this device on the server.
export const logoutAll = async (): Promise<void> => {
  await Promise.all(
    getSavedAccounts().map(async ({ user, token }) => {
      try {
        await apiRequest('POST', '/api/auth/logout', undefined, { token });
      } catch (error) {
        console.error('Failed to sign out on server:', error);
      }
      removeAccount(user.id);
    })
  );
  setCurrentUser(null);
  dispatchUserChange(null);
};

// Profiles that signed in on this device (for the switch menu).
export const getProfileAccounts = (): { id: string; email: string }[] =>
  getSavedAccounts().map((a) => ({ id: a.user.id, email: a.user.email ?? a.user.id }));

// switchToRegisteredUser switches profiles without a password using the token saved at the last sign-in.
// If the token no longer works, the profile leaves the list and needs a new sign-in.
export const switchToRegisteredUser = async (userId: string): Promise<LocalUser> => {
  const account = getSavedAccounts().find((a) => a.user.id === userId);
  if (!account) {
    throw new Error('Пользователь не найден');
  }
  try {
    const user = await apiRequest<LocalUser>('GET', '/api/auth/me', undefined, {
      token: account.token,
    });
    saveAccount(user, account.token);
    setCurrentUser(user);
    await applyUserSettingsForCurrentUser();
    dispatchUserChange(user);
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      removeAccount(userId);
      throw new Error('Сессия этого профиля истекла, войдите в него снова');
    }
    console.error('Failed to switch profile:', error);
    throw toError(error, 'Ошибка смены профиля');
  }
};

export const onAuthChange = (callback: (user: LocalUser | null) => void): (() => void) => {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleChange = (event: Event) => {
    const customEvent = event as CustomEvent<LocalUser | null>;
    callback(customEvent.detail);
  };

  window.addEventListener(USER_CHANGE_EVENT, handleChange);

  callback(getCurrentUser());

  return () => {
    window.removeEventListener(USER_CHANGE_EVENT, handleChange);
  };
};
