import { createApiClient } from '../../../../shared/api/client';
import { expireCurrentSession, getToken } from './session';

// The Go backend URL is set at build time: EXPO_PUBLIC_API_URL (see mobile/.env.example).
// On a phone localhost is the phone itself, so it needs the address of a computer on the network or a server.
export const apiRequest = createApiClient({
  baseUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080',
  getToken,
  onSessionExpired: expireCurrentSession,
  offlineMessage: 'Server is unavailable. Check your internet connection',
  serverErrorMessage: (status) => `Server error (${status})`,
});
