import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-restablecer-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="min-h-screen bg-ui-workspace flex items-center justify-center p-4 font-sans text-ui-text">
      <div class="w-full max-w-md mx-auto rounded-3xl border border-ui-border bg-ui-surface p-6 sm:p-8 shadow-[var(--ui-card-shadow)]">
        <div class="flex items-center gap-3 mb-6">
          <img class="size-11 shrink-0 rounded-full border-2 border-ui-gold bg-white object-contain p-[2px]" src="/images/shuji-kitamura-emblema.jpg" alt="Escudo de Shuji Kitamura">
          <div>
            <span class="block text-sm font-bold text-ui-text">I.E.P. Shuji Kitamura</span>
            <span class="block text-[10px] font-semibold tracking-[0.14em] text-ui-gold uppercase">Recuperación de cuenta</span>
          </div>
        </div>

        <h1 class="text-2xl font-bold tracking-tight text-ui-text mb-2">Restablecer contraseña</h1>
        <p class="text-xs leading-5 text-ui-muted mb-5">
          Ingresa tu nueva contraseña segura (mínimo 8 caracteres, mayúscula, minúscula y número).
        </p>

        @if (!token()) {
          <div role="alert" class="mb-5 rounded-xl border border-ui-error-border bg-ui-error-bg p-4 text-xs text-ui-error-text">
            El enlace de recuperación está incompleto o no contiene un token válido.
          </div>
        }

        @if (error()) {
          <div role="alert" class="mb-5 rounded-xl border border-ui-error-border bg-ui-error-bg p-3.5 text-xs text-ui-error-text">
            {{ error() }}
          </div>
        }

        @if (exito()) {
          <div role="status" class="mb-5 rounded-xl border border-ui-success-border bg-ui-success-bg p-4 text-xs text-ui-success-text">
            <strong class="block font-semibold mb-1">Contraseña restablecida</strong>
            <span>Ya puedes iniciar sesión con tu nueva contraseña.</span>
          </div>
        } @else if (token()) {
          <form (ngSubmit)="guardar()" class="space-y-4">
            <div>
              <label for="nuevoPassword" class="block text-xs font-bold text-ui-text mb-1">Nueva contraseña</label>
              <input
                id="nuevoPassword"
                type="password"
                [(ngModel)]="nuevoPassword"
                name="nuevoPassword"
                required
                autocomplete="new-password"
                class="w-full h-11 px-3.5 text-xs rounded-xl border border-ui-control-border bg-ui-surface text-ui-text"
              />
            </div>
            <div>
              <label for="confirmarPassword" class="block text-xs font-bold text-ui-text mb-1">Confirmar contraseña</label>
              <input
                id="confirmarPassword"
                type="password"
                [(ngModel)]="confirmarPassword"
                name="confirmarPassword"
                required
                autocomplete="new-password"
                class="w-full h-11 px-3.5 text-xs rounded-xl border border-ui-control-border bg-ui-surface text-ui-text"
              />
              @if (confirmarPassword && nuevoPassword !== confirmarPassword) {
                <p class="mt-1 text-[11px] text-ui-error-text">Las contraseñas no coinciden.</p>
              }
            </div>
            <button
              type="submit"
              [disabled]="guardando() || !formularioValido()"
              class="w-full h-11 rounded-xl bg-ui-action text-ui-action-text text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {{ guardando() ? 'Guardando…' : 'Guardar nueva contraseña' }}
            </button>
          </form>
        }

        <div class="mt-6 text-center">
          <a routerLink="/auth/login" class="text-xs font-semibold text-ui-action underline">Volver al inicio de sesión</a>
        </div>
      </div>
    </main>
  `
})
export class RestablecerPasswordComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly token = signal('');
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);
  readonly exito = signal(false);

  nuevoPassword = '';
  confirmarPassword = '';

  ngOnInit(): void {
    const t = this.route.snapshot.queryParamMap.get('token') ?? '';
    this.token.set(t.trim());
  }

  formularioValido(): boolean {
    return (
      !!this.token() &&
      this.nuevoPassword.length >= 8 &&
      /[A-Z]/.test(this.nuevoPassword) &&
      /[a-z]/.test(this.nuevoPassword) &&
      /[0-9]/.test(this.nuevoPassword) &&
      this.nuevoPassword === this.confirmarPassword
    );
  }

  guardar(): void {
    if (!this.formularioValido() || this.guardando()) return;
    this.guardando.set(true);
    this.error.set(null);
    this.authService
      .restablecerPassword(this.token(), this.nuevoPassword)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => this.exito.set(true),
        error: err => {
          this.error.set(err?.error?.message ?? 'No se pudo restablecer la contraseña.');
        }
      });
  }
}
