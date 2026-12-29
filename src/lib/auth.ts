import { useEffect, useState } from 'react';

export interface LocalUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  passwordHash: string;
  createdAt: number;
  lastLoginAt: number;
}

export interface AuthSession {
  userId: string;
  loggedInAt: number;
}

const USERS_KEY = 'oa_local_users_v1';
const SESSION_KEY = 'oa_local_session_v1';
const AUTH_EVENT = 'oa-auth-update';

export const AVATAR_COLORS = [
  '#38bdf8',
  '#818cf8',
  '#a855f7',
  '#ec4899',
  '#f43f5e',
  '#f59e0b',
  '#10b981',
  '#14b8a6',
] as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(AUTH_EVENT));
  } catch {
    // ignore quota errors
  }
}

async function hashPassword(password: string): Promise<string> {
  try {
    if (crypto?.subtle) {
      const enc = new TextEncoder().encode(`overanime-local:${password}`);
      const buf = await crypto.subtle.digest('SHA-256', enc);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback below
  }
  let h = 2166136261;
  const s = `overanime-local:${password}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

export function getAllLocalUsers(): LocalUser[] {
  return readJson<LocalUser[]>(USERS_KEY, []);
}

export function getCurrentSession(): AuthSession | null {
  return readJson<AuthSession | null>(SESSION_KEY, null);
}

export function getCurrentUser(): LocalUser | null {
  const session = getCurrentSession();
  if (!session) return null;
  const users = getAllLocalUsers();
  return users.find((u) => u.id === session.userId) ?? null;
}

export async function signUpLocal(params: {
  name: string;
  email: string;
  password: string;
  avatarColor?: string;
}): Promise<{ ok: true; user: LocalUser } | { ok: false; error: string }> {
  const name = params.name.trim();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (name.length < 2) {
    return { ok: false, error: 'Name must be at least 2 characters.' };
  }
  if (!email.includes('@') || email.length < 5) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const users = getAllLocalUsers();
  if (users.some((u) => u.email === email)) {
    return { ok: false, error: 'An account with this email already exists in this browser.' };
  }

  const now = Date.now();
  const user: LocalUser = {
    id: `u_${now}_${Math.random().toString(36).slice(2, 8)}`,
    name,
    email,
    avatarColor:
      params.avatarColor || AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    passwordHash: await hashPassword(password),
    createdAt: now,
    lastLoginAt: now,
  };

  writeJson(USERS_KEY, [...users, user]);
  writeJson(SESSION_KEY, { userId: user.id, loggedInAt: now } satisfies AuthSession);
  return { ok: true, user };
}

export async function signInLocal(params: {
  email: string;
  password: string;
}): Promise<{ ok: true; user: LocalUser } | { ok: false; error: string }> {
  const email = params.email.trim().toLowerCase();
  const users = getAllLocalUsers();
  const idx = users.findIndex((u) => u.email === email);
  if (idx < 0) {
    return { ok: false, error: 'No local account found for this email. Create one first!' };
  }
  const hash = await hashPassword(params.password);
  if (users[idx].passwordHash !== hash) {
    return { ok: false, error: 'Incorrect password.' };
  }

  const updated: LocalUser = { ...users[idx], lastLoginAt: Date.now() };
  const nextUsers = [...users];
  nextUsers[idx] = updated;
  writeJson(USERS_KEY, nextUsers);
  writeJson(SESSION_KEY, { userId: updated.id, loggedInAt: Date.now() } satisfies AuthSession);
  return { ok: true, user: updated };
}

export function quickLoginLocal(userId: string): LocalUser | null {
  const users = getAllLocalUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) return null;
  const updated: LocalUser = { ...users[idx], lastLoginAt: Date.now() };
  const nextUsers = [...users];
  nextUsers[idx] = updated;
  writeJson(USERS_KEY, nextUsers);
  writeJson(SESSION_KEY, { userId: updated.id, loggedInAt: Date.now() } satisfies AuthSession);
  return updated;
}

export function signOutLocal() {
  try {
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new CustomEvent(AUTH_EVENT));
  } catch {
    // ignore
  }
}

export function updateProfileLocal(updates: { name?: string; avatarColor?: string }) {
  const user = getCurrentUser();
  if (!user) return;
  const users = getAllLocalUsers();
  const next = users.map((u) =>
    u.id === user.id
      ? {
          ...u,
          name: updates.name?.trim() ? updates.name.trim() : u.name,
          avatarColor: updates.avatarColor || u.avatarColor,
        }
      : u
  );
  writeJson(USERS_KEY, next);
}

export function useAuth() {
  const [user, setUser] = useState<LocalUser | null>(() => getCurrentUser());
  const [users, setUsers] = useState<LocalUser[]>(() => getAllLocalUsers());

  useEffect(() => {
    const sync = () => {
      setUser(getCurrentUser());
      setUsers(getAllLocalUsers());
    };
    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return {
    user,
    users,
    isLoggedIn: Boolean(user),
    signUp: signUpLocal,
    signIn: signInLocal,
    quickLogin: quickLoginLocal,
    signOut: signOutLocal,
    updateProfile: updateProfileLocal,
  };
}
