import { FormatoEntradaDirective } from '../../shared/ui/formato-entrada.directive';
import { Component, computed, ElementRef, inject, signal, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConvivenciaService } from '../../core/services/convivencia.service';
import { AcademicoService } from '../../core/services/academico.service';
import { GradoResponseDto, NivelResponseDto, SeccionResponseDto } from '../../core/models/academico.model';
import { HijoPortalDto, PortalFamiliarService } from '../../core/services/portal-familiar.service';
import { UiDatePePipe } from '../../shared/ui/ui-date-pe.pipe';
import { UiCalendarComponent } from '../../shared/ui/ui-calendar.component';
import { UiPaginacionComponent, paginarRegistros } from '../../shared/ui/ui-paginacion.component';
import { UiSelectComponent, UiSelectOption } from '../../shared/ui/ui-select.component';
import { compararGradosPorSecuenciaInstitucional, compararNivelesInstitucional, obtenerLetrasSeccionUnicas } from '../../core/utils/ordenamiento-grados';
import { AuthStore } from '../../core/state/auth.store';
import { ActualizarEstadoIncidenciaRequestDto, EstadoIncidencia, HistorialEstadoIncidenciaResponseDto } from '../../core/models/convivencia.model';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface IncidenciaEscolar {
  id: number;
  matriculaId: number;
  nombreEstudiante?: string;
  nivelNombre?: string;
  gradoNombre?: string;
  seccionLetra?: string;
  seccionEtiqueta?: string;
  fecha: string;
  tipoFalta: string;
  descripcion: string;
  reportadoPor: string;
  citacionPadre: boolean | null;
  estado: EstadoIncidencia;
}

@Component({
  selector: 'app-convivencia',
  standalone: true,
  imports: [FormatoEntradaDirective, CommonModule, FormsModule, UiDatePePipe, UiCalendarComponent, UiPaginacionComponent, UiSelectComponent],
  template: `
    <div class="space-y-6 min-w-0 font-inter text-[#172b4d] adm-shell-ctrl adm-shell-ta">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t-[3px] border-[#c49a58]/50 pt-3">
        <div>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#14213d] tracking-[-.025em]">Convivencia Escolar & Tutoría</h2>
          <p class="text-sm text-[#59677a] mt-1">
            Libro de incidencias, seguimiento formativo de estudiantes y citaciones registradas en la base de datos.
          </p>
        </div>
        @if (puedeRegistrar()) {
          <div class="flex items-center gap-3">
            <button
              type="button"
              (click)="nuevaIncidencia()"
              class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs !text-[11px] sm:!text-[11px] shadow-lg shadow-blue-600/30 transition flex items-center gap-2 cursor-pointer max-[640px]:w-full box-border inline-flex min-w-0 !min-h-[44px] items-center justify-center gap-2 font-sans text-sm font-semibold leading-[1.25] text-center align-middle max-[639px]:!min-h-[44px]"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>Registrar Incidencia en BD</span>
            </button>
          </div>
        } @else if (puedeGestionarEstados()) {
          <span class="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">Gestión de incidencias</span>
        } @else {
          <span class="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">Consulta</span>
        }
      </div>

      @if (error()) { <p class="text-[#b91c1c] text-sm rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 m-0" role="alert">{{ error() }}</p> }
      @if (mensaje()) { <p class="text-emerald-700 text-sm rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 m-0" role="status">{{ mensaje() }}</p> }

      <!-- DIALOG: REGISTRAR INCIDENCIA -->
      <dialog #incidenciaDialog class="box-border w-[min(680px,calc(100vw-24px))] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-24px)] overflow-hidden border border-[#e4eaf3] rounded-[22px] bg-white text-[#14213d] p-0 shadow-[0_28px_90px_rgb(15_31_57_/_28%)] backdrop:bg-[rgb(12_24_43_/_46%)] backdrop:backdrop-blur-[3px] max-[639px]:w-[calc(100vw-16px)] max-[639px]:max-w-[calc(100vw-16px)] max-[639px]:max-h-[calc(100dvh-16px)] max-[639px]:rounded-[18px] !w-[min(640px,calc(100vw_-_24px))] !max-w-[calc(100vw_-_24px)] !max-h-[calc(100dvh_-_24px)] !overflow-auto" aria-labelledby="incidencia-dialog-title">
        <div class="flex max-h-[calc(100dvh-24px)] min-h-0 flex-col">
          <header class="flex flex-[0_0_auto] items-center justify-between gap-4 border-b border-[#e5eaf2] px-6 py-5 adm-hd-navy max-[639px]:p-4">
            <div>
              <h3 id="incidencia-dialog-title" class="tracking-[-.025em]">Registrar incidencia escolar</h3>
              <p>Busca al estudiante por nombre o DNI, verifica su grado y sección y documenta el hecho.</p>
            </div>
            <button type="button" class="min-h-11 rounded-xl border border-[#e5eaf2] bg-[#f5f7fb] px-4 font-semibold text-[#334155] !grid !h-11 !w-11 !min-h-11 !min-w-11 !flex-none !place-items-center !p-0 !font-[650]" (click)="cerrarDialogo()" aria-label="Cerrar">✕</button>
          </header>
          <form (ngSubmit)="registrar()" class="flex min-h-0 flex-[1_1_auto] flex-col" novalidate>
            <div class="min-h-0 flex-[1_1_auto] overflow-auto overscroll-contain px-6 py-5 max-[639px]:p-4 space-y-4">
              @if (error()) { <p id="incidencia-form-error" class="m-0 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3 py-[10px] text-xs text-[#b91c1c]" role="alert">{{ error() }}</p> }

              <!-- Búsqueda de estudiante por nombre o DNI -->
              <div class="rounded-xl border border-[#dce4ef] bg-[#f8fafc] p-3.5 space-y-3">
                <div>
                  <label for="buscar-alumno-incidencia" class="block text-xs font-semibold text-[#475569] mb-1">Buscar estudiante por nombre o DNI</label>
                  <input
                    id="buscar-alumno-incidencia"
                    type="search"
                    [ngModel]="busquedaEstudianteModal()"
                    (ngModelChange)="busquedaEstudianteModal.set($event)"
                    name="buscarAlumnoIncidencia"
                    placeholder="Escribe apellidos, nombres o DNI (8 dígitos)"
                    aria-describedby="buscar-alumno-incidencia-help"
                    class="w-full min-h-[44px] rounded-xl border border-[#d9e1ec] bg-white px-3 py-2 text-xs text-[#14213d] focus:border-[#5b83d6] focus:outline-none"
                  />
                  <span id="buscar-alumno-incidencia-help" class="text-[11px] text-slate-500 mt-1 block">Selecciona un estudiante para autocompletar su matrícula, grado y sección.</span>
                </div>

                @if (estudiantesSugeridosModal().length > 0) {
                  <div class="max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
                    @for (al of estudiantesSugeridosModal(); track al.matriculaId) {
                      <button
                        type="button"
                        (click)="seleccionarEstudianteModal(al)"
                        class="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 flex items-center justify-between gap-2 transition cursor-pointer"
                        [class.bg-blue-50]="matriculaId === al.matriculaId"
                      >
                        <span class="font-semibold text-[#14213d]">{{ al.nombres }} {{ al.apellidoPaterno }} {{ al.apellidoMaterno }} <span class="font-normal text-slate-500">· DNI {{ al.numeroDocumento }}</span></span>
                        <span class="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">{{ al.nivel }} · {{ al.grado }} "{{ al.seccion }}"</span>
                      </button>
                    }
                  </div>
                }

                @if (estudianteSeleccionadoModal(); as sel) {
                  <div class="rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2" role="status">
                    <div>
                      <span class="font-bold block">{{ sel.nombres }} {{ sel.apellidoPaterno }} {{ sel.apellidoMaterno }}</span>
                      <span class="text-[11px] text-emerald-800">DNI {{ sel.numeroDocumento }} · Matrícula #{{ sel.matriculaId }}</span>
                    </div>
                    <span class="rounded-lg bg-white border border-emerald-300 px-2.5 py-1 text-xs font-extrabold text-emerald-900">
                      {{ sel.nivel }} · {{ sel.grado }} "{{ sel.seccion }}"
                    </span>
                  </div>
                }
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="incidencia-matricula-id" class="block min-w-0 text-xs font-semibold leading-normal text-[#475569] mb-1">Matrícula ID *</label>
                  <input
                    id="incidencia-matricula-id"
                    appFormatoEntrada="entero"
                    type="number"
                    [(ngModel)]="matriculaId"
                    name="matricula"
                    min="1"
                    required
                    aria-describedby="incidencia-matricula-error"
                    class="w-full min-w-0 !min-h-[46px] max-w-full border px-3 py-[10px] !border-[#d9e1ec] rounded-xl !bg-white !text-[#14213d] transition-colors focus:border-[#5b83d6] focus:outline-none focus:shadow-[0_0_0_3px_rgb(59_110_214_/_13%)] max-[639px]:text-base !font-[650]"
                  />
                  @if (intentoEnvio() && (!matriculaId || matriculaId < 1)) {
                    <p id="incidencia-matricula-error" class="mt-1 text-xs font-semibold text-[#b91c1c]" role="alert">Seleccione un estudiante o indique un ID de matrícula válido.</p>
                  } @else {
                    <span id="incidencia-matricula-error" class="sr-only">Identificador numérico de la matrícula del alumno</span>
                  }
                </div>

                <div>
                  <label for="incidencia-fecha" class="block min-w-0 text-xs font-semibold leading-normal text-[#475569] mb-1">Fecha *</label>
                  <app-ui-calendar id="incidencia-fecha" [(ngModel)]="fechaIncidencia" name="fecha" [required]="true" aria-label="Fecha de incidencia"></app-ui-calendar>
                </div>

                <div class="sm:col-span-2">
                  <label for="incidencia-tipo-falta" class="block min-w-0 text-xs font-semibold leading-normal text-[#475569] mb-1">Tipo de falta *</label>
                  <select
                    id="incidencia-tipo-falta"
                    [(ngModel)]="tipoFalta"
                    name="tipoFalta"
                    class="w-full min-w-0 !min-h-[46px] max-w-full border px-3 py-[10px] !border-[#d9e1ec] rounded-xl !bg-white !text-[#14213d] transition-colors focus:border-[#5b83d6] focus:outline-none focus:shadow-[0_0_0_3px_rgb(59_110_214_/_13%)] max-[639px]:text-base !font-[650]"
                  >
                    <option value="LEVE">Leve</option>
                    <option value="GRAVE">Grave</option>
                    <option value="MUY_GRAVE">Muy grave</option>
                  </select>
                </div>

                <div class="sm:col-span-2">
                  <label for="incidencia-descripcion" class="block min-w-0 text-xs font-semibold leading-normal text-[#475569] mb-1">Descripción objetiva del hecho *</label>
                  <textarea
                    id="incidencia-descripcion"
                    [(ngModel)]="descripcion"
                    name="descripcion"
                    required
                    maxlength="10000"
                    rows="4"
                    placeholder="Describe lo ocurrido con lenguaje formativo y objetivo"
                    aria-describedby="incidencia-descripcion-error"
                    class="w-full min-w-0 max-w-full border px-3 py-[10px] !border-[#d9e1ec] rounded-xl !bg-white !text-[#14213d] transition-colors focus:border-[#5b83d6] focus:outline-none focus:shadow-[0_0_0_3px_rgb(59_110_214_/_13%)] max-[639px]:text-base resize-y !min-h-[110px] !font-[650]"
                  ></textarea>
                  @if (intentoEnvio() && !descripcion.trim()) {
                    <p id="incidencia-descripcion-error" class="mt-1 text-xs font-semibold text-[#b91c1c]" role="alert">Ingresa una descripción objetiva de la incidencia.</p>
                  } @else {
                    <span id="incidencia-descripcion-error" class="sr-only">Relato objetivo de la incidencia escolar</span>
                  }
                </div>

                <div class="sm:col-span-2">
                  <label for="incidencia-requiere-citacion" class="inline-flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
                    <input id="incidencia-requiere-citacion" type="checkbox" class="w-[18px] accent-[#2563eb] !font-[650]" [(ngModel)]="requiereCitacion" name="requiereCitacion" />
                    <span>Requiere citación al apoderado</span>
                  </label>
                </div>
              </div>
            </div>
            <footer class="sticky bottom-0 z-[1] flex flex-[0_0_auto] flex-wrap justify-end gap-[10px] border-t border-[#e5eaf2] bg-white px-6 py-[14px] max-[639px]:px-4 max-[639px]:py-3 adm-mob-btns">
              <button type="button" class="rounded-xl border border-[#e5eaf2] bg-[#f5f7fb] px-4 font-semibold text-[#334155] max-[640px]:w-full box-border inline-flex min-w-0 !min-h-[44px] items-center justify-center gap-2 font-sans text-sm font-semibold leading-[1.25] text-center align-middle max-[639px]:!min-h-[44px]" (click)="cerrarDialogo()">Cancelar</button>
              <button type="submit" [disabled]="guardando()" class="rounded-xl bg-[#2563eb] px-[18px] font-bold text-white shadow-[0_8px_18px_rgb(37_99_235_/_18%)] disabled:cursor-wait disabled:opacity-[.55] max-[640px]:w-full box-border inline-flex min-w-0 !min-h-[44px] items-center justify-center gap-2 font-sans text-sm font-semibold leading-[1.25] text-center align-middle max-[639px]:!min-h-[44px]">{{ guardando() ? 'Guardando…' : 'Registrar incidencia' }}</button>
            </footer>
          </form>
        </div>
      </dialog>

      <!-- DIALOG: GESTIÓN DE ESTADO -->
      <dialog #gestionDialog class="!fixed !left-1/2 !top-1/2 !m-0 !-translate-x-1/2 !-translate-y-1/2 box-border h-fit w-[min(620px,calc(100vw-32px))] max-w-[calc(100vw-32px)] max-h-[calc(100dvh-32px)] overflow-auto rounded-2xl border border-[#dce4ef] bg-white p-0 text-[#14213d] shadow-[0_24px_64px_rgb(15_31_57_/_22%)] backdrop:bg-[rgb(15_31_57_/_42%)] backdrop:backdrop-blur-[2px]" aria-labelledby="gestion-dialog-title">
        <form (ngSubmit)="confirmarGestion()" class="space-y-5 p-6 max-[639px]:space-y-4 max-[639px]:p-4" novalidate>
          <header class="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div class="min-w-0">
              <h3 id="gestion-dialog-title" class="m-0 text-lg font-bold tracking-tight text-[#14213d]">{{ estadoNuevo() === 'ATENDIDA' ? 'Registrar atención' : 'Cerrar caso' }}</h3>
              <p class="mb-0 mt-1 text-sm text-slate-600">{{ incidenciaSeleccionada()?.nombreEstudiante }} · Incidencia #{{ incidenciaSeleccionada()?.id }}</p>
            </div>
            <button type="button" class="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50" (click)="cerrarGestion()" aria-label="Cerrar">✕</button>
          </header>
          <div class="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm" aria-label="Transición de estado">
            <span class="rounded-full bg-white px-3 py-1 font-semibold text-slate-700">{{ incidenciaSeleccionada()?.estado }}</span>
            <span aria-hidden="true" class="text-slate-400">→</span>
            <span class="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-800">{{ estadoNuevo() }}</span>
            <span class="ml-auto text-xs text-slate-500">Responsable y hora registrados automáticamente</span>
          </div>
          @if (estadoNuevo() === 'CERRADA') {
            <p class="m-0 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-900">
              Cierra el caso cuando el resultado esté comprobado. Si todavía requiere seguimiento, conserva el estado «ATENDIDA».
            </p>
          }
          @if (error()) { <p class="m-0 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{{ error() }}</p> }
          <div>
            <label for="gestion-observacion" class="block text-sm font-semibold text-slate-800">
              {{ estadoNuevo() === 'CERRADA' ? 'Acción final realizada' : 'Acción realizada' }} *
            </label>
            <span id="gestion-observacion-help" class="mt-1 block text-xs font-normal leading-relaxed text-slate-500">Describe la medida aplicada y cómo se llevó a cabo (mínimo 12 caracteres).</span>
            <textarea
              id="gestion-observacion"
              [(ngModel)]="observacionGestion"
              name="observacionGestion"
              required
              minlength="12"
              [attr.maxlength]="estadoNuevo() === 'CERRADA' ? 350 : 1000"
              rows="3"
              aria-describedby="gestion-observacion-help"
              placeholder="Ej.: se realizó una conversación restaurativa y se acordaron medidas concretas."
              class="mt-2 block min-h-24 w-full resize-y rounded-xl border border-slate-300 p-3 font-normal leading-relaxed focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            ></textarea>
            <span class="mt-1 block text-right text-xs font-normal text-slate-500">{{ observacionGestion.length }} / {{ estadoNuevo() === 'CERRADA' ? 350 : 1000 }} caracteres</span>
          </div>
          @if (estadoNuevo() === 'CERRADA') {
            <div class="space-y-4 border-t border-slate-100 pt-4">
              <div>
                <label for="gestion-resultado-cierre" class="block text-sm font-semibold text-slate-800">Resultado verificado *</label>
                <span id="gestion-resultado-help" class="mt-1 block text-xs font-normal leading-relaxed text-slate-500">¿Qué evidencia permite confirmar que el caso quedó resuelto? (mínimo 15 caracteres)</span>
                <textarea
                  id="gestion-resultado-cierre"
                  [(ngModel)]="resultadoCierre"
                  name="resultadoCierre"
                  required
                  minlength="15"
                  maxlength="300"
                  rows="3"
                  aria-describedby="gestion-resultado-help"
                  placeholder="Describe el acuerdo cumplido, el cambio observado o la medida completada."
                  class="mt-2 block min-h-24 w-full resize-y rounded-xl border border-slate-300 p-3 font-normal leading-relaxed focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                ></textarea>
                <span class="mt-1 block text-right text-xs font-normal text-slate-500">{{ resultadoCierre.length }} / 300 caracteres</span>
              </div>
              <div>
                <label for="gestion-participantes" class="block text-sm font-semibold text-slate-800">Participantes <span class="font-normal text-slate-500">(opcional)</span></label>
                <input
                  id="gestion-participantes"
                  [(ngModel)]="participantesCierre"
                  name="participantesCierre"
                  maxlength="120"
                  placeholder="Ej.: auxiliar, tutor y estudiante"
                  class="mt-2 block min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 font-normal focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label for="gestion-comunicacion-apoderado" class="block text-sm font-semibold text-slate-800">
                  {{ incidenciaSeleccionada()?.citacionPadre === true ? 'Constancia de comunicación con la familia *' : 'Comunicación con la familia (opcional)' }}
                </label>
                <span id="gestion-comunicacion-help" class="mt-1 block text-xs font-normal leading-relaxed text-slate-500">Indica fecha, medio y resultado del contacto, si corresponde.</span>
                <textarea
                  id="gestion-comunicacion-apoderado"
                  [(ngModel)]="comunicacionApoderadoCierre"
                  name="comunicacionApoderadoCierre"
                  [required]="incidenciaSeleccionada()?.citacionPadre === true"
                  maxlength="130"
                  rows="2"
                  aria-describedby="gestion-comunicacion-help"
                  placeholder="Ej.: apoderado informado por llamada el 14/10; confirmó el acuerdo."
                  class="mt-2 block min-h-20 w-full resize-y rounded-xl border border-slate-300 p-3 font-normal leading-relaxed focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                ></textarea>
              </div>
            </div>
          }
          <footer class="flex justify-end gap-2 border-t border-slate-100 pt-4 adm-mob-btns-sm">
            <button type="button" class="min-h-11 rounded-xl border border-slate-200 px-4 font-semibold text-slate-700 hover:bg-slate-50" (click)="cerrarGestion()">Cancelar</button>
            <button type="submit" [disabled]="guardandoCambio()" class="min-h-11 rounded-xl bg-blue-700 px-4 font-semibold text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-50">{{ guardandoCambio() ? 'Guardando…' : estadoNuevo() === 'CERRADA' ? 'Cerrar caso con auditoría' : 'Guardar atención' }}</button>
          </footer>
        </form>
      </dialog>

      <!-- DIALOGOS DE RESPALDO / MÓVIL -->
      <dialog #historialDialog class="!fixed !left-1/2 !top-1/2 !m-0 !-translate-x-1/2 !-translate-y-1/2 box-border h-fit w-[min(700px,calc(100vw-32px))] max-w-[calc(100vw-32px)] max-h-[calc(100dvh-32px)] overflow-auto rounded-2xl border border-[#dce4ef] bg-white p-0 text-[#14213d] shadow-[0_24px_64px_rgb(15_31_57_/_22%)] backdrop:bg-[rgb(15_31_57_/_42%)] backdrop:backdrop-blur-[2px]" aria-labelledby="historial-dialog-title">
        <section class="space-y-5 p-6 max-[639px]:space-y-4 max-[639px]:p-4">
          <header class="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div class="min-w-0">
              <h3 id="historial-dialog-title" class="m-0 text-lg font-bold tracking-tight text-[#14213d]">Historial de la incidencia</h3>
              <div class="mt-2 flex flex-wrap items-center gap-2 text-sm">
                <span class="font-semibold text-slate-800">{{ incidenciaHistorial()?.nombreEstudiante }}</span>
                <span class="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">Incidencia #{{ incidenciaHistorial()?.id }}</span>
              </div>
            </div>
            <div class="flex shrink-0 items-start gap-3">
              <span class="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">{{ incidenciaHistorial()?.estado }}</span>
              <button type="button" class="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50" (click)="cerrarHistorial()" aria-label="Cerrar">✕</button>
            </div>
          </header>
          @if (errorHistorial()) { <p class="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{{ errorHistorial() }}</p> }
          <footer class="flex justify-end border-t border-slate-100 pt-4"><button type="button" class="rounded-xl border border-slate-200 px-4 font-semibold text-slate-700 hover:bg-slate-50" (click)="cerrarHistorial()">Cerrar</button></footer>
        </section>
      </dialog>

      @if (puedeConsultarListado()) {
      <!-- Barra de Filtros con Contador de Casos -->
      <section class="rounded-2xl border border-ui-divider bg-ui-surface-soft p-4 shadow-sm space-y-3" aria-label="Filtros de incidencias">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label for="filtro-convivencia-busqueda" class="block text-xs font-semibold text-ui-muted mb-1">Buscar alumno</label>
            <input
              id="filtro-convivencia-busqueda"
              type="search"
              [ngModel]="busquedaTexto()"
              (ngModelChange)="busquedaTexto.set($event)"
              placeholder="Nombre o matrícula"
              class="w-full min-h-11 rounded-xl border border-slate-200/95 bg-ui-surface px-3 text-sm text-ui-text focus:border-ui-focus focus:outline-none"
            />
          </div>

          <div>
            <label for="filtro-convivencia-nivel" class="block text-xs font-semibold text-ui-muted mb-1">Nivel</label>
            <app-ui-select
              id="filtro-convivencia-nivel"
              ariaLabel="Nivel educativo"
              [options]="opcionesNivelConv()"
              [ngModel]="filtroNivel()"
              (ngModelChange)="alCambiarNivelConv($event)"
              placeholder="Todos los niveles"
            />
          </div>

          <div>
            <label for="filtro-convivencia-grado" class="block text-xs font-semibold text-ui-muted mb-1">Grado</label>
            <app-ui-select
              id="filtro-convivencia-grado"
              ariaLabel="Grado escolar"
              [options]="opcionesGradoConv()"
              [ngModel]="filtroGrado()"
              (ngModelChange)="alCambiarGradoConv($event)"
              [disabled]="filtroNivel() === 'TODOS'"
              [placeholder]="filtroNivel() === 'TODOS' ? 'Selecciona un nivel primero' : 'Todos los grados'"
            />
          </div>

          <div>
            <label for="filtro-convivencia-seccion" class="block text-xs font-semibold text-ui-muted mb-1">Sección</label>
            <app-ui-select
              id="filtro-convivencia-seccion"
              ariaLabel="Sección"
              [options]="opcionesSeccionConv()"
              [ngModel]="filtroSeccion()"
              (ngModelChange)="filtroSeccion.set($event); paginaActual.set(1)"
              [disabled]="filtroNivel() === 'TODOS' || filtroGrado() === 'TODOS'"
              [placeholder]="filtroGrado() === 'TODOS' ? 'Selecciona un grado primero' : 'Todas las secciones'"
            />
          </div>

          <div>
            <label for="filtro-convivencia-estado" class="block text-xs font-semibold text-ui-muted mb-1">Estado del caso</label>
            <app-ui-select
              id="filtro-convivencia-estado"
              ariaLabel="Estado del caso"
              [options]="opcionesEstadoConv"
              [ngModel]="filtroEstado()"
              (ngModelChange)="filtroEstado.set($event); paginaActual.set(1)"
              placeholder="Todos los estados"
            />
          </div>

          <div>
            <label for="filtro-convivencia-citacion" class="block text-xs font-semibold text-ui-muted mb-1">Citación familiar</label>
            <app-ui-select
              id="filtro-convivencia-citacion"
              ariaLabel="Citación familiar"
              [options]="opcionesCitacionConv"
              [ngModel]="filtroCitacion()"
              (ngModelChange)="filtroCitacion.set($event)"
              placeholder="Todas"
            />
          </div>

          <div class="flex items-center justify-between lg:col-span-2 lg:justify-end gap-2">
            <span class="rounded-xl border border-ui-divider bg-ui-surface px-3 py-2 text-xs font-bold text-ui-text" role="status">
              {{ incidenciasFiltradas().length }} de {{ incidencias().length }} casos
            </span>
            <button
              type="button"
              (click)="cargarIncidencias()"
              class="px-3 py-1.5 rounded-xl bg-ui-surface border border-ui-divider hover:bg-ui-action hover:text-ui-surface text-ui-action text-xs font-semibold cursor-pointer inline-flex !min-h-[44px] items-center justify-center transition-colors"
            >
              Actualizar BD
            </button>
          </div>
        </div>
      </section>

      <!-- Tabla de Incidencias (siempre a ancho completo) -->
      <div class="rounded-2xl bg-ui-surface border border-ui-divider overflow-hidden shadow-sm min-w-0">
          <div class="px-4 py-3.5 sm:px-6 bg-ui-surface border-b border-ui-divider flex flex-wrap items-center justify-between gap-3">
            <h3 class="text-base sm:text-lg font-bold text-ui-text tracking-[-.025em] m-0">Registro Formativo y Medidas Correctivas</h3>
            <span class="text-xs text-ui-muted">Los filtros activos se conservan al abrir o cerrar el detalle</span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full min-w-[680px] text-left text-sm adm-tbl-hover" data-mobile-table-cards="">
              <thead class="bg-ui-surface-soft border-b border-ui-divider text-ui-action uppercase tracking-wider font-bold text-xs">
                <tr>
                  <th class="px-4 py-3">Alumno</th>
                  <th class="px-4 py-3">Fecha</th>
                  <th class="px-4 py-3">Tipo de falta</th>
                  <th class="px-4 py-3">Estado</th>
                  <th class="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-ui-divider text-ui-text">
                @if (cargando()) {
                  <tr>
                    <td colspan="5" class="text-center py-10 text-ui-muted">
                      <span class="inline-block w-5 h-5 border-2 border-ui-divider border-t-ui-action rounded-full animate-spin mb-2"></span>
                      <p>Consultando incidencias formativas en la base de datos...</p>
                    </td>
                  </tr>
                } @else {
                  @for (item of incidenciasPaginadas(); track item.id) {
                    <tr class="transition-colors hover:bg-ui-surface-soft/75" [class.!bg-ui-surface-soft]="incidenciaDetalle()?.id === item.id" [class.bg-ui-surface]="incidenciaDetalle()?.id !== item.id">
                      <td class="px-4 py-3 font-bold text-ui-text" data-label="Alumno">
                        <div>{{ item.nombreEstudiante || 'Estudiante sin datos' }}</div>
                        <small class="block font-normal text-xs text-ui-muted">
                          Matrícula #{{ item.matriculaId }}@if (item.seccionEtiqueta) { · {{ item.seccionEtiqueta }} }
                        </small>
                      </td>
                      <td class="px-4 py-3 text-ui-muted whitespace-nowrap" data-label="Fecha">{{ item.fecha | uiDatePe }}</td>
                      <td class="px-4 py-3" data-label="Tipo de falta">
                        <span class="inline-flex rounded-full border border-ui-divider bg-ui-surface-soft px-2.5 py-0.5 text-xs font-semibold text-ui-text">
                          {{ item.tipoFalta }}
                        </span>
                      </td>
                      <td class="px-4 py-3" data-label="Estado">
                        <span
                          class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold border"
                          [class.bg-amber-50]="item.estado === 'ABIERTA'"
                          [class.text-amber-900]="item.estado === 'ABIERTA'"
                          [class.border-amber-200]="item.estado === 'ABIERTA'"
                          [class.bg-blue-50]="item.estado === 'ATENDIDA'"
                          [class.text-blue-900]="item.estado === 'ATENDIDA'"
                          [class.border-blue-200]="item.estado === 'ATENDIDA'"
                          [class.bg-emerald-50]="item.estado === 'CERRADA'"
                          [class.text-emerald-900]="item.estado === 'CERRADA'"
                          [class.border-emerald-200]="item.estado === 'CERRADA'"
                        >
                          {{ item.estado }}
                        </span>
                      </td>
                      <td class="px-4 py-3 text-right" data-label="Acción">
                        <div class="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            (click)="verDetalle(item)"
                            class="min-h-11 rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-semibold text-blue-800 transition hover:bg-blue-100 cursor-pointer"
                            [attr.aria-label]="'Ver detalle formativo de ' + (item.nombreEstudiante || 'estudiante')"
                          >
                            Ver detalle
                          </button>
                          @if (puedeGestionarEstados() && item.estado === 'ABIERTA') {
                            <button type="button" (click)="iniciarGestion(item, 'ATENDIDA')" class="rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white cursor-pointer">Atender</button>
                          } @else if (puedeGestionarEstados() && item.estado === 'ATENDIDA') {
                            <button type="button" (click)="iniciarGestion(item, 'CERRADA')" class="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white cursor-pointer">Cerrar</button>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
          @if (!cargando() && !error() && incidenciasFiltradas().length === 0) {
            <div class="grid w-full justify-items-center gap-2 p-[36px_20px] text-center text-[#59677a] whitespace-normal [overflow-wrap:anywhere] relative pt-[62px]">
              <p class="font-medium text-[#59677a]">No se encontraron incidencias para los filtros seleccionados.</p>
              <p class="text-[11px] text-[#59677a]">Ajusta los filtros o registra una nueva observación formativa.</p>
            </div>
          }
        <ui-paginacion
            [totalRegistros]="incidenciasFiltradas().length"
            [paginaActual]="paginaActual()"
            [tamanoPagina]="10"
            etiqueta="incidencias"
            ariaLabel="Paginación de incidencias formativas"
            (cambioPagina)="paginaActual.set($event)"
          />
      </div>
      } @else {
        <div class="rounded-2xl border border-sky-200 bg-sky-50/70 p-6 text-center space-y-2">
          <p class="m-0 text-sm font-bold text-[#14213d]">Registro de incidencias escolares (Docente)</p>
          <p class="m-0 text-xs text-slate-600">Usa el botón superior «Registrar Incidencia en BD» para reportar incidencias de aula.</p>
        </div>
      }

      <!-- Modal Flotante de Detalle Integral del Caso -->
      @if (incidenciaDetalle(); as detalle) {
        <div
          class="fixed inset-0 z-[2200] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-xs sm:p-5"
          (click)="cerrarDetalle()"
          (keydown.escape)="cerrarDetalle()"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-detalle-incidencia-title"
            (click)="$event.stopPropagation()"
            class="shuji-modal-3d-enter flex max-h-[min(90dvh,780px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <header class="shrink-0 flex items-start justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-[#173B67] via-[#1d4b82] to-[#245996] px-6 py-4 text-white">
              <div class="min-w-0">
                <span class="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  Ficha Integral del Caso #{{ detalle.id }}
                </span>
                <h3 id="modal-detalle-incidencia-title" class="m-0 mt-1.5 text-lg font-extrabold text-white sm:text-xl truncate">
                  {{ detalle.nombreEstudiante || 'Estudiante sin datos' }}
                </h3>
                <p class="m-0 mt-0.5 text-xs text-slate-200">
                  Matrícula #{{ detalle.matriculaId }}@if (detalle.seccionEtiqueta) { · {{ detalle.seccionEtiqueta }} } · {{ detalle.fecha | uiDatePe }}
                </p>
              </div>
              <button
                type="button"
                (click)="cerrarDetalle()"
                aria-label="Cerrar detalle"
                class="grid size-10 shrink-0 place-items-center rounded-xl border border-white/25 bg-white/10 text-base font-bold text-white transition hover:bg-white/20 cursor-pointer"
              >
                ✕
              </button>
            </header>

            <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4">
              <!-- 1. Estado, Tipo de falta y Citación -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span class="text-[11px] font-semibold uppercase tracking-wide text-slate-500 block">Estado y Falta</span>
                  <span class="mt-1 inline-block text-sm font-extrabold text-[#14213d]">{{ detalle.estado }} · {{ detalle.tipoFalta }}</span>
                </div>
                <div class="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                  <span class="text-[11px] font-semibold uppercase tracking-wide text-amber-900 block">Estado de citación</span>
                  <span class="mt-1 inline-block text-sm font-extrabold text-amber-950">
                    {{ detalle.citacionPadre === true ? 'Citación requerida' : detalle.citacionPadre === false ? 'No requerida' : 'Sin dato' }}
                  </span>
                </div>
              </div>

              <!-- 2. Detalle formativo -->
              <section class="rounded-xl border border-slate-200 bg-[#f8fafc] p-4" aria-label="Detalle formativo">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h4 class="m-0 text-xs font-bold uppercase tracking-wide text-slate-700">Detalle formativo</h4>
                  <span class="text-xs text-slate-500">Reportado por {{ detalle.reportadoPor }}</span>
                </div>
                <p class="m-0 mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {{ detalle.descripcion || 'No se registró una descripción.' }}
                </p>
              </section>

              <!-- 3. Próxima acción -->
              <section class="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5" aria-label="Próxima acción">
                <h4 class="m-0 text-xs font-bold uppercase tracking-wide text-blue-950">Próxima acción recomendada</h4>
                @if (detalle.estado === 'ABIERTA') {
                  <p class="m-0 text-xs sm:text-sm text-blue-900">Realizar diálogo formativo con el estudiante y registrar la medida correctiva aplicada.</p>
                  @if (puedeGestionarEstados()) {
                    <button type="button" (click)="cerrarDetalle(); iniciarGestion(detalle, 'ATENDIDA')" class="min-h-10 rounded-xl bg-amber-600 hover:bg-amber-700 px-4 py-2 text-xs sm:text-sm font-bold text-white cursor-pointer">
                      Registrar atención del caso
                    </button>
                  }
                } @else if (detalle.estado === 'ATENDIDA') {
                  <p class="m-0 text-xs sm:text-sm text-blue-900">Verificar el cumplimiento del compromiso reparador y dejar constancia antes del cierre definitivo.</p>
                  @if (puedeGestionarEstados()) {
                    <button type="button" (click)="cerrarDetalle(); iniciarGestion(detalle, 'CERRADA')" class="min-h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs sm:text-sm font-bold text-white cursor-pointer">
                      Verificar resultado y cerrar caso
                    </button>
                  }
                } @else {
                  <p class="m-0 text-xs sm:text-sm text-emerald-900 font-medium">✓ Caso cerrado con seguimiento verificable en la auditoría.</p>
                }
              </section>

              <!-- 4. Historial del caso unificado -->
              <section class="space-y-2.5 border-t border-slate-100 pt-3" aria-label="Historial del caso">
                <div class="flex items-center justify-between">
                  <h4 class="m-0 text-xs font-bold uppercase tracking-wide text-slate-700">Historial del caso</h4>
                  <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {{ eventosHistorial().length }} {{ eventosHistorial().length === 1 ? 'evento' : 'eventos' }}
                  </span>
                </div>
                @if (cargandoHistorial()) {
                  <p class="text-xs text-slate-500 m-0" role="status">Cargando historial del caso…</p>
                } @else if (errorHistorial()) {
                  <p class="text-xs text-red-700 m-0" role="alert">{{ errorHistorial() }}</p>
                } @else if (eventosHistorial().length === 0) {
                  <p class="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 m-0">
                    Sin transiciones registradas aún para esta incidencia.
                  </p>
                } @else {
                  <ol class="space-y-2 m-0 p-0 list-none max-h-60 overflow-y-auto">
                    @for (evento of eventosHistorial(); track evento.id) {
                      <li class="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1">
                        <div class="flex items-center justify-between gap-2">
                          <strong class="font-bold text-slate-800">{{ evento.estadoAnterior ? evento.estadoAnterior + ' → ' + evento.estadoNuevo : evento.estadoNuevo }}</strong>
                          <time class="text-[11px] text-slate-500">{{ evento.fechaCambio | date:'dd/MM/yyyy HH:mm' }}</time>
                        </div>
                        <p class="m-0 text-slate-600">{{ evento.observacion }}</p>
                        @if (evento.resultadoVerificado) {
                          <p class="m-0 text-[11px] font-medium text-emerald-800">Resultado: {{ evento.resultadoVerificado }}</p>
                        }
                        <span class="block text-[10px] text-slate-400">Por {{ evento.nombreUsuario }}</span>
                      </li>
                    }
                  </ol>
                }
              </section>
            </div>

            <footer class="shrink-0 flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3.5">
              <button
                type="button"
                (click)="cerrarDetalle()"
                class="min-h-11 rounded-xl border border-slate-300 bg-white px-5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cerrar
              </button>
            </footer>
          </section>
        </div>
      }
    </div>
  `
})
export class ConvivenciaComponent implements OnInit {
  private readonly convivenciaService = inject(ConvivenciaService);
  private readonly portalService = inject(PortalFamiliarService, { optional: true });
  private readonly auth = inject(AuthStore);
  @ViewChild('incidenciaDialog') private incidenciaDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('gestionDialog') private gestionDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('historialDialog') private historialDialog!: ElementRef<HTMLDialogElement>;
  readonly error = signal<string | null>(null);
  readonly mensaje = signal<string | null>(null);
  readonly guardando = signal(false);
  readonly guardandoCambio = signal(false);
  readonly intentoEnvio = signal(false);
  matriculaId = 0;
  fechaIncidencia = new Date().toLocaleDateString('sv-SE');
  tipoFalta: 'LEVE' | 'GRAVE' | 'MUY_GRAVE' = 'LEVE';
  descripcion = '';
  requiereCitacion = false;

  readonly directorioAlumnos = signal<HijoPortalDto[]>([]);
  readonly busquedaEstudianteModal = signal('');
  readonly estudianteSeleccionadoModal = computed(() =>
    this.directorioAlumnos().find(a => a.matriculaId === Number(this.matriculaId)) ?? null
  );
  readonly estudiantesSugeridosModal = computed(() => {
    const q = this.busquedaEstudianteModal().trim().toLocaleLowerCase('es-PE');
    const lista = this.directorioAlumnos();
    if (!q) return lista.slice(0, 8);
    return lista.filter(a =>
      `${a.nombres} ${a.apellidoPaterno} ${a.apellidoMaterno} ${a.numeroDocumento}`.toLocaleLowerCase('es-PE').includes(q)
    ).slice(0, 10);
  });

  private readonly academicoService = inject(AcademicoService);
  private readonly nivelesCatalogo = signal<NivelResponseDto[]>([]);
  private readonly gradosCatalogo = signal<GradoResponseDto[]>([]);
  private readonly seccionesCatalogo = signal<SeccionResponseDto[]>([]);

  cargando = signal(false);
  readonly incidencias = signal<IncidenciaEscolar[]>([]);
  readonly paginaActual = signal<number>(1);
  readonly filtroNivel = signal<string>('TODOS');
  readonly filtroGrado = signal<string>('TODOS');
  readonly filtroSeccion = signal<string>('TODAS');
  readonly filtroEstado = signal<EstadoIncidencia | 'TODOS'>('TODOS');
  readonly filtroCitacion = signal<'TODAS' | 'CON_CITACION' | 'SIN_CITACION'>('TODAS');
  readonly busquedaTexto = signal<string>('');

  readonly opcionesEstadoConv: UiSelectOption<EstadoIncidencia | 'TODOS'>[] = [
    { value: 'TODOS', label: 'Todos los estados' },
    { value: 'ABIERTA', label: 'Abierta' },
    { value: 'ATENDIDA', label: 'Atendida' },
    { value: 'CERRADA', label: 'Cerrada' }
  ];

  readonly opcionesCitacionConv: UiSelectOption<'TODAS' | 'CON_CITACION' | 'SIN_CITACION'>[] = [
    { value: 'TODAS', label: 'Todas' },
    { value: 'CON_CITACION', label: 'Con citación requerida' },
    { value: 'SIN_CITACION', label: 'Sin citación requerida' }
  ];

  readonly opcionesNivelConv = computed<UiSelectOption<string>[]>(() => {
    const nombres = new Set<string>();
    this.nivelesCatalogo().forEach(n => nombres.add(n.nombre));
    this.incidencias().forEach(i => { if (i.nivelNombre) nombres.add(i.nivelNombre); });
    return [
      { value: 'TODOS', label: 'Todos los niveles' },
      ...[...nombres].sort(compararNivelesInstitucional).map(n => ({ value: n, label: n }))
    ];
  });

  readonly opcionesGradoConv = computed<UiSelectOption<string>[]>(() => {
    const niv = this.filtroNivel();
    if (niv === 'TODOS') return [];
    const nivelObj = this.nivelesCatalogo().find(n => n.nombre === niv);
    const nombres = new Set<string>();
    this.gradosCatalogo()
      .filter(g => !nivelObj || g.nivelId === nivelObj.id)
      .forEach(g => nombres.add(g.nombre));
    this.incidencias()
      .filter(i => i.nivelNombre === niv && i.gradoNombre)
      .forEach(i => nombres.add(i.gradoNombre!));
    return [
      { value: 'TODOS', label: 'Todos los grados' },
      ...[...nombres].sort(compararGradosPorSecuenciaInstitucional).map(g => ({ value: g, label: g }))
    ];
  });

  readonly opcionesSeccionConv = computed<UiSelectOption<string>[]>(() => {
    const niv = this.filtroNivel();
    const gra = this.filtroGrado();
    if (niv === 'TODOS' || gra === 'TODOS') return [];
    const gradoObj = this.gradosCatalogo().find(g => g.nombre === gra);
    const letrasCat = gradoObj
      ? obtenerLetrasSeccionUnicas(this.seccionesCatalogo().filter(s => s.gradoId === gradoObj.id))
      : [];
    const letrasInc = obtenerLetrasSeccionUnicas(
      this.incidencias()
        .filter(i => i.nivelNombre === niv && i.gradoNombre === gra && i.seccionLetra)
        .map(i => ({ letra: i.seccionLetra }))
    );
    const todas = [...new Set([...letrasCat, ...letrasInc])].sort((a, b) => a.localeCompare(b, 'es'));
    return [
      { value: 'TODAS', label: 'Todas las secciones' },
      ...todas.map(l => ({ value: l, label: `Sección ${l}` }))
    ];
  });

  alCambiarNivelConv(nivel: string): void {
    this.filtroNivel.set(nivel || 'TODOS');
    this.filtroGrado.set('TODOS');
    this.filtroSeccion.set('TODAS');
    this.paginaActual.set(1);
  }

  alCambiarGradoConv(grado: string): void {
    this.filtroGrado.set(grado || 'TODOS');
    this.filtroSeccion.set('TODAS');
    this.paginaActual.set(1);
  }

  readonly incidenciasFiltradas = computed(() => {
    const niv = this.filtroNivel();
    const gra = this.filtroGrado();
    const sec = this.filtroSeccion();
    const est = this.filtroEstado();
    const cit = this.filtroCitacion();
    const q = this.busquedaTexto().trim().toLocaleLowerCase('es-PE');
    return this.incidencias().filter(item => {
      if (niv !== 'TODOS' && (item.nivelNombre ?? '') !== niv) return false;
      if (gra !== 'TODOS' && (item.gradoNombre ?? '') !== gra) return false;
      if (sec !== 'TODAS' && (item.seccionLetra ?? '') !== sec) return false;
      if (est !== 'TODOS' && item.estado !== est) return false;
      if (cit === 'CON_CITACION' && item.citacionPadre !== true) return false;
      if (cit === 'SIN_CITACION' && item.citacionPadre === true) return false;
      if (q && !`${item.nombreEstudiante ?? ''} ${item.matriculaId} ${item.descripcion}`.toLocaleLowerCase('es-PE').includes(q)) return false;
      return true;
    });
  });

  readonly incidenciasPaginadas = computed(() =>
    paginarRegistros(this.incidenciasFiltradas(), this.paginaActual(), 10)
  );

  readonly incidenciaSeleccionada = signal<IncidenciaEscolar | null>(null);
  readonly incidenciaDetalle = signal<IncidenciaEscolar | null>(null);
  readonly estadoNuevo = signal<EstadoIncidencia | null>(null);
  readonly incidenciaHistorial = signal<IncidenciaEscolar | null>(null);
  readonly eventosHistorial = signal<HistorialEstadoIncidenciaResponseDto[]>([]);
  readonly cargandoHistorial = signal(false);
  readonly errorHistorial = signal<string | null>(null);
  observacionGestion = '';
  resultadoCierre = '';
  participantesCierre = '';
  comunicacionApoderadoCierre = '';

  puedeRegistrar(): boolean { return this.auth.hasRole('TUTOR') || this.auth.hasRole('DOCENTE'); }
  puedeConsultarListado(): boolean {
    return (['DIRECCION', 'ADMINISTRADOR', 'SECRETARIA', 'AUXILIAR', 'TUTOR'] as const)
      .some(rol => this.auth.hasRole(rol));
  }
  puedeGestionarEstados(): boolean {
    return (['AUXILIAR', 'SECRETARIA', 'DIRECCION', 'ADMINISTRADOR'] as const)
      .some(rol => this.auth.hasRole(rol));
  }

  ngOnInit(): void {
    this.cargarCatalogosAcademicos();
    if (this.puedeConsultarListado()) {
      this.cargarDirectorioAlumnos();
      this.cargarIncidencias();
    }
  }

  private cargarCatalogosAcademicos(): void {
    this.academicoService.listarNiveles?.().subscribe({
      next: niveles => {
        if (!Array.isArray(niveles) || !niveles.length) return;
        this.nivelesCatalogo.set(niveles);
        forkJoin(
          niveles.map(n => this.academicoService.listarGrados(n.id).pipe(catchError(() => of([] as GradoResponseDto[]))))
        ).subscribe(listas => this.gradosCatalogo.set(listas.flat()));
      },
      error: () => {}
    });
    this.academicoService.listarAnios?.().subscribe({
      next: anios => {
        const abierto = Array.isArray(anios) ? (anios.find(a => a.abierto) ?? anios[0]) : null;
        if (abierto) {
          this.academicoService.listarSecciones?.(abierto.id).subscribe({
            next: secs => { if (Array.isArray(secs)) this.seccionesCatalogo.set(secs); },
            error: () => {}
          });
        }
      },
      error: () => {}
    });
  }

  private cargarDirectorioAlumnos(): void {
    if (!this.portalService || typeof this.portalService.alumnosSeguimiento !== 'function') return;
    this.portalService.alumnosSeguimiento().subscribe({
      next: lista => {
        if (Array.isArray(lista)) {
          this.directorioAlumnos.set(lista);
          this.sincronizarSeccionesEnIncidencias();
        }
      },
      error: () => {}
    });
  }

  private sincronizarSeccionesEnIncidencias(): void {
    const mapa = new Map(this.directorioAlumnos().map(a => [a.matriculaId, a]));
    if (mapa.size === 0) return;
    this.incidencias.update(actual => actual.map(item => {
      const a = mapa.get(item.matriculaId);
      if (!a) return item;
      return {
        ...item,
        nivelNombre: item.nivelNombre || a.nivel,
        gradoNombre: item.gradoNombre || a.grado,
        seccionLetra: item.seccionLetra || a.seccion,
        seccionEtiqueta: item.seccionEtiqueta || `${a.grado} "${a.seccion}" · ${a.nivel}`
      };
    }));
  }

  seleccionarEstudianteModal(alumno: HijoPortalDto): void {
    this.matriculaId = alumno.matriculaId;
    this.busquedaEstudianteModal.set(`${alumno.nombres} ${alumno.apellidoPaterno} (${alumno.numeroDocumento})`);
  }

  cargarIncidencias(): void {
    this.error.set(null);
    this.cargando.set(true);
    this.convivenciaService.listarIncidencias().subscribe({
      next: (res) => {
        this.cargando.set(false);
        const mapa = new Map(this.directorioAlumnos().map(a => [a.matriculaId, a]));
        if (Array.isArray(res)) {
          const mapeadas: IncidenciaEscolar[] = res.map(i => {
            const a = mapa.get(i.matriculaId);
            const nivelNombre = i.nivelNombre ?? a?.nivel;
            const gradoNombre = i.gradoNombre ?? a?.grado;
            const seccionLetra = i.seccionLetra ?? a?.seccion;
            const seccionEtiqueta = gradoNombre && seccionLetra
              ? `${gradoNombre} "${seccionLetra}"${nivelNombre ? ' · ' + nivelNombre : ''}`
              : undefined;
            return {
              id: i.id,
              matriculaId: i.matriculaId,
              nombreEstudiante: i.nombreEstudiante,
              nivelNombre,
              gradoNombre,
              seccionLetra,
              seccionEtiqueta,
              fecha: i.fechaIncidencia ? String(i.fechaIncidencia) : '-',
              tipoFalta: i.tipoFalta || '—',
              descripcion: i.descripcion || '',
              reportadoPor: i.reportadoPorUsuarioId ? `Usuario #${i.reportadoPorUsuarioId}` : '—',
              citacionPadre: i.requiereCitacion ?? null,
              estado: i.estado
            };
          });
          this.incidencias.set(mapeadas);
          const detalleActual = this.incidenciaDetalle();
          if (detalleActual) {
            const actualizada = mapeadas.find(m => m.id === detalleActual.id) ?? null;
            this.incidenciaDetalle.set(actualizada);
          }
        } else {
          this.incidencias.set([]);
        }
      },
      error: () => {
        this.cargando.set(false);
        this.incidencias.set([]);
        this.error.set('No se pudieron cargar las observaciones de convivencia.');
      }
    });
  }

  nuevaIncidencia(): void {
    if (!this.puedeRegistrar()) return;
    this.error.set(null);
    this.mensaje.set(null);
    this.intentoEnvio.set(false);
    this.matriculaId = 0;
    this.busquedaEstudianteModal.set('');
    this.fechaIncidencia = new Date().toLocaleDateString('sv-SE');
    this.descripcion = '';
    this.requiereCitacion = false;
    this.incidenciaDialog.nativeElement.showModal();
  }

  cerrarDialogo(): void { this.incidenciaDialog.nativeElement.close(); }

  iniciarGestion(item: IncidenciaEscolar, estado: EstadoIncidencia): void {
    if (!this.puedeGestionarEstados()) return;
    this.error.set(null);
    this.mensaje.set(null);
    this.incidenciaSeleccionada.set(item);
    this.estadoNuevo.set(estado);
    this.observacionGestion = '';
    this.resultadoCierre = '';
    this.participantesCierre = '';
    this.comunicacionApoderadoCierre = '';
    this.gestionDialog.nativeElement.showModal();
  }

  cerrarGestion(): void { this.gestionDialog.nativeElement.close(); }

  confirmarGestion(): void {
    const incidencia = this.incidenciaSeleccionada();
    const estado = this.estadoNuevo();
    const observacionGestion = this.observacionGestion.trim();
    if (!incidencia || !estado) return;
    if (observacionGestion.length < 12) {
      this.error.set('Describe la acción realizada con al menos 12 caracteres.');
      return;
    }
    const solicitud: ActualizarEstadoIncidenciaRequestDto = { estado, observacionGestion };
    if (estado === 'CERRADA') {
      const resultadoVerificado = this.resultadoCierre.trim();
      const participantes = this.participantesCierre.trim();
      const comunicacionApoderado = this.comunicacionApoderadoCierre.trim();
      if (observacionGestion.length > 350) {
        this.error.set('La acción final no puede superar 350 caracteres.');
        return;
      }
      if (resultadoVerificado.length < 15) {
        this.error.set('Describe un resultado verificable de al menos 15 caracteres.');
        return;
      }
      if (incidencia.citacionPadre === true && comunicacionApoderado.length < 12) {
        this.error.set('Registra la comunicación con la familia antes de cerrar este caso.');
        return;
      }
      solicitud.resultadoVerificado = resultadoVerificado;
      if (participantes) solicitud.participantes = participantes;
      if (comunicacionApoderado) solicitud.comunicacionApoderado = comunicacionApoderado;
    }
    this.guardandoCambio.set(true);
    this.error.set(null);
    this.convivenciaService.actualizarEstado(incidencia.id, solicitud).subscribe({
      next: () => {
        this.guardandoCambio.set(false);
        this.cerrarGestion();
        this.mensaje.set(`Incidencia ${estado.toLocaleLowerCase('es-PE')} y cambio auditado.`);
        this.cargarIncidencias();
        if (this.incidenciaDetalle()?.id === incidencia.id) {
          this.cargarHistorialDeIncidencia(incidencia.id);
        }
      },
      error: err => {
        this.guardandoCambio.set(false);
        this.error.set(err?.error?.message ?? 'No se pudo guardar el cambio de estado.');
      }
    });
  }

  private cargarHistorialDeIncidencia(id: number): void {
    if (typeof this.convivenciaService.historialEstados !== 'function') return;
    this.eventosHistorial.set([]);
    this.errorHistorial.set(null);
    this.cargandoHistorial.set(true);
    this.convivenciaService.historialEstados(id).subscribe({
      next: eventos => {
        this.eventosHistorial.set(eventos);
        this.cargandoHistorial.set(false);
      },
      error: err => {
        this.cargandoHistorial.set(false);
        this.errorHistorial.set(err?.error?.message ?? 'No se pudo cargar el historial auditado.');
      }
    });
  }

  verHistorial(item: IncidenciaEscolar): void {
    this.incidenciaHistorial.set(item);
    this.incidenciaDetalle.set(item);
    this.cargarHistorialDeIncidencia(item.id);
  }

  cerrarHistorial(): void { this.historialDialog?.nativeElement?.close(); }

  verDetalle(item: IncidenciaEscolar): void {
    this.incidenciaDetalle.set(item);
    this.incidenciaHistorial.set(item);
    this.cargarHistorialDeIncidencia(item.id);
  }

  cerrarDetalle(): void {
    this.incidenciaDetalle.set(null);
  }

  registrar(): void {
    this.intentoEnvio.set(true);
    if (!this.matriculaId || !this.fechaIncidencia || !this.descripcion.trim()) {
      this.error.set('Complete matrícula, fecha y descripción.');
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    this.convivenciaService.registrarIncidencia({
      matriculaId: this.matriculaId,
      fechaIncidencia: this.fechaIncidencia,
      tipoFalta: this.tipoFalta,
      descripcion: this.descripcion.trim(),
      requiereCitacion: this.requiereCitacion
    }).subscribe({
      next: () => {
        this.guardando.set(false);
        this.intentoEnvio.set(false);
        this.cerrarDialogo();
        this.error.set(null);
        this.mensaje.set('Incidencia registrada correctamente.');
        this.descripcion = '';
        this.cargarIncidencias();
      },
      error: err => {
        this.guardando.set(false);
        this.error.set(err?.error?.message ?? 'No se pudo registrar la incidencia.');
      }
    });
  }
}
