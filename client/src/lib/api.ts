import { supabase } from './supabase';

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export interface RequestConfig extends Omit<RequestInit, 'body' | 'method'> {
  params?: Record<string, string | number | boolean | undefined | null>;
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
  const { params, headers: customHeaders, ...restConfig } = config;
  const url = buildUrl(endpoint, params);
  const authHeaders = await getAuthHeaders();

  const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;

  const headers: Record<string, string> = {
    ...authHeaders,
    ...(!isFormData && data !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  const fetchOptions: RequestInit = {
    method,
    headers,
    ...restConfig,
  };

  if (data !== undefined && method !== 'GET') {
    fetchOptions.body = isFormData ? (data as FormData) : JSON.stringify(data);
  }

  const response = await fetch(url, fetchOptions);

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
};

export default api;
