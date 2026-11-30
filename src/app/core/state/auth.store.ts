import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, of, tap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { AuthResponseDto, LoginRequestDto, RolNombre, UserResponseDto } from '../models/auth.model';
import { ADMIN_ROUTE_ACCESS } from '../authorization/admin-route-access';

@Injectable({
  providedIn: 'root'
})
export class AuthStore {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  private getStoredUser(): UserResponseDto | null {
    try {
      const u = localStorage.getItem('user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  }

  readonly user = signal<UserResponseDto | null>(this.getStoredUser());
  readonly accessToken = signal<string | null>(localStorage.getItem('accessToken'));
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);
  readonly passwordExpirada = signal(localStorage.getItem('passwordExpirada') === 'true');

  readonly isAuthenticated = computed(() => !!this.accessToken() && !!this.user());
  readonly roles = computed(() => this.user()?.roles.map(r => r.codigo) ?? []);

  hasRole(role: RolNombre): boolean {
    return this.roles().includes(role);
  }

  hasAnyRole(roles: readonly RolNombre[]): boolean {
    return roles.some(r => this.hasRole(r));
  }

  requiresInitialPasswordChange(): boolean {
    return localStorage.getItem('debeCambiarPassword') === 'true';
  }

  login(credentials: LoginRequestDto) {
    this.isLoading.set(true);
    this.error.set(null);

    return this.authService.login(credentials).pipe(
      tap((response) => {
        this.setSession(response.data);
        this.isLoading.set(false);
        if (response.data.debeCambiarPassword) {
          this.router.navigate(['/auth/cambiar-password-inicial']).catch(() => {});
        } else {
          this.router.navigate([this.homeRoute()]).catch(() => {});
        }
      }),
      catchError((err) => {
        this.isLoading.set(false);
        const msg = err.error?.message ?? 'Credenciales incorrectas o servidor no disponible';
        this.error.set(msg);
        return throwError(() => err);
      })
    );
  }

  setSession(data: AuthResponseDto) {
    this.accessToken.set(data.accessToken);
    this.user.set(data.user);
    if (data.accessToken) {
      localStorage.setItem('accessToken', data.accessToken);
    }
    if (data.user) {
      localStorage.setItem('user', JSON.stringify(data.user));
    }
    if (data.refreshToken) {
      localStorage.setItem('refreshToken', data.refreshToken);
    }
    if (data.debeCambiarPassword) {
      localStorage.setItem('debeCambiarPassword', 'true');
    } else {
      localStorage.removeItem('debeCambiarPassword');
    }
    const expirada = !!data.passwordExpirada;
    this.passwordExpirada.set(expirada);
    if (expirada) {
      localStorage.setItem('passwordExpirada', 'true');
    } else {
      localStorage.removeItem('passwordExpirada');
    }
  }

  clearSession() {
    this.accessToken.set(null);
    this.user.set(null);
    this.passwordExpirada.set(false);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('debeCambiarPassword');
    localStorage.removeItem('passwordExpirada');
  }

  marcarPasswordCambiado() {
    this.passwordExpirada.set(false);
    localStorage.removeItem('debeCambiarPassword');
    localStorage.removeItem('passwordExpirada');
  }

  logout() {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      this.authService
        .logout({ refreshToken })
        .pipe(
          catchError(() => of(null)),
          finalize(() => {
            this.clearSession();
            void this.router.navigate(['/auth/login']).catch(() => {});
          })
        )
        .subscribe();
      return;
    }
    this.clearSession();
    void this.router.navigate(['/auth/login']).catch(() => {});
  }

  homeRoute(): string {
    if (this.hasAnyRole(ADMIN_ROUTE_ACCESS.dashboard)) return '/admin/dashboard';
    return '/admin/perfil';
  }
}
