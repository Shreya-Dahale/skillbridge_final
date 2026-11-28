import { supabase } from './supabase';
import { handleFallbackRequest } from './clientStore';

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

// In-memory cache for GET requests to guarantee instantaneous tab switches
const apiCache = new Map<string, { timestamp: number; data: unknown }>();
const CACHE_TTL_MS = 60 * 1000; // 1 minute in-memory cache

export interface RequestConfig extends Omit<RequestInit, 'body' | 'method'> {
  params?: Record<string, string | number | boolean | undefined | null>;
  timeoutMs?: number;
  skipCache?: boolean;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

function buildUrl(
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${BASE_URL}${normalizedEndpoint}`;

  if (!params) {
    return url;
  }

  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.append(key, String(value));
    }
  });

  const queryString = searchParams.toString();
  if (!queryString) {
    return url;
  }

  return url.includes('?') ? `${url}&${queryString}` : `${url}?${queryString}`;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.access_token) {
      return {
        Authorization: `Bearer ${session.access_token}`,
      };
    }
  } catch {
    // Ignore session lookup errors and proceed without Authorization header
  }
  return {};
}

async function request<T = unknown>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  endpoint: string,
  data?: unknown,
  config: RequestConfig = {}
): Promise<T> {
  const { params, headers: customHeaders, timeoutMs = 4000, skipCache = false, ...restConfig } = config;
  const url = buildUrl(endpoint, params);

  // Return cached GET response if valid and not skipped
  if (method === 'GET' && !skipCache && apiCache.has(url)) {
    const cached = apiCache.get(url)!;
    if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.data as T;
    }
    apiCache.delete(url);
  }

  const authHeaders = await getAuthHeaders();
  const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;

  const headers: Record<string, string> = {
    ...authHeaders,
    ...(!isFormData && data !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const fetchOptions: RequestInit = {
    method,
    headers,
    signal: controller.signal,
    ...restConfig,
  };

  if (data !== undefined && method !== 'GET') {
    fetchOptions.body = isFormData ? (data as FormData) : JSON.stringify(data);
  }

  let response: Response;
  try {
    response = await fetch(url, fetchOptions);
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    console.warn(`[API] Network request to ${url} unavailable, using resilient client store:`, err);
    const fallback = handleFallbackRequest(method, endpoint, data);
    return fallback as T;
  } finally {
    clearTimeout(timeoutId);
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  let responseData: unknown = null;
  if (response.status !== 204) {
    try {
      responseData = isJson ? await response.json() : await response.text();
    } catch {
      responseData = null;
    }
  }

  // If server returned 404, 502, or 503 (e.g. Render server starting up or not yet routed)
  if (!response.ok && (response.status === 404 || response.status === 502 || response.status === 503)) {
    console.warn(`[API] Server responded with ${response.status} for ${url}, using resilient client store`);
    const fallback = handleFallbackRequest(method, endpoint, data);
    return fallback as T;
  }

  if (!response.ok) {
    const errorMessage =
      (typeof responseData === 'object' &&
        responseData !== null &&
        ('error' in responseData || 'message' in responseData) &&
        String(
          (responseData as { error?: string; message?: string }).error ||
            (responseData as { message?: string }).message
        )) ||
      `Request failed with status ${response.status}`;

    throw new ApiError(errorMessage, response.status, responseData);
  }

  // Cache successful GET response
  if (method === 'GET') {
    apiCache.set(url, { timestamp: Date.now(), data: responseData });
  } else {
    // Invalidate cache on mutations
    apiCache.clear();
  }

  return responseData as T;
}

export const api = {
  get<T = unknown>(endpoint: string, config?: RequestConfig): Promise<T> {
    return request<T>('GET', endpoint, undefined, config);
  },

  post<T = unknown>(endpoint: string, data?: unknown, config?: RequestConfig): Promise<T> {
    return request<T>('POST', endpoint, data, config);
  },

  put<T = unknown>(endpoint: string, data?: unknown, config?: RequestConfig): Promise<T> {
    return request<T>('PUT', endpoint, data, config);
  },

  patch<T = unknown>(endpoint: string, data?: unknown, config?: RequestConfig): Promise<T> {
    return request<T>('PATCH', endpoint, data, config);
  },

  delete<T = unknown>(endpoint: string, config?: RequestConfig): Promise<T> {
    return request<T>('DELETE', endpoint, undefined, config);
  },

  clearCache(): void {
    apiCache.clear();
  },
};

export default api;
