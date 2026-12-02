import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../services/auth.service';
import { AuthStore } from './auth.store';

describe('AuthStore - logout', () => {
  let authService: { logout: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };
  let store: AuthStore;

  beforeEach(() => {
    localStorage.clear();
    authService = {
      logout: vi.fn(() => of({ success: true, status: 200, data: null, message: 'OK' })),
    };
    router = {
      navigate: vi.fn(() => Promise.resolve(true)),
    };

    TestBed.configureTestingModule({
      providers: [
        AuthStore,
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    });

    store = TestBed.inject(AuthStore);
  });

  it('llama al backend con el refresh token, limpia localStorage y navega al login', () => {
    localStorage.setItem('accessToken', 'mock-access-token');
    localStorage.setItem('refreshToken', 'mock-refresh-token');
    localStorage.setItem('user', JSON.stringify({ id: 1, username: 'admin' }));

    store.logout();

    expect(authService.logout).toHaveBeenCalledWith({ refreshToken: 'mock-refresh-token' });
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('si falla la red en logout, igualmente limpia la sesión y navega al login', () => {
    authService.logout = vi.fn(() => throwError(() => new Error('Error de red')));
    localStorage.setItem('accessToken', 'mock-access-token');
    localStorage.setItem('refreshToken', 'mock-refresh-token');

    store.logout();

    expect(authService.logout).toHaveBeenCalledWith({ refreshToken: 'mock-refresh-token' });
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('si no hay refresh token, limpia directamente y navega al login', () => {
    localStorage.setItem('accessToken', 'mock-access-token');

    store.logout();

    expect(authService.logout).not.toHaveBeenCalled();
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('persiste y limpia el indicador passwordExpirada al iniciar sesión y al completar el cambio', () => {
    store.setSession({
      accessToken: 'acc',
      refreshToken: 'ref',
      tokenType: 'Bearer',
      expiresIn: 900000,
      debeCambiarPassword: true,
      passwordExpirada: true,
      user: {
        id: 1,
        username: 'docente',
        email: 'docente@shuji.edu.pe',
        activo: true,
        roles: [{ id: 2, codigo: 'DOCENTE', nombre: 'Docente' }],
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    });

    expect(store.passwordExpirada()).toBe(true);
    expect(store.requiresInitialPasswordChange()).toBe(true);

    store.marcarPasswordCambiado();
    expect(store.passwordExpirada()).toBe(false);
    expect(store.requiresInitialPasswordChange()).toBe(false);
  });

  it('separa interfaces con rolActivo y requiere selección cuando el usuario tiene múltiples roles', () => {
    sessionStorage.clear();
    store.setSession({
      accessToken: 'acc',
      refreshToken: 'ref',
      tokenType: 'Bearer',
      expiresIn: 900000,
      debeCambiarPassword: false,
      user: {
        id: 2,
        username: 'docente.padre',
        email: 'docente.padre@shuji.edu.pe',
        activo: true,
        roles: [
          { id: 3, codigo: 'DOCENTE', nombre: 'Docente' },
          { id: 4, codigo: 'APODERADO', nombre: 'Apoderado' },
        ],
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    });

    expect(store.requiereSeleccionPerfil()).toBe(true);
    expect(store.rolesActivos()).toEqual(['DOCENTE', 'APODERADO']);

    store.seleccionarRolActivo('APODERADO');
    expect(store.requiereSeleccionPerfil()).toBe(false);
    expect(store.hasRole('APODERADO')).toBe(true);
    expect(store.hasRole('DOCENTE')).toBe(false);
    expect(store.homeRouteForRole('APODERADO')).toBe('/admin/portal-apoderado');

    store.seleccionarRolActivo('DOCENTE');
    expect(store.hasRole('DOCENTE')).toBe(true);
    expect(store.hasRole('APODERADO')).toBe(false);
    expect(store.homeRouteForRole('DOCENTE')).toBe('/admin/dashboard');

    store.clearSession();
    expect(store.rolActivo()).toBeNull();
  });
});
