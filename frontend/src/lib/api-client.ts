const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
  correlationId?: string;
}

class ApiClient {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  setTokens(access: string | null, refresh: string | null) {
    this.accessToken = access;
    this.refreshToken = refresh;
    if (typeof window !== "undefined") {
      if (access) sessionStorage.setItem("vykronis_access_token", access);
      else sessionStorage.removeItem("vykronis_access_token");
      if (refresh) sessionStorage.setItem("vykronis_refresh_token", refresh);
      else sessionStorage.removeItem("vykronis_refresh_token");
    }
  }

  getAccessToken(): string | null {
    if (this.accessToken) return this.accessToken;
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("vykronis_access_token");
    }
    return null;
  }

  async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = this.getAccessToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(init.headers as Record<string, string> | undefined),
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
    if (res.status === 401 && this.refreshToken) {
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        headers.Authorization = `Bearer ${this.accessToken}`;
        const retry = await fetch(`${API_BASE}${path}`, { ...init, headers });
        if (!retry.ok) throw new Error(`API error ${retry.status}`);
        const env = (await retry.json()) as ApiEnvelope<T>;
        return env.data;
      }
    }
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `API request failed (${res.status})`);
    }
    const env = (await res.json()) as ApiEnvelope<T>;
    return env.data;
  }

  private async tryRefresh(): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });
      if (!res.ok) return false;
      const env = await res.json();
      if (env?.data?.accessToken) {
        this.setTokens(env.data.accessToken, env.data.refreshToken);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }
}

export const apiClient = new ApiClient();
