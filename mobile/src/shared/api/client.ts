import { ERROR_MESSAGES } from '../../../../shared/constants/errors';
import { setOffline } from './connectivity';
import { expireCurrentSession, getToken } from './session';

// No response within this time counts as offline; otherwise a screen hangs on loading without a network.
const REQUEST_TIMEOUT_MS = 10_000;
// 502/503/504 come from a proxy with no server behind it, 530 from a Cloudflare Tunnel with no server.
const GATEWAY_DOWN_STATUSES = new Set([502, 503, 504, 530]);

// The Go backend URL is set at build time: EXPO_PUBLIC_API_URL (see mobile/.env.example).
// On a phone localhost is the phone itself, so it needs the address of a computer on the network or a server.
const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  // false sends the request without a token (sign-in and sign-up)
  auth?: boolean;
  // another profile's token instead of the current one (checked when switching profiles)
  token?: string;
}

export const apiRequest = async <T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  { auth = true, token }: RequestOptions = {}
): Promise<T> => {
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const bearer = token ?? (await getToken());
    if (!bearer) {
      throw new ApiError(401, 'unauthorized', ERROR_MESSAGES.USER_NOT_AUTHENTICATED);
    }
    headers.Authorization = `Bearer ${bearer}`;
  }

  let response: Response;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    setOffline(true);
    throw new ApiError(0, 'network', 'Server is unavailable. Check your internet connection');
  } finally {
    clearTimeout(timer);
  }
  // The PC server is off while the tunnel or proxy in front of it is up: this is also "offline",
  // otherwise pending changes would count as rejected by the server and be lost.
  if (GATEWAY_DOWN_STATUSES.has(response.status)) {
    setOffline(true);
    throw new ApiError(0, 'network', 'Server is unavailable. Check your internet connection');
  }
  setOffline(false);

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // the body is not JSON, for example a proxy error
  }

  if (!response.ok) {
    const err = (data ?? {}) as { error?: string; message?: string };
    if (response.status === 401 && auth) {
      if (!token) {
        await expireCurrentSession();
      }
      throw new ApiError(401, 'unauthorized', ERROR_MESSAGES.USER_NOT_AUTHENTICATED);
    }
    throw new ApiError(
      response.status,
      err.error ?? 'http_error',
      err.message ?? `Server error (${response.status})`
    );
  }

  return data as T;
};
