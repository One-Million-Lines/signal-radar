import type { Project, Signal, Run, Opportunity } from '@/types';

const API_BASE = import.meta.env.VITE_API_BASE;
const STORAGE_KEY = 'sr_auth';

function getToken(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw).token ?? null;
  } catch { /* ignore */ }
  return null;
}

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers: { ...headers, ...(opts.headers as Record<string, string> || {}) } });
  if (res.status === 401) {
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
    throw new Error('Session expired');
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

// Projects
export const api = {
  // Projects
  getProjects: () => req<{ projects: Project[] }>('/projects'),
  getProject: (id: string) => req<Project>(`/projects/${id}`),
  createProject: (data: Partial<Project>) => req<Project>('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id: string, data: Partial<Project>) => req<Project>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id: string) => req<{ deleted: boolean }>(`/projects/${id}`, { method: 'DELETE' }),

  // Signals
  getSignals: (projectId: string) => req<{ signals: Signal[] }>(`/projects/${projectId}/signals`),
  createSignal: (projectId: string, data: Partial<Signal>) => req<Signal>(`/projects/${projectId}/signals`, { method: 'POST', body: JSON.stringify(data) }),
  updateSignal: (projectId: string, signalId: string, data: Partial<Signal>) =>
    req<Signal>(`/projects/${projectId}/signals/${signalId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSignal: (projectId: string, signalId: string) =>
    req<{ deleted: boolean }>(`/projects/${projectId}/signals/${signalId}`, { method: 'DELETE' }),
  generateSignals: (projectId: string) =>
    req<{ signals: Signal[] }>(`/projects/${projectId}/signals/generate`, { method: 'POST' }),

  // Runs
  getRuns: (projectId: string) => req<{ runs: Run[] }>(`/projects/${projectId}/runs`),
  triggerRun: (projectId: string) => req<Run>(`/projects/${projectId}/runs`, { method: 'POST' }),
  getRun: (projectId: string, runId: string) => req<Run>(`/projects/${projectId}/runs/${runId}`),

  // Opportunities
  getOpportunities: (params: {
    projectId?: string;
    status?: string;
    intentStrength?: string;
    subreddit?: string;
    limit?: number;
    skip?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.projectId) q.set('project_id', params.projectId);
    if (params.status) q.set('status', params.status);
    if (params.intentStrength) q.set('intent_strength', params.intentStrength);
    if (params.subreddit) q.set('subreddit', params.subreddit);
    if (params.limit) q.set('limit', String(params.limit));
    if (params.skip) q.set('skip', String(params.skip));
    return req<{ opportunities: Opportunity[]; total: number }>(`/opportunities?${q}`);
  },
  updateOpportunityStatus: (id: string, status: string) =>
    req<Opportunity>(`/opportunities/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  getCommunities: (projectId?: string) => {
    const q = new URLSearchParams();
    if (projectId) q.set('project_id', projectId);
    return req<{ communities: { subreddit: string; count: number }[] }>(`/opportunities/communities/list?${q}`);
  },
};
