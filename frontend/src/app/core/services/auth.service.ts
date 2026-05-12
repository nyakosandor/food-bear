import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { tap } from 'rxjs';
import { AuthResponse, AuthUser } from '../models/models';

const TOKEN_KEY = 'foodbear.token';
const USER_KEY = 'foodbear.user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly userSignal = signal<AuthUser | null>(
    (() => {
      const raw = localStorage.getItem(USER_KEY);
      try {
        return raw ? (JSON.parse(raw) as AuthUser) : null;
      } catch {
        return null;
      }
    })(),
  );

  readonly user = computed(() => this.userSignal());
  readonly isLoggedIn = computed(() => this.tokenSignal() !== null);

  getToken(): string | null {
    return this.tokenSignal();
  }

  login(username: string, password: string) {
    return this.http
      .post<AuthResponse>('/api/auth/login', { username, password })
      .pipe(tap((res) => this.persist(res)));
  }

  register(username: string, password: string) {
    return this.http
      .post<AuthResponse>('/api/auth/register', { username, password })
      .pipe(tap((res) => this.persist(res)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.tokenSignal.set(null);
    this.userSignal.set(null);
  }

  private persist(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    this.tokenSignal.set(res.token);
    this.userSignal.set(res.user);
  }
}
