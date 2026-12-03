import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type BackendRole = 'MASTER_ADMIN' | 'GESTOR' | 'PROFESSOR' | 'ALUNO' | 'SECRETARIO';
export type Role = 'MASTER_ADMIN' | 'GESTOR_REDE' | 'PRINCIPAL' | 'TEACHER' | 'STUDENT';

export interface AuthenticatedUser {
  id: string;
  name: string;
  role: BackendRole;
  networkId: string | null;
  networkName: string | null;
  tenantId: string | null;
  schoolName: string | null;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthenticatedUser;
}

interface StoredSession {
  accessToken: string;
  expiresAt: number;
  user: AuthenticatedUser;
}

const STORAGE_KEY = 'cognit.session';

const ROLE_HOME: Partial<Record<Role, string>> = {
  MASTER_ADMIN: '/dashboard/admin/content',
  GESTOR_REDE: '/dashboard/gestor',
  PRINCIPAL: '/dashboard/principal',
  TEACHER: '/dashboard/teacher',
  STUDENT: '/dashboard/student',
};

export const ROLE_LABEL: Record<Role, string> = {
  MASTER_ADMIN: 'Administrador SaaS',
  GESTOR_REDE: 'Gestor de Rede',
  PRINCIPAL: 'Secretário(a)',
  TEACHER: 'Professor(a)',
  STUDENT: 'Aluno(a)',
};

const BACKEND_ROLE: Record<BackendRole, Role> = {
  MASTER_ADMIN: 'MASTER_ADMIN',
  GESTOR: 'GESTOR_REDE',
  PROFESSOR: 'TEACHER',
  ALUNO: 'STUDENT',
  SECRETARIO: 'PRINCIPAL',
};

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly session = signal<StoredSession | null>(this.restoreSession());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly role = computed<Role | null>(() => {
    const backendRole = this.user()?.role;
    return backendRole ? BACKEND_ROLE[backendRole] : null;
  });
  readonly roleLabel = computed(() => {
    const role = this.role();
    return role ? ROLE_LABEL[role] : '';
  });
  readonly home = computed(() => {
    const role = this.role();
    return role ? ROLE_HOME[role] ?? null : null;
  });
  isAuthenticated(): boolean {
    const session = this.session();
    if (!session) {
      return false;
    }
    if (session.expiresAt <= Date.now()) {
      this.logout();
      return false;
    }
    return true;
  }

  accessToken(): string | null {
    return this.isAuthenticated() ? this.session()?.accessToken ?? null : null;
  }

  startSession(response: LoginResponse): void {
    const session: StoredSession = {
      accessToken: response.accessToken,
      expiresAt: Date.now() + response.expiresIn * 1000,
      user: response.user,
    };
    this.session.set(session);
    this.persistSession(session);
  }

  logout(): void {
    this.session.set(null);
    if (this.isBrowser) {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  private restoreSession(): StoredSession | null {
    if (!this.isBrowser) {
      return null;
    }
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return null;
    }
    try {
      const session = JSON.parse(stored) as StoredSession;
      if (
        typeof session.accessToken !== 'string'
        || typeof session.expiresAt !== 'number'
        || session.expiresAt <= Date.now()
        || !session.user
        || !(session.user.role in BACKEND_ROLE)
      ) {
        sessionStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return session;
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }

  private persistSession(session: StoredSession): void {
    if (this.isBrowser) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  }
}
