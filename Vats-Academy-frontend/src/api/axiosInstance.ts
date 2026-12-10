import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/authStore';
import { useBranchStore } from '../stores/branchStore';
import { ApiResponse, ApiErrorResponse, PaginatedResult } from '../types/api.types';

export const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

/* ─── Request Interceptor ─────────────────────────────────── */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    let { accessToken } = useAuthStore.getState();
    if (!accessToken) {
      accessToken = localStorage.getItem('va_erp_at') || sessionStorage.getItem('va_erp_at');
      if (accessToken) {
        useAuthStore.getState().setTokens({ accessToken });
      }
    }

    if (accessToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    const { currentBranchId } = useBranchStore.getState();
    if (currentBranchId && !config.headers['X-Branch-Id']) {
      config.headers['X-Branch-Id'] = currentBranchId;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

/* ─── Response Interceptor & Token Refresh Mutex ─────────── */
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If 401 Unauthorized and not already retried
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      const url = originalRequest.url || '';
      // If the 401 was on login or refresh itself, don't loop
      if (url.includes('/auth/login') || url.includes('/auth/refresh')) {
        return Promise.reject(error);
      }

      const { refreshToken, setTokens, logout } = useAuthStore.getState();
      if (!refreshToken) {
        logout();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Queue this request while refresh is in flight
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshResponse = await axios.post<ApiResponse<{ accessToken: string; refreshToken: string }>>(
          '/api/v1/auth/refresh',
          { refreshToken },
        );

        const newTokens = refreshResponse.data.data;
        setTokens(newTokens);
        processQueue(null, newTokens.accessToken);

        originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        logout();
        window.location.href = '/login?expired=true';
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

/* ─── Generic Response Unwrapper Helper ───────────────────── */
export async function unwrap<T>(apiPromise: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await apiPromise;
  return response.data.data;
}

export function extractApiError(error: unknown): string {
  const err = error as AxiosError<ApiErrorResponse>;
  const data = err?.response?.data as any;
  if (Array.isArray(data?.errors) && data.errors.length > 0 && data.errors[0]?.message) {
    return data.errors[0].message;
  }
  if (data?.message) {
    return data.message;
  }
  if (err?.message) {
    return err.message;
  }
  return 'An unexpected server error occurred. Please try again.';
}

export async function unwrapPaginated<T>(
  apiPromise: Promise<{ data: ApiResponse<T[]> }>,
): Promise<PaginatedResult<T>> {
  const response = await apiPromise;
  return {
    items: response.data.data,
    pagination: response.data.meta ?? {
      page: 1,
      limit: response.data.data.length,
      total: response.data.data.length,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    },
  };
}
