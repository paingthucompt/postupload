const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || process.env.API_KEY;

type ApiError = Error & {
  status?: number;
  code?: string;
  provider?: string;
  body?: unknown;
};

function getCsrf() {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|; )csrf-token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function redirectToReauth(provider?: string) {
  if (typeof window === 'undefined') return;
  const url = new URL('/reauth', window.location.origin);
  if (provider) url.searchParams.set('provider', provider.toLowerCase());
  url.searchParams.set('from', window.location.pathname);
  window.location.href = url.toString();
}

async function request<T>(path: string, options: RequestInit = {}) {
  const csrf = getCsrf();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(API_KEY ? { 'x-api-key': API_KEY } : {}),
      ...(csrf ? { 'x-csrf-token': csrf } : {}),
      ...(options.headers || {}),
    },
  });

  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }

  if (!res.ok) {
    const code = body?.error || body?.code;
    const provider =
      body?.provider ||
      body?.platform ||
      body?.data?.provider ||
      body?.data?.platform ||
      undefined;
    const message = body?.message || (typeof body === 'string' ? body : '') || `API error ${res.status}`;
    const tokenExpired = code === 'token_expired' || message.toLowerCase().includes('token');

    if (res.status === 401 && tokenExpired) {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(
          'pending-request',
          JSON.stringify({ path, options: { ...options, headers: undefined } }),
        );
      }
      redirectToReauth(provider);
    }

    const err: ApiError = new Error(message);
    err.status = res.status;
    err.code = code;
    err.provider = provider;
    err.body = body;
    throw err;
  }

  return body as T;
}

export const api = {
  createPost: (body: { title?: string; content: string; type: string; scheduledAt?: string }) =>
    request('/posts', { method: 'POST', body: JSON.stringify(body) }),
  publishPost: (id: string) => request(`/posts/${id}/publish`, { method: 'POST' }),
  listLogs: () => request('/logs'),
  billing: {
    checkout: (input: { plan: 'pro' | 'enterprise'; workspaceId?: string; successUrl: string; cancelUrl: string }) =>
      request('/billing/checkout', { method: 'POST', body: JSON.stringify(input) }),
    downgrade: (input: { workspaceId?: string; cancelAtPeriodEnd?: boolean }) =>
      request('/billing/downgrade', { method: 'POST', body: JSON.stringify(input) }),
  },
  compliance: {
    exportUser: (userId: string) =>
      request('/compliance/export', { method: 'POST', body: JSON.stringify({ userId }) }),
    deleteUser: (userId: string) =>
      request('/compliance/user', { method: 'DELETE', body: JSON.stringify({ userId }) }),
    deleteWorkspace: (workspaceId: string) =>
      request('/compliance/workspace', { method: 'DELETE', body: JSON.stringify({ workspaceId }) }),
  },
  admin: {
    listJobs: () => request('/admin/jobs'),
    listErrors: () => request('/admin/errors'),
    rerunJob: (id: string) => request(`/admin/jobs/${id}/rerun`, { method: 'POST' }),
    pauseQueue: (platform: string) => request(`/admin/queue/${platform}/pause`, { method: 'POST' }),
    resumeQueue: (platform: string) => request(`/admin/queue/${platform}/resume`, { method: 'POST' }),
  },
};
