import { createApiClient } from '../../shared/api/client';
import { expireCurrentSession, getToken } from './session';

export const apiRequest = createApiClient({
  baseUrl: (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8080',
  getToken,
  onSessionExpired: expireCurrentSession,
  offlineMessage: 'Сервер недоступен. Проверьте подключение к интернету',
  serverErrorMessage: (status) => `Ошибка сервера (${status})`,
});
