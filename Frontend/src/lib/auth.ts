export type FiveSRole =
  | 'coordinator'
  | 'auditor'
  | 'team_leader'
  | 'shift_supervisor'
  | 'mf_manager'
  | 'plant_head';

export interface AuthUser {
  user_id: number;
  username: string;
  display_name: string;
  five_s_role: FiveSRole | '';
  five_s_mfs: string[];
  five_s_shifts: string[];
}

const KEY_ACCESS = 'five_s_access_token';
const KEY_REFRESH = 'five_s_refresh_token';
const KEY_USER = 'five_s_user';

export function getAccessToken(): string | null {
  return sessionStorage.getItem(KEY_ACCESS);
}

export function getRefreshToken(): string | null {
  return sessionStorage.getItem(KEY_REFRESH);
}

export function getUser(): AuthUser | null {
  const raw = sessionStorage.getItem(KEY_USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setSession(payload: {
  access: string;
  refresh?: string;
  user?: AuthUser;
}): void {
  sessionStorage.setItem(KEY_ACCESS, payload.access);
  if (payload.refresh) {
    sessionStorage.setItem(KEY_REFRESH, payload.refresh);
  }
  if (payload.user) {
    sessionStorage.setItem(KEY_USER, JSON.stringify(payload.user));
  }
}

export function logout(): void {
  sessionStorage.removeItem(KEY_ACCESS);
  sessionStorage.removeItem(KEY_REFRESH);
  sessionStorage.removeItem(KEY_USER);
  if (window.location.hash !== '#/login') {
    window.location.hash = '#/login';
  }
}

export async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;
  try {
    const res = await fetch('/api/v1/auth/refresh/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access?: string };
    if (!data.access) return null;
    sessionStorage.setItem(KEY_ACCESS, data.access);
    return data.access;
  } catch {
    return null;
  }
}
