import { Component, computed, EventEmitter, inject, Input, OnChanges, OnDestroy, Output, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { EvaluacionService, ImportacionCneb } from '../../core/services/evaluacion.service';
import { UiPaginacionComponent, paginarRegistros } from './ui-paginacion.component';
@Component({
    selector: 'app-carga-planilla', standalone: true,
    imports: [UiPaginacionComponent],
    template: `<section class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl border border-ui-border bg-ui-surface p-5 font-sans text-ui-text shadow-2xs" aria-label="Importar planilla CNEB">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-ui-border pb-3">
      <div>
        <h2 class="m-0 text-base font-extrabold text-[#14213d]">Importación masiva de calificaciones (CSV o Excel)</h2>
        <p class="m-0 mt-0.5 text-xs text-slate-600">Sigue los 3 pasos en orden. Conserva el DNI como texto para mantener sus 8 dígitos.</p>
      </div>
      @if (!contextoValido) {
        <span class="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">Primero selecciona Periodo, Grado, Sección, Curso y Competencia arriba</span>
      }
    </div>
    <div class="grid gap-3 md:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
        <span class="block text-xs font-bold text-[#14213d]">Paso 1 · Descargar plantilla</span>
        <p class="m-0 text-[11px] text-slate-600">Contiene la lista de estudiantes y códigos exactos.</p>
        <button type="button" class="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-[#14213d] hover:bg-slate-100 cursor-pointer disabled:opacity-50" [disabled]="!contextoValido || procesando()" (click)="plantilla()">⬇ Descargar plantilla CSV</button>
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
        <span class="block text-xs font-bold text-[#14213d]">Paso 2 · Subir archivo (.csv o .xlsx)</span>
        <input type="file" accept=".csv,.xlsx" [disabled]="!contextoValido || procesando()" (change)="seleccionar($event)" class="block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-[#173B67] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white cursor-pointer" />
        @if (archivo) { <span class="block text-[11px] font-semibold text-emerald-700 truncate">Archivo listo: {{ archivo.name }}</span> }
      </div>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
        <span class="block text-xs font-bold text-[#14213d]">Paso 3 · Validar y guardar</span>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="min-h-10 flex-1 rounded-xl border border-sky-300 bg-sky-50 px-3 text-xs font-bold text-sky-900 cursor-pointer disabled:opacity-50" [disabled]="!archivo || procesando()" (click)="enviar(false)">1. Validar</button>
          <button type="button" class="min-h-10 flex-1 rounded-xl bg-ui-action px-3 text-xs font-bold text-ui-action-text cursor-pointer disabled:opacity-50" [disabled]="!vista() || procesando()" (click)="enviar(true)">2. Confirmar carga</button>
        </div>
      </div>
    </div>
    <p role="status">{{ procesando() ? 'Procesando planilla…' : mensaje() }}</p>
    @for (error of errores(); track error.campo) { <p role="alert" class="text-sm text-ui-error-text">{{ error.campo }}: {{ error.mensaje }}</p> }
    @if (vista(); as datos) {
      <p>{{ datos.filasValidadas }} filas validadas. Todavía no se guardaron cambios.</p>
      <div class="overflow-hidden rounded-lg border border-ui-border">
        <div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead><tr><th>Fila</th><th>DNI</th><th>Estudiante</th><th>Competencia</th><th>Nota</th><th>Conclusión</th></tr></thead><tbody>
          @for (fila of filasPaginadas(); track fila.fila) { <tr class="border-t border-ui-border"><td class="p-2">{{ fila.fila }}</td><td>{{ fila.dni }}</td><td>{{ fila.estudiante }}</td><td>{{ fila.competenciaId }}</td><td>{{ fila.nota }}</td><td>{{ fila.conclusion }}</td></tr> }
        </tbody></table></div>
        <ui-paginacion
          [totalRegistros]="datos.filas.length"
          [paginaActual]="paginaVista()"
          [tamanoPagina]="10"
          etiqueta="filas validadas"
          ariaLabel="Paginación de previsualización de planilla"
          (cambioPagina)="paginaVista.set($event)"
        />
      </div>
    }
  </section>`
})
export class CargaPlanillaComponent implements OnChanges, OnDestroy {
    private readonly servicio = inject(EvaluacionService);
    @Input()
    asignacionId = 0;
    @Input()
    periodoId = 0;
    @Input()
    seccionId = 0;
    @Input()
    competenciaId = 0;
    @Output()
    readonly completada = new EventEmitter<number>();
    archivo: File | null = null;
    readonly vista = signal<ImportacionCneb | null>(null);
    readonly paginaVista = signal<number>(1);
    readonly filasPaginadas = computed(() => paginarRegistros(this.vista()?.filas ?? [], this.paginaVista(), 10));
    readonly procesando = signal(false);
    readonly mensaje = signal('');
    readonly errores = signal<Array<{
        campo: string;
        mensaje: string;
    }>>([]);
    private peticion?: Subscription;
    get contextoValido(): boolean { return !!(this.asignacionId && this.periodoId && this.seccionId && this.competenciaId); }
    ngOnChanges(): void { this.peticion?.unsubscribe(); this.archivo = null; this.vista.set(null); this.errores.set([]); this.mensaje.set(''); this.procesando.set(false); }
    ngOnDestroy(): void { this.peticion?.unsubscribe(); }
    seleccionar(event: Event): void {
        this.vista.set(null);
        this.errores.set([]);
        this.mensaje.set('');
        const input = event.target as HTMLInputElement;
        const archivo = input.files?.[0];
        this.archivo = null;
        if (!archivo)
            return;
        if (!/\.(csv|xlsx)$/i.test(archivo.name) || archivo.size > 5 * 1024 * 1024 || archivo.size === 0) {
            this.mensaje.set('Adjunta una planilla CSV o XLSX válida, de hasta 5 MB.');
            input.value = '';
            return;
        }
        this.archivo = archivo;
    }
    enviar(confirmar: boolean): void {
        if (!this.archivo || !this.contextoValido || this.procesando() || (confirmar && !this.vista()))
            return;
        this.procesando.set(true);
        this.errores.set([]);
        this.mensaje.set('');
        this.peticion = this.servicio.importarPlanilla(this.archivo, this.periodoId, this.seccionId, this.asignacionId, confirmar).subscribe({
            next: resultado => {
                this.procesando.set(false);
                if (confirmar) {
                    this.vista.set(null);
                    this.archivo = null;
                    this.mensaje.set(`${resultado.filasProcesadas} calificaciones guardadas.`);
                    this.completada.emit(resultado.filasProcesadas);
                }
                else
                    this.vista.set(resultado);
            },
            error: error => {
                this.procesando.set(false);
                this.vista.set(null);
                this.mensaje.set(error?.error?.message ?? 'No se pudo procesar la planilla. No se confirmaron cambios.');
                this.errores.set(Object.entries(error?.error?.validationErrors ?? {}).map(([campo, mensaje]) => ({ campo, mensaje: String(mensaje) })));
            }
        });
    }
    plantilla(): void {
        if (!this.contextoValido)
            return;
        this.servicio.descargarPlantilla(this.asignacionId, this.periodoId, this.competenciaId).subscribe({
            next: blob => guardarDescarga(blob, 'plantilla_calificaciones_cneb.csv'),
            error: () => this.mensaje.set('No se pudo descargar la plantilla.')
        });
    }
}
export function guardarDescarga(blob: Blob, nombre: string): void {
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
