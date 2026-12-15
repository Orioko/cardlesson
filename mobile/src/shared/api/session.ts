// Sign-in sessions on the device: the current user and the tokens of every profile
// that signed in here, for quick profile switching.
import { ERROR_MESSAGES } from '../../../../shared/constants/errors';
import { getStorageItem, removeStorageItem, setStorageItem } from '../storage/asyncStorage';

export interface LocalUser {
  id: string;
  email?: string;
  name?: string;
}

export interface SavedAccount {
  user: LocalUser;
  token: string;
}

const CURRENT_USER_KEY = 'cardlesson_auth_current_user';
const ACCOUNTS_KEY = 'cardlesson_auth_accounts';

const listeners = new Set<(user: LocalUser | null) => void>();

export const subscribeUserChange = (listener: (user: LocalUser | null) => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const emitUserChange = (user: LocalUser | null): void => {
  listeners.forEach((listener) => listener(user));
};

export const getSavedAccounts = async (): Promise<SavedAccount[]> =>
  (await getStorageItem<SavedAccount[]>(ACCOUNTS_KEY)) ?? [];

// getCurrentUser returns the user with a valid token; a sign-in from the old serverless version does not count.
export const getCurrentUser = async (): Promise<LocalUser | null> => {
  const user = await getStorageItem<LocalUser>(CURRENT_USER_KEY);
  if (!user) {
    return null;
  }
  const accounts = await getSavedAccounts();
  return accounts.some((a) => a.user.id === user.id) ? user : null;
};

export const getToken = async (): Promise<string | null> => {
  const user = await getStorageItem<LocalUser>(CURRENT_USER_KEY);
  if (!user) {
    return null;
  }
  const accounts = await getSavedAccounts();
  return accounts.find((a) => a.user.id === user.id)?.token ?? null;
};

export const saveAccount = async (user: LocalUser, token: string): Promise<void> => {
  const others = (await getSavedAccounts()).filter((a) => a.user.id !== user.id);
  await setStorageItem(ACCOUNTS_KEY, [...others, { user, token }]);
};

export const removeAccount = async (userId: string): Promise<void> => {
  const accounts = await getSavedAccounts();
  await setStorageItem(
    ACCOUNTS_KEY,
    accounts.filter((a) => a.user.id !== userId)
  );
};

export const setCurrentUser = async (user: LocalUser | null): Promise<void> => {
  if (user) {
    await setStorageItem(CURRENT_USER_KEY, user);
  } else {
    await removeStorageItem(CURRENT_USER_KEY);
  }
};

// expireCurrentSession handles a 401: the token expired or was revoked, so the profile signs out.
export const expireCurrentSession = async (): Promise<void> => {
  const user = await getStorageItem<LocalUser>(CURRENT_USER_KEY);
  if (!user) {
    return;
  }
  await removeAccount(user.id);
  await setCurrentUser(null);
  emitUserChange(null);
};

export const getUserId = async (): Promise<string | null> => {
  const user = await getCurrentUser();
  return user?.id ?? null;
};

// requireUserId returns the signed-in user id or throws "not authorized".
// It lives here rather than in localAuth so that data modules (words, records) can import it without a cycle
// localAuth → legacyMigration → wordsApi → localAuth.
export const requireUserId = async (): Promise<string> => {
  const userId = await getUserId();
  if (!userId) {
    throw new Error(ERROR_MESSAGES.USER_NOT_AUTHENTICATED);
  }
  return userId;
};
