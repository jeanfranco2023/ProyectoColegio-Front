import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/services/auth.service';
import { RestablecerPasswordComponent } from './restablecer-password.component';

describe('RestablecerPasswordComponent', () => {
  it('envía token y nueva contraseña válidos y muestra confirmación', () => {
    const authService = {
      restablecerPassword: vi.fn(() => of({ success: true, status: 200, data: null, message: 'OK' })),
    };

    TestBed.configureTestingModule({
      imports: [RestablecerPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ token: 'tok-abc-123' }) } },
        },
      ],
    });

    const fixture = TestBed.createComponent(RestablecerPasswordComponent);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.nuevoPassword = 'ClaveSegura2026';
    cmp.confirmarPassword = 'ClaveSegura2026';

    expect(cmp.formularioValido()).toBe(true);
    cmp.guardar();

    expect(authService.restablecerPassword).toHaveBeenCalledWith('tok-abc-123', 'ClaveSegura2026');
    expect(cmp.exito()).toBe(true);
  });

  it('muestra error si el backend rechaza el token vencido o reutilizado', () => {
    const authService = {
      restablecerPassword: vi.fn(() =>
        throwError(() => ({ error: { message: 'El enlace de recuperación es inválido o ha expirado.' } }))
      ),
    };

    TestBed.configureTestingModule({
      imports: [RestablecerPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ token: 'tok-usado' }) } },
        },
      ],
    });

    const fixture = TestBed.createComponent(RestablecerPasswordComponent);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.nuevoPassword = 'ClaveSegura2026';
    cmp.confirmarPassword = 'ClaveSegura2026';

    cmp.guardar();

    expect(cmp.exito()).toBe(false);
    expect(cmp.error()).toContain('inválido o ha expirado');
  });
});
