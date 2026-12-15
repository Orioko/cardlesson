interface LegacyUser {
  email: string;
  id: string;
}

const USERS_STORAGE_KEY = 'registered_users';

export const getUsersFromStorage = (): LegacyUser[] => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return [];
    }

    const usersData = localStorage.getItem(USERS_STORAGE_KEY);
    if (usersData) {
      const parsed: unknown = JSON.parse(usersData);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (u): u is LegacyUser => typeof u?.id === 'string' && typeof u?.email === 'string'
        );
      }
    }
  } catch (error) {
    console.error('Failed to read legacy profiles:', error);
  }

  return [];
};

// Old versions stored passwords as plain text; the migration needs only id and email.
export const scrubLegacyPasswords = (): void => {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw || !raw.includes('"password"')) {
      return;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return;
    }
    const cleaned = parsed.map((u) => {
      if (u && typeof u === 'object') {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { password, ...rest } = u as Record<string, unknown>;
        return rest;
      }
      return u;
    });
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(cleaned));
  } catch (error) {
    console.error('Failed to scrub legacy passwords:', error);
  }
};
