import {
  AcupuncturePoint,
  Meridian,
  DeqiResult,
  EfficacyResult,
  RiskResult,
  NeedlingSnapshot,
  NeedlingParams,
  AnimationFrame,
  AnimationSummary,
} from '../../shared/types.js';

const API_BASE = '/api';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  meridians: {
    getAll: () => request<Meridian[]>('/meridians'),
    getById: (id: string) => request<Meridian>(`/meridians/${id}`),
  },

  points: {
    getAll: (meridianId?: string) =>
      request<AcupuncturePoint[]>(`/points${meridianId ? `?meridianId=${meridianId}` : ''}`),
    getById: (id: string) => request<AcupuncturePoint>(`/points/${id}`),
    search: (q: string) => request<AcupuncturePoint[]>(`/points/search?q=${encodeURIComponent(q)}`),
  },

  calculate: {
    deqi: (params: NeedlingParams) => request<DeqiResult>('/calculate/deqi', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
    efficacy: (params: NeedlingParams) => request<EfficacyResult>('/calculate/efficacy', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
    risk: (params: NeedlingParams) => request<RiskResult>('/calculate/risk', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
  },

  snapshots: {
    getAll: (limit?: number, offset?: number) => {
      const params = new URLSearchParams();
      if (limit) params.set('limit', String(limit));
      if (offset) params.set('offset', String(offset));
      return request<NeedlingSnapshot[]>(`/snapshots${params.toString() ? `?${params}` : ''}`);
    },
    getById: (id: string) => request<NeedlingSnapshot>(`/snapshots/${id}`),
    create: (
      params: NeedlingParams,
      animationData: AnimationFrame[],
      animationSummary?: AnimationSummary,
      results?: { deqiResult: DeqiResult; efficacyResult: EfficacyResult; riskResult: RiskResult }
    ) =>
      request<{ id: string; snapshot: NeedlingSnapshot }>('/snapshots', {
        method: 'POST',
        body: JSON.stringify({
          params,
          animationData,
          animationSummary,
          deqiResult: results?.deqiResult,
          efficacyResult: results?.efficacyResult,
          riskResult: results?.riskResult,
        }),
      }),
    delete: (id: string) => request<{ success: boolean }>(`/snapshots/${id}`, {
      method: 'DELETE',
    }),
  },
};
