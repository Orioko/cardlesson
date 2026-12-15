import { createApiClient } from '../../../../shared/api/client';
import { expireCurrentSession, getToken } from './session';

// On a phone localhost is the phone itself, so builds set EXPO_PUBLIC_API_URL (see mobile/.env.example).
export const apiRequest = createApiClient({
  baseUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080',
  getToken,
  onSessionExpired: expireCurrentSession,
  offlineMessage: 'Server is unavailable. Check your internet connection',
  serverErrorMessage: (status) => `Server error (${status})`,
});
