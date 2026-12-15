import { ERROR_MESSAGES } from '../constants/errors';
import { setOffline } from './connectivity';

// No response within this time counts as offline; otherwise a screen hangs on loading without a network.
const REQUEST_TIMEOUT_MS = 10_000;
// 502/503/504 come from a proxy with no server behind it, 530 from a Cloudflare Tunnel with no server.
const GATEWAY_DOWN_STATUSES = new Set([502, 503, 504, 530]);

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

export const isNetworkError = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 0;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  // false sends the request without a token (sign-in and sign-up)
  auth?: boolean;
  // another profile's token instead of the current one (checked when switching profiles)
  token?: string;
}

export interface ApiClientConfig {
  baseUrl: string;
  getToken: () => string | null | Promise<string | null>;
  // a 401 for the current session: the token expired or was revoked
  onSessionExpired: () => void | Promise<void>;
  offlineMessage: string;
  serverErrorMessage: (status: number) => string;
}

const fetchWithTimeout = async (url: string, init: RequestInit): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    // the body is not JSON, for example a proxy error
    return null;
  }
};

const unauthorized = (): ApiError =>
  new ApiError(401, 'unauthorized', ERROR_MESSAGES.USER_NOT_AUTHENTICATED);

export const createApiClient = ({
  baseUrl,
  getToken,
  onSessionExpired,
  offlineMessage,
  serverErrorMessage,
}: ApiClientConfig) => {
  const origin = baseUrl.replace(/\/+$/, '');

  const wentOffline = (): ApiError => {
    setOffline(true);
    return new ApiError(0, 'network', offlineMessage);
  };

  return async <T>(
    method: HttpMethod,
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
        throw unauthorized();
      }
      headers.Authorization = `Bearer ${bearer}`;
    }

    let response: Response;
    try {
      response = await fetchWithTimeout(`${origin}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw wentOffline();
    }
    // The PC server is off while the tunnel or proxy in front of it is up: this is also "offline",
    // otherwise pending changes would count as rejected by the server and be lost.
    if (GATEWAY_DOWN_STATUSES.has(response.status)) {
      throw wentOffline();
    }
    setOffline(false);

    if (response.status === 204) {
      return undefined as T;
    }
    const data = await readJson(response);
    if (response.ok) {
      return data as T;
    }

    if (response.status === 401 && auth) {
      if (!token) {
        await onSessionExpired();
      }
      throw unauthorized();
    }
    const { error, message } = (data ?? {}) as { error?: string; message?: string };
    throw new ApiError(
      response.status,
      error ?? 'http_error',
      message ?? serverErrorMessage(response.status)
    );
  };
};
