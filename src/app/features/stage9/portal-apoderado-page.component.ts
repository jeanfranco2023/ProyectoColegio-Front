import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { PortalApoderadoComponent } from './portal-apoderado.component';
import { Stage9State, Stage9Payment } from './stage9.contract';
import {
  CalificacionPortalDto,
  DocentePortalDto,
  HijoPortalDto,
  HorarioPortalDto,
  IncidenciaPortalDto,
  PortalFamiliarService
} from '../../core/services/portal-familiar.service';
import { AsistenciaService, SalidaEstudianteDto } from '../../core/services/asistencia.service';
import {
  CitaEntrevistaDto,
  EventoCalendarioDto,
  FichaSaludDto,
  GestionEscolarService,
  JustificacionApoderadoDto
} from '../../core/services/gestion-escolar.service';
import { AsistenciaAulaResponseDto } from '../../core/models/asistencia.model';
import { PeriodoResponseDto } from '../../core/models/academico.model';
import { TesoreriaService } from '../../core/services/tesoreria.service';
import { EvaluacionService } from '../../core/services/evaluacion.service';
import { AuthStore } from '../../core/state/auth.store';
import { guardarDescarga } from '../../shared/ui/carga-planilla.component';
import { PagoSimuladoEvent, SimuladorCheckoutComponent } from '../../shared/ui/simulador-checkout.component';
import { UiPaginacionComponent, paginarRegistros } from '../../shared/ui/ui-paginacion.component';
import { UiCalendarComponent } from '../../shared/ui/ui-calendar.component';

const STORAGE_PORTAL_STUDENT_KEY = 'shuji.portal.matriculaId';

@Component({
  selector: 'app-portal-apoderado-page',
  standalone: true,
  imports: [CommonModule, FormsModule, A11yModule, PortalApoderadoComponent, UiPaginacionComponent, SimuladorCheckoutComponent, UiCalendarComponent],
  template: `
  @if (seccionPortal() !== 'NOTAS' && hijoActual(); as actual) {
    <section class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-[#14213d] via-[#1b2e52] to-[#173B67] px-5 py-4 text-white shadow-sm" aria-label="Estudiante seleccionado">
      <div class="flex items-center gap-3.5 min-w-0">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-sm font-extrabold tracking-wide text-amber-300 ring-1 ring-white/25">
          {{ inicialesDocente(actual.nombres + ' ' + actual.apellidoPaterno) }}
        </div>
        <div class="min-w-0">
          <span class="block text-[11px] font-bold uppercase tracking-wider text-sky-200/90">Estudiante activo</span>
          <strong class="block truncate text-base font-extrabold text-white">{{ actual.nombres }} {{ actual.apellidoPaterno }} {{ actual.apellidoMaterno }}</strong>
          <span class="block text-xs text-slate-200">{{ actual.grado }} «{{ actual.seccion }}» · Año lectivo {{ actual.anio }}</span>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2.5">
        @if (opciones().length > 1) {
          <label class="flex items-center gap-2 text-xs font-semibold text-sky-100">
            <span>Cambiar hijo:</span>
            <select
              [ngModel]="matriculaId()"
              (ngModelChange)="seleccionar(+$event)"
              aria-label="Seleccionar hijo"
              class="min-h-10 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-300 [&>option]:text-slate-900"
            >
              @for (op of opciones(); track op.id) {
                <option [value]="op.id">{{ op.fullName }} · {{ op.gradeLabel }}</option>
              }
            </select>
          </label>
        }
        @if (matriculaId()) {
          <button
            type="button"
            (click)="enviarResumenSemanalPortal()"
            [disabled]="enviandoResumen()"
            class="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer disabled:opacity-50"
          >
            {{ enviandoResumen() ? 'Enviando…' : etiquetaBotonCorreo() }}
          </button>
        }
      </div>
    </section>
  }

  @if (aviso()) {
    <p role="status" class="mb-4 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
      <span>{{ aviso() }}</span>
      <button type="button" (click)="aviso.set('')" class="border-0 bg-transparent text-base font-bold text-emerald-800 cursor-pointer">×</button>
    </p>
  }

  <!-- Modal Checkout Mercado Pago dentro del Portal Familiar -->
  @if (checkoutLote().length > 0) {
    <div
      class="fixed inset-0 z-[2200] flex items-center justify-center bg-[#0c192b]/60 p-3 sm:p-5 backdrop-blur-[2px]"
      (click)="cerrarCheckoutPortal()"
      (keydown.escape)="cerrarCheckoutPortal()"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-portal-mp-titulo"
        cdkTrapFocus
        (click)="$event.stopPropagation()"
        class="flex max-h-[min(90dvh,760px)] w-full max-w-[700px] flex-col overflow-hidden rounded-[22px] border border-[#cbd5e1] bg-white p-0 shadow-[0_28px_90px_rgb(12_25_43_/_38%)]"
      >
        <header class="shrink-0 flex items-start justify-between gap-4 border-b border-[#e2e8f0] bg-white px-5 py-4">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 rounded-full bg-[#009EE3] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                Mercado Pago · Portal Familiar
              </span>
              <span class="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Importe total: S/ {{ checkoutMontoPortal() | number:'1.2-2' }}
              </span>
            </div>
            <h3 id="modal-portal-mp-titulo" class="m-0 mt-1.5 text-lg font-extrabold text-[#14213d] leading-snug break-words">
              {{ checkoutLote().length > 1 ? ('Pago adelantado de ' + checkoutLote().length + ' cuotas') : checkoutLote()[0].concept }}
            </h3>
          </div>
          <button
            type="button"
            (click)="cerrarCheckoutPortal()"
            aria-label="Cerrar ventana de pago"
            class="h-10 w-10 shrink-0 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-base font-bold text-[#334155] hover:bg-[#e2e8f0] cursor-pointer"
          >
            ✕
          </button>
        </header>
        <div class="min-h-0 flex-1 overflow-y-auto p-5 space-y-4 bg-white">
          @if (errorCheckoutPortal()) {
            <p class="m-0 rounded-xl border border-[#fca5a5] bg-[#fee2e2] px-4 py-3 text-sm font-semibold text-[#7f1d1d]" role="alert">
              {{ errorCheckoutPortal() }}
            </p>
          }
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-3">
            <span class="text-xs font-semibold text-[#1e3a8a]">Consulta o confirma el abono procesado con Mercado Pago.</span>
            <button
              type="button"
              (click)="confirmarCheckoutPortal()"
              [disabled]="verificandoCheckoutPortal()"
              class="min-h-10 rounded-xl border border-[#1d4ed8]/30 bg-white px-3 py-1.5 text-xs font-bold text-[#1e3a8a] hover:bg-blue-50 cursor-pointer disabled:opacity-50"
            >
              {{ verificandoCheckoutPortal() ? 'Verificando…' : 'Verificar estado en Mercado Pago' }}
            </button>
          </div>
          <app-simulador-checkout
            [monto]="checkoutMontoPortal()"
            [enlaceExterno]="checkoutUrlPortal()"
            [procesando]="verificandoCheckoutPortal()"
            [titulo]="checkoutLote().length > 1 ? ('Pago adelantado · ' + checkoutLote().length + ' conceptos') : checkoutLote()[0].concept"
            [resumenConceptos]="checkoutResumenPortal()"
            [ocultarCabecera]="true"
            (pagoSimulado)="simularPagoPortal($event)"
          />
        </div>
      </section>
    </div>
  }

  @if (seccionPortal() === 'NOTAS') {
    <app-portal-apoderado-screen
      [state]="estado()"
      [errorMessage]="mensaje()"
      [children]="opciones()"
      [schoolYear]="hijoActual()?.anio ?? 0"
      [periods]="opcionesPeriodos()"
      [selectedStudentId]="matriculaId()"
      [selectedPeriodId]="periodoId()"
      [grades]="notasPeriodo()"
      [payments]="pagos()"
      [canExecutePayments]="puedePagarOnline()"
      [hidePayments]="true"
      (childSelected)="seleccionar($event)"
      (periodSelected)="periodoId.set($event)"
      (reportRequested)="descargar($event.studentId)"
      (paymentRequested)="pagarCuotaPortal($event)"
      (advanceAllRequested)="pagarTodoPorAdelantadoPortal()"
      (receiptRequested)="descargarBoletaPortal($event)"
      (retry)="cargar()"
    />
    @if (matriculaId() && estado() === 'normal') {
      <section class="mx-auto mt-2 w-full max-w-[1360px] px-6 max-[700px]:px-[14px]">
        <div class="rounded-2xl border border-ui-divider bg-white p-5 shadow-[var(--ui-card-shadow)] space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-ui-muted">PROGRESO ANUAL CNEB</p>
              <h2 class="text-lg font-extrabold text-[#14213d] m-0">Evolución académica bimestral</h2>
            </div>
            <button
              type="button"
              (click)="enviarResumenSemanalPortal()"
              [disabled]="enviandoResumen()"
              class="inline-flex min-h-10 items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100 transition cursor-pointer disabled:opacity-50"
            >
              {{ enviandoResumen() ? 'Enviando…' : etiquetaBotonCorreo() }}
            </button>
          </div>
          @if (evolucionBimestral().length) {
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              @for (ev of evolucionBimestral(); track ev.periodoId) {
                <article class="rounded-2xl border border-slate-200 border-t-4 border-t-[#173B67] bg-gradient-to-b from-slate-50/80 to-white p-4 text-xs shadow-2xs">
                  <strong class="block text-sm font-extrabold text-[#14213d]">{{ ev.nombre }}</strong>
                  <div class="mt-2.5 grid grid-cols-4 gap-1.5 font-mono text-center">
                    <div class="rounded-lg bg-emerald-100/90 py-1.5 text-emerald-900"><span class="block text-[10px] font-semibold">AD</span><strong class="text-sm">{{ ev.AD }}</strong></div>
                    <div class="rounded-lg bg-sky-100/90 py-1.5 text-sky-900"><span class="block text-[10px] font-semibold">A</span><strong class="text-sm">{{ ev.A }}</strong></div>
                    <div class="rounded-lg bg-amber-100/90 py-1.5 text-amber-900"><span class="block text-[10px] font-semibold">B</span><strong class="text-sm">{{ ev.B }}</strong></div>
                    <div class="rounded-lg bg-rose-100/90 py-1.5 text-rose-900"><span class="block text-[10px] font-semibold">C</span><strong class="text-sm">{{ ev.C }}</strong></div>
                  </div>
                </article>
              }
            </div>
          } @else {
            <p class="m-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-ui-muted">Sin evaluaciones registradas aún para graficar evolución bimestral.</p>
          }
        </div>
      </section>
    }
  }

  @if(matriculaId() && estado() === 'normal'){
    @if (seccionPortal() === 'ASISTENCIA') {
      <div class="space-y-5">
        <section class="rounded-2xl border border-ui-divider bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-emerald-700">CONTROL DE INGRESO ESCOLAR</p>
              <h2 class="text-xl font-extrabold text-[#14213d] m-0 mt-0.5">Asistencia escolar del año</h2>
              <p class="m-0 mt-1 text-sm text-ui-muted">{{ resumenAsistencia() }}</p>
            </div>
            <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">
              {{ resumenCortoAsistencia() }}
            </span>
          </div>
          <p class="m-0 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-950">
            La asistencia se registra al ingreso del colegio (portería / auxiliar). Si necesitas justificar una inasistencia, utiliza el módulo <strong>Justificaciones y citas</strong>.
          </p>
          <div class="overflow-hidden rounded-xl border border-ui-divider">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
                  <tr>
                    <th class="p-3">Fecha</th>
                    <th class="p-3">Estado</th>
                    <th class="p-3">Justificación / Observación</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (a of asistenciasPaginadas(); track a.id) {
                    <tr class="hover:bg-slate-50/70 transition">
                      <td class="p-3 font-mono text-xs font-semibold text-slate-800">{{ a.fechaSesion }}</td>
                      <td class="p-3">
                        <span
                          class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          [class.bg-emerald-100]="a.estado === 'PRESENTE'"
                          [class.text-emerald-900]="a.estado === 'PRESENTE'"
                          [class.bg-amber-100]="a.estado === 'TARDANZA'"
                          [class.text-amber-900]="a.estado === 'TARDANZA'"
                          [class.bg-rose-100]="a.estado !== 'PRESENTE' && a.estado !== 'TARDANZA'"
                          [class.text-rose-900]="a.estado !== 'PRESENTE' && a.estado !== 'TARDANZA'"
                        >
                          {{ a.estado }}
                        </span>
                      </td>
                      <td class="p-3 text-xs text-slate-600">{{ a.justificada ? a.motivoJustificacion : '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <ui-paginacion [totalRegistros]="asistencias().length" [paginaActual]="paginaAsistencia()" [tamanoPagina]="10" etiqueta="asistencias" ariaLabel="Paginación de asistencia escolar del año" (cambioPagina)="paginaAsistencia.set($event)" />
          </div>
          @if (!asistencias().length) {
            <p class="m-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-ui-muted">No hay asistencias registradas todavía para esta matrícula.</p>
          }
        </section>

        <section class="rounded-2xl border border-ui-divider bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-4">
          <div class="border-b border-slate-100 pb-3">
            <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-amber-700">REGISTRO DE PORTERÍA / AUXILIAR</p>
            <h2 class="text-lg font-extrabold text-[#14213d] m-0 mt-0.5">Salidas anticipadas y extracurriculares</h2>
            <p class="m-0 mt-0.5 text-xs text-ui-muted">Retiros autorizados en puerta y registrados por el personal auxiliar.</p>
          </div>
          @if (salidasHijo().length) {
            <div class="overflow-x-auto rounded-xl border border-slate-200">
              <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 border-b border-slate-200 uppercase text-slate-600">
                  <tr><th class="p-3">Fecha y hora</th><th class="p-3">Tipo</th><th class="p-3">Retirado por</th><th class="p-3">Motivo</th><th class="p-3">Auxiliar</th><th class="p-3 text-right">Pase PDF</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (sal of salidasHijo(); track sal.id) {
                    <tr class="hover:bg-slate-50/70 transition">
                      <td class="p-3 font-mono whitespace-nowrap">{{ sal.fechaHoraSalida | date:'dd/MM/yyyy HH:mm' }}</td>
                      <td class="p-3"><span class="rounded-full px-2.5 py-0.5 font-bold" [class.bg-amber-100]="sal.tipoSalida === 'ANTICIPADA'" [class.text-amber-900]="sal.tipoSalida === 'ANTICIPADA'" [class.bg-sky-100]="sal.tipoSalida === 'EXTRACURRICULAR'" [class.text-sky-900]="sal.tipoSalida === 'EXTRACURRICULAR'">{{ sal.tipoSalida }}</span></td>
                      <td class="p-3 font-medium text-slate-800">{{ sal.personaRetiraNombre }} @if (sal.parentesco) { ({{ sal.parentesco }}) }</td>
                      <td class="p-3 text-slate-600">{{ sal.motivo }}</td>
                      <td class="p-3 text-slate-500">{{ sal.registradoPorNombre }}</td>
                      <td class="p-3 text-right"><button type="button" (click)="descargarPaseSalida(sal.id)" class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-[#14213d] hover:bg-slate-100 transition cursor-pointer">📄 Pase PDF</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <p class="m-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-ui-muted">No hay salidas anticipadas ni extracurriculares registradas.</p>
          }
        </section>
      </div>
    }

    @if (seccionPortal() === 'HORARIO') {
      <div class="space-y-5">
        <section class="rounded-2xl border border-ui-divider bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-sky-700">ORGANIZACIÓN ACADÉMICA</p>
              <h2 class="text-xl font-extrabold text-[#14213d] m-0 mt-0.5">Docentes asignados de mi hijo(a)</h2>
              <p class="m-0 mt-1 text-xs text-ui-muted">Plana docente por área curricular y suplencias activas en caso de licencia o reemplazo.</p>
            </div>
            <button type="button" (click)="descargarHorarioPdfPortal()" class="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#14213d] hover:bg-[#1f335c] px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer">
              📄 Descargar horario PDF
            </button>
          </div>

          <div class="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            @for (doc of docentesHijo(); track doc.asignacionDocenteId) {
              <article class="group relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-[#f8fbff] to-slate-50 p-4 shadow-2xs hover:border-sky-300 hover:shadow-sm transition">
                <div class="flex items-start gap-3">
                  <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#14213d] to-[#0369a1] text-xs font-extrabold text-white shadow-xs">
                    {{ inicialesDocente(doc.docenteTitularNombre) }}
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-start justify-between gap-2">
                      <strong class="block text-sm font-extrabold text-[#14213d] leading-snug">{{ doc.cursoNombre }}</strong>
                      @if (doc.aulaCodigo) {
                        <span class="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-mono font-bold text-sky-900">{{ doc.aulaCodigo }}</span>
                      }
                    </div>
                    <p class="m-0 mt-1 text-xs font-semibold text-slate-700">{{ doc.docenteTitularNombre }}</p>
                    @if (doc.docenteTitularCorreo) {
                      <p class="m-0 mt-0.5 text-[11px] text-slate-500 break-all">{{ doc.docenteTitularCorreo }}</p>
                    }
                  </div>
                </div>
                @if (doc.docenteSuplenteNombre) {
                  <div class="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-950">
                    <span class="block text-[10px] font-bold uppercase tracking-wider text-amber-800">Suplencia activa</span>
                    {{ doc.docenteSuplenteNombre }} ({{ doc.suplenciaTipo || 'JUSTIFICADA' }} · hasta {{ doc.suplenciaHasta }})
                  </div>
                }
              </article>
            } @empty {
              <p class="m-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-ui-muted sm:col-span-2 lg:col-span-3">Aún no hay docentes asignados para la sección actual.</p>
            }
          </div>
        </section>

        <section class="rounded-2xl border border-ui-divider bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-4">
          <div class="border-b border-slate-100 pb-3">
            <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-indigo-700">DISTRIBUCIÓN SEMANAL</p>
            <h3 class="text-lg font-extrabold m-0 mt-0.5 text-[#14213d]">Horario escolar semanal</h3>
          </div>
          @if (horarioHijo().length) {
            <div class="overflow-x-auto rounded-xl border border-slate-200">
              <table class="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead class="bg-slate-50 border-b border-slate-200 uppercase text-slate-600">
                  <tr>
                    <th class="w-28 bg-slate-100/80 border-r border-slate-200 p-3 font-bold">Hora</th>
                    @for (d of diasHorarioPortal(); track d.dia) {
                      <th class="p-3 text-center font-bold border-r last:border-r-0 border-slate-200">{{ d.label }}</th>
                    }
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">
                  @for (fila of filasHorarioPortal(); track fila.clave) {
                    <tr class="hover:bg-slate-50/40 transition">
                      <th class="whitespace-nowrap border-r border-slate-200 bg-slate-50/70 p-2.5 font-mono text-[11px] font-bold text-slate-700 align-middle">{{ fila.rango }}</th>
                      @if (fila.esRecreo) {
                        <td [attr.colspan]="diasHorarioPortal().length" class="bg-amber-50/70 p-2.5 text-center font-bold text-amber-900">☕ Recreo / Descanso</td>
                      } @else {
                        @for (d of diasHorarioPortal(); track d.dia) {
                          @let blk = fila.celdas[d.dia];
                          <td class="border-r last:border-r-0 border-slate-200 p-2 align-top">
                            @if (blk) {
                              <div class="rounded-lg border border-slate-200/80 bg-slate-50/60 p-2 space-y-1">
                                <p class="m-0 font-bold text-[#14213d] leading-snug">{{ blk.cursoNombre }}</p>
                                @if (blk.docenteTitularNombre) {
                                  <p class="m-0 text-[11px] text-slate-600 leading-tight">{{ blk.docenteTitularNombre }}</p>
                                }
                                @if (blk.aulaCodigo) {
                                  <span class="inline-flex rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-800">{{ blk.aulaCodigo }}</span>
                                }
                                @if (blk.docenteSuplenteNombre) {
                                  <span class="block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">Suplente: {{ blk.docenteSuplenteNombre }}</span>
                                }
                              </div>
                            } @else {
                              <span class="block text-center text-slate-300">—</span>
                            }
                          </td>
                        }
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <p class="m-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-ui-muted">No hay bloques horarios publicados para esta sección.</p>
          }
        </section>
      </div>
    }

    @if (seccionPortal() === 'INCIDENCIAS') {
      <section class="rounded-2xl border border-ui-divider bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-4">
        <div class="border-b border-slate-100 pb-3">
          <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-rose-700">BIENESTAR Y CONDUCTA</p>
          <h2 class="text-xl font-extrabold text-[#14213d] m-0 mt-0.5">Incidentes y convivencia escolar</h2>
          <p class="m-0 mt-1 text-xs text-ui-muted">Seguimiento formativo, acuerdos y citaciones registradas por tutoría, docencia o auxiliar.</p>
        </div>
        @if (incidenciasHijo().length) {
          <div class="space-y-3">
            @for (inc of incidenciasHijo(); track inc.id) {
              <article
                class="rounded-2xl border border-slate-200 border-l-4 bg-gradient-to-r from-slate-50/70 to-white p-4 space-y-2 shadow-2xs"
                [class.border-l-rose-600]="inc.gravedad === 'GRAVE'"
                [class.border-l-amber-500]="inc.gravedad !== 'GRAVE'"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-800">{{ inc.tipoIncidencia }}</span>
                    <span class="rounded-full px-2.5 py-0.5 text-[11px] font-bold" [class.bg-rose-100]="inc.gravedad === 'GRAVE'" [class.text-rose-800]="inc.gravedad === 'GRAVE'" [class.bg-amber-100]="inc.gravedad !== 'GRAVE'" [class.text-amber-900]="inc.gravedad !== 'GRAVE'">{{ inc.gravedad }}</span>
                    <span class="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-bold text-sky-900">{{ inc.estadoCaso }}</span>
                    @if (inc.requiereCitacionFamiliar) {
                      <span class="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white">Citación familiar requerida</span>
                    }
                  </div>
                  <span class="text-xs font-mono text-slate-500">{{ inc.fechaOcurrencia | date:'dd/MM/yyyy HH:mm' }}</span>
                </div>
                <p class="m-0 text-sm text-slate-800 leading-relaxed">{{ inc.descripcion }}</p>
                @if (inc.medidasAdoptadas) {
                  <p class="m-0 rounded-xl bg-slate-100/80 px-3 py-2 text-xs text-slate-700"><strong>Medidas adoptadas:</strong> {{ inc.medidasAdoptadas }}</p>
                }
              </article>
            }
          </div>
        } @else {
          <div class="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 text-center space-y-1">
            <strong class="block text-sm font-extrabold text-emerald-950">Sin incidencias conductuales registradas</strong>
            <p class="m-0 text-xs text-emerald-800">El estudiante mantiene una trayectoria de convivencia favorable en el periodo actual.</p>
          </div>
        }
      </section>
    }

    @if (seccionPortal() === 'TRAMITES') {
      <section class="grid gap-5 lg:grid-cols-2">
        <!-- 1. Justificación online de inasistencia -->
        <article class="rounded-2xl border border-ui-divider border-t-4 border-t-[#173B67] bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-4">
          <div class="border-b border-slate-100 pb-3">
            <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-[#173B67]">TRÁMITE DE ASISTENCIA</p>
            <h2 class="m-0 mt-0.5 text-lg font-extrabold text-[#14213d]">Justificación de inasistencia online</h2>
            <p class="m-0 mt-0.5 text-xs text-ui-muted">Sustenta faltas o descansos médicos para revisión de Auxiliar y Tutoría.</p>
          </div>
          <form (ngSubmit)="enviarJustificacionPortal()" class="grid gap-3 sm:grid-cols-2">
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700">
              Fecha de inasistencia *
              <app-ui-calendar [(ngModel)]="justFecha" name="justFecha" [required]="true" aria-label="Fecha de inasistencia" />
            </label>
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700">
              Motivo *
              <input type="text" [(ngModel)]="justMotivo" name="justMotivo" maxlength="250" required placeholder="Ej. Descanso médico / cita" class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#173B67] focus:outline-none" />
            </label>
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700 sm:col-span-2">
              Detalle / N° certificado (opcional)
              <input type="text" [(ngModel)]="justDetalle" name="justDetalle" maxlength="500" placeholder="Número de certificado médico u observación" class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#173B67] focus:outline-none" />
            </label>
            <div class="sm:col-span-2 flex justify-end">
              <button type="submit" [disabled]="guardandoTramite() || !justMotivo.trim()" class="min-h-10 rounded-xl bg-[#173B67] hover:bg-[#1f4e88] px-4 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-50">
                Enviar justificación
              </button>
            </div>
          </form>
          <div class="space-y-2 max-h-60 overflow-y-auto pt-2 border-t border-slate-100">
            @for (j of justificacionesPortal(); track j.id) {
              <div class="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <strong class="text-[#14213d]">{{ j.fechaInasistencia }} · {{ j.motivo }}</strong>
                  <span class="rounded-full px-2.5 py-0.5 font-bold" [class.bg-amber-100]="j.estado === 'PENDIENTE'" [class.text-amber-900]="j.estado === 'PENDIENTE'" [class.bg-emerald-100]="j.estado === 'APROBADA'" [class.text-emerald-900]="j.estado === 'APROBADA'" [class.bg-rose-100]="j.estado === 'RECHAZADA'" [class.text-rose-900]="j.estado === 'RECHAZADA'">{{ j.estado }}</span>
                </div>
                @if (j.respuestaRevision) { <p class="m-0 mt-1 text-slate-600"><strong>Respuesta:</strong> {{ j.respuestaRevision }}</p> }
              </div>
            } @empty {
              <p class="m-0 text-xs text-ui-muted">No has enviado justificaciones para este estudiante.</p>
            }
          </div>
        </article>

        <!-- 2. Solicitud de Citas y Entrevistas -->
        <article class="rounded-2xl border border-ui-divider border-t-4 border-t-[#0369a1] bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-4">
          <div class="border-b border-slate-100 pb-3">
            <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-[#0369a1]">ATENCIÓN A FAMILIAS</p>
            <h2 class="m-0 mt-0.5 text-lg font-extrabold text-[#14213d]">Citas y entrevistas</h2>
            <p class="m-0 mt-0.5 text-xs text-ui-muted">Agenda reuniones con Tutoría, Docencia o Dirección y consulta acuerdos.</p>
          </div>
          <form (ngSubmit)="solicitarCitaPortal()" class="grid gap-3 sm:grid-cols-2">
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700">
              Dirigido a *
              <select [(ngModel)]="citaRol" name="citaRol" class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#0369a1] focus:outline-none">
                <option value="TUTOR">Tutor de aula</option>
                <option value="DOCENTE">Docente de curso</option>
                <option value="DIRECCION">Dirección</option>
              </select>
            </label>
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700">
              Fecha y hora propuesta *
              <input type="datetime-local" [(ngModel)]="citaFechaHora" name="citaFechaHora" required class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#0369a1] focus:outline-none" />
            </label>
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700 sm:col-span-2">
              Motivo de la entrevista *
              <input type="text" [(ngModel)]="citaMotivo" name="citaMotivo" maxlength="250" required placeholder="Ej. Seguimiento académico o conductual" class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#0369a1] focus:outline-none" />
            </label>
            <div class="sm:col-span-2 flex justify-end">
              <button type="submit" [disabled]="guardandoTramite() || !citaMotivo.trim()" class="min-h-10 rounded-xl bg-sky-700 hover:bg-sky-800 px-4 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-50">
                Solicitar cita
              </button>
            </div>
          </form>
          <div class="space-y-2 max-h-60 overflow-y-auto pt-2 border-t border-slate-100">
            @for (c of citasPortal(); track c.id) {
              <div class="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <strong class="text-[#14213d]">{{ c.destinatarioRol }} · {{ c.fechaPropuesta | date:'dd/MM/yyyy HH:mm' }}</strong>
                  <span class="rounded-full bg-sky-100 px-2.5 py-0.5 font-bold text-sky-900">{{ c.estado }}</span>
                </div>
                <p class="m-0 mt-1 text-slate-700">{{ c.motivo }}</p>
                @if (c.acuerdosActa) { <p class="m-0 mt-1 text-emerald-800"><strong>Acuerdos:</strong> {{ c.acuerdosActa }}</p> }
              </div>
            } @empty {
              <p class="m-0 text-xs text-ui-muted">No tienes citas o entrevistas programadas todavía.</p>
            }
          </div>
        </article>
      </section>
    }

    @if (seccionPortal() === 'CALENDARIO') {
      <section class="rounded-2xl border border-ui-divider bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-indigo-700">AGENDA INSTITUCIONAL</p>
            <h2 class="text-xl font-extrabold text-[#14213d] m-0 mt-0.5">Calendario escolar</h2>
            <p class="m-0 mt-1 text-xs text-ui-muted">Fechas oficiales de evaluaciones, reuniones de padres, actuaciones y cierre de año lectivo.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                (click)="vistaCalendario.set('CALENDARIO')"
                class="min-h-9 rounded-lg px-3 text-xs font-bold transition cursor-pointer"
                [class.bg-[#14213d]]="vistaCalendario() === 'CALENDARIO'"
                [class.text-white]="vistaCalendario() === 'CALENDARIO'"
                [class.text-slate-700]="vistaCalendario() !== 'CALENDARIO'"
              >
                📅 Calendario
              </button>
              <button
                type="button"
                (click)="vistaCalendario.set('LISTA')"
                class="min-h-9 rounded-lg px-3 text-xs font-bold transition cursor-pointer"
                [class.bg-[#14213d]]="vistaCalendario() === 'LISTA'"
                [class.text-white]="vistaCalendario() === 'LISTA'"
                [class.text-slate-700]="vistaCalendario() !== 'LISTA'"
              >
                📋 Lista de eventos ({{ calendarioPortal().length }})
              </button>
            </div>
          </div>
        </div>

        @if (vistaCalendario() === 'CALENDARIO') {
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
              <div class="flex items-center gap-2">
                <button type="button" (click)="cambiarMesCalendario(-1)" aria-label="Mes anterior" class="h-9 w-9 rounded-lg border border-slate-300 bg-white font-bold text-[#14213d] hover:bg-slate-100 cursor-pointer">‹</button>
                <button type="button" (click)="irHoyCalendario()" class="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#14213d] hover:bg-slate-100 cursor-pointer">Hoy</button>
                <button type="button" (click)="cambiarMesCalendario(1)" aria-label="Mes siguiente" class="h-9 w-9 rounded-lg border border-slate-300 bg-white font-bold text-[#14213d] hover:bg-slate-100 cursor-pointer">›</button>
              </div>
              <strong class="text-base font-extrabold capitalize text-[#14213d]">{{ nombreMesCalendario() }}</strong>
              <span class="text-xs font-semibold text-ui-muted">{{ calendarioPortal().length }} evento(s) en total</span>
            </div>

            <div class="overflow-x-auto rounded-2xl border border-slate-200">
              <div class="min-w-[680px]">
                <div class="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  <div class="py-2.5">Lun</div>
                  <div class="py-2.5">Mar</div>
                  <div class="py-2.5">Mié</div>
                  <div class="py-2.5">Jue</div>
                  <div class="py-2.5">Vie</div>
                  <div class="py-2.5 text-amber-700">Sáb</div>
                  <div class="py-2.5 text-rose-700">Dom</div>
                </div>
                <div class="grid grid-cols-7 divide-x divide-y divide-slate-200 bg-white">
                  @for (celda of celdasCalendario(); track celda.fechaIso) {
                    <div
                      class="min-h-[104px] p-2 flex flex-col gap-1 transition"
                      [class.bg-slate-50/70]="!celda.enMes"
                      [class.ring-2]="celda.esHoy"
                      [class.ring-inset]="celda.esHoy"
                      [class.ring-[#0369a1]]="celda.esHoy"
                    >
                      <div class="flex items-center justify-between">
                        <span
                          class="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold"
                          [class.bg-[#14213d]]="celda.esHoy"
                          [class.text-white]="celda.esHoy"
                          [class.text-slate-800]="celda.enMes && !celda.esHoy"
                          [class.text-slate-400]="!celda.enMes"
                        >
                          {{ celda.dia }}
                        </span>
                      </div>
                      @for (ev of celda.eventos; track ev.id) {
                        <div
                          class="rounded-md px-1.5 py-1 text-[10px] font-bold leading-tight truncate"
                          [title]="ev.titulo + (ev.descripcion ? ' — ' + ev.descripcion : '')"
                          [class.bg-amber-100]="ev.tipoEvento === 'EVALUACION'"
                          [class.text-amber-950]="ev.tipoEvento === 'EVALUACION'"
                          [class.bg-emerald-100]="ev.tipoEvento === 'REUNION'"
                          [class.text-emerald-950]="ev.tipoEvento === 'REUNION'"
                          [class.bg-indigo-100]="ev.tipoEvento !== 'EVALUACION' && ev.tipoEvento !== 'REUNION'"
                          [class.text-indigo-950]="ev.tipoEvento !== 'EVALUACION' && ev.tipoEvento !== 'REUNION'"
                        >
                          {{ ev.titulo }}
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        } @else {
          @if (calendarioPortal().length) {
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              @for (ev of calendarioPortal(); track ev.id) {
                <article class="flex flex-col justify-between rounded-2xl border border-slate-200 border-t-4 border-t-indigo-600 bg-gradient-to-b from-slate-50/70 to-white p-4 shadow-2xs space-y-2.5">
                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider" [class.bg-amber-100]="ev.tipoEvento === 'EVALUACION'" [class.text-amber-900]="ev.tipoEvento === 'EVALUACION'" [class.bg-indigo-100]="ev.tipoEvento !== 'EVALUACION'" [class.text-indigo-900]="ev.tipoEvento !== 'EVALUACION'">
                        {{ ev.tipoEvento }}
                      </span>
                      <span class="rounded-lg bg-white border border-slate-200 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                        {{ ev.fechaInicio }}@if (ev.fechaFin && ev.fechaFin !== ev.fechaInicio) { · {{ ev.fechaFin }} }
                      </span>
                    </div>
                    <h3 class="m-0 text-sm font-extrabold text-[#14213d] leading-snug">{{ ev.titulo }}</h3>
                    @if (ev.descripcion) {
                      <p class="m-0 text-xs text-slate-600 leading-relaxed">{{ ev.descripcion }}</p>
                    }
                  </div>
                </article>
              }
            </div>
          } @else {
            <p class="m-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-ui-muted">No hay eventos próximos registrados en el calendario escolar.</p>
          }
        }
      </section>
    }

    @if (seccionPortal() === 'SALUD_CONSTANCIAS') {
      <section class="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <!-- Ficha de Salud y Emergencias -->
        <article class="rounded-2xl border border-ui-divider border-t-4 border-t-emerald-600 bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-4">
          <div class="border-b border-slate-100 pb-3">
            <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-emerald-700">BIENESTAR ESTUDIANTIL</p>
            <h2 class="m-0 mt-0.5 text-lg font-extrabold text-[#14213d]">Ficha de salud y contactos de emergencia</h2>
            <p class="m-0 mt-0.5 text-xs text-ui-muted">Mantén actualizados los datos médicos y teléfonos de atención inmediata para enfermería y auxiliar.</p>
          </div>
          <form (ngSubmit)="guardarSaludPortal()" class="grid gap-3 sm:grid-cols-2">
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700">
              Grupo sanguíneo
              <input type="text" [(ngModel)]="saludGrupo" name="saludGrupo" placeholder="Ej. O+, A+, B-" class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none" />
            </label>
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700">
              Seguro médico
              <input type="text" [(ngModel)]="saludSeguro" name="saludSeguro" placeholder="EsSalud, EPS, SIS…" class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none" />
            </label>
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700 sm:col-span-2">
              Alergias, vacunas o condiciones médicas
              <input type="text" [(ngModel)]="saludAlergias" name="saludAlergias" placeholder="Ninguna o especificar detalle relevante" class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none" />
            </label>
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700">
              Contacto de emergencia
              <input type="text" [(ngModel)]="saludContactoNombre" name="saludContactoNombre" placeholder="Nombre completo" class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none" />
            </label>
            <label class="grid gap-1.5 text-xs font-semibold text-slate-700">
              Teléfono de emergencia
              <input type="text" [(ngModel)]="saludContactoTelefono" name="saludContactoTelefono" placeholder="9 dígitos" class="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none" />
            </label>
            <div class="sm:col-span-2 flex justify-end pt-1">
              <button type="submit" [disabled]="guardandoTramite()" class="min-h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-50">
                Guardar ficha de salud
              </button>
            </div>
          </form>
        </article>

        <!-- Constancias PDF oficiales -->
        <article class="rounded-2xl border border-ui-divider border-t-4 border-t-[#14213d] bg-white p-5 sm:p-6 shadow-[var(--ui-card-shadow)] space-y-4">
          <div class="border-b border-slate-100 pb-3">
            <p class="m-0 text-[11px] font-bold uppercase tracking-wider text-[#173B67]">DOCUMENTOS OFICIALES</p>
            <h2 class="m-0 mt-0.5 text-lg font-extrabold text-[#14213d]">Constancias en PDF</h2>
            <p class="m-0 mt-0.5 text-xs text-ui-muted">Descarga inmediata de documentos emitidos con datos de matrícula vigente.</p>
          </div>
          <div class="grid gap-3">
            <button type="button" (click)="descargarConstancia('ESTUDIOS')" class="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 px-4 py-3 text-left transition cursor-pointer">
              <div>
                <strong class="block text-sm font-extrabold text-[#14213d]">Constancia de estudios</strong>
                <span class="block text-xs text-slate-600">Acredita matrícula activa en el grado y año lectivo.</span>
              </div>
              <span class="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#173B67]">📄 PDF</span>
            </button>
            <button type="button" (click)="descargarConstancia('VACANTE')" class="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 px-4 py-3 text-left transition cursor-pointer">
              <div>
                <strong class="block text-sm font-extrabold text-[#14213d]">Constancia de vacante</strong>
                <span class="block text-xs text-slate-600">Certificado institucional de reserva o asignación de aula.</span>
              </div>
              <span class="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#173B67]">📄 PDF</span>
            </button>
            <button type="button" (click)="descargarConstancia('NO_ADEUDO')" class="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 px-4 py-3 text-left transition cursor-pointer">
              <div>
                <strong class="block text-sm font-extrabold text-[#14213d]">Constancia de no adeudo</strong>
                <span class="block text-xs text-slate-600">Resumen de cumplimiento económico de obligaciones.</span>
              </div>
              <span class="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-emerald-800">📄 PDF</span>
            </button>
          </div>
        </article>
      </section>
    }
  }
`
})
export class PortalApoderadoPageComponent implements OnInit, OnDestroy {
    private readonly portal = inject(PortalFamiliarService);
    private readonly route = inject(ActivatedRoute, { optional: true });
    private readonly tesoreria = inject(TesoreriaService);
    private readonly evaluacion = inject(EvaluacionService);
    private readonly store = inject(AuthStore);
    private readonly gestionEscolar = inject(GestionEscolarService);
    private readonly asistenciaService = inject(AsistenciaService);
    readonly enviandoResumen = signal(false);
    readonly evolucionBimestral = computed(() => {
        const notas = this.notas();
        return this.periodos().map(p => {
            const delPeriodo = notas.filter(n => n.periodoId === p.id);
            return {
                periodoId: p.id,
                nombre: p.nombre,
                AD: delPeriodo.filter(n => n.nota === 'AD').length,
                A: delPeriodo.filter(n => n.nota === 'A').length,
                B: delPeriodo.filter(n => n.nota === 'B').length,
                C: delPeriodo.filter(n => n.nota === 'C').length
            };
        }).filter(x => x.AD + x.A + x.B + x.C > 0);
    });
    readonly hijos = signal<HijoPortalDto[]>([]);
    readonly matriculaId = signal<number | null>(null);
    readonly periodoId = signal<number | null>(null);
    readonly periodos = signal<PeriodoResponseDto[]>([]);
    readonly notas = signal<CalificacionPortalDto[]>([]);
    readonly pagos = signal<Stage9Payment[]>([]);
    readonly asistencias = signal<AsistenciaAulaResponseDto[]>([]);
    readonly horarioHijo = signal<HorarioPortalDto[]>([]);
    readonly diasHorarioPortal = computed(() => {
      const base = [
        { dia: 1, label: 'Lunes' },
        { dia: 2, label: 'Martes' },
        { dia: 3, label: 'Miércoles' },
        { dia: 4, label: 'Jueves' },
        { dia: 5, label: 'Viernes' },
      ];
      return this.horarioHijo().some(b => b.diaSemana === 6)
        ? [...base, { dia: 6, label: 'Sábado' }]
        : base;
    });
    readonly filasHorarioPortal = computed(() => {
      const grupos = new Map<string, { horaInicio: string; horaFin: string; items: HorarioPortalDto[] }>();
      for (const item of this.horarioHijo()) {
        const clave = `${item.horaInicio}|${item.horaFin}`;
        const grupo = grupos.get(clave);
        if (grupo) {
          grupo.items.push(item);
        } else {
          grupos.set(clave, { horaInicio: item.horaInicio, horaFin: item.horaFin, items: [item] });
        }
      }
      return Array.from(grupos.entries())
        .sort(([, a], [, b]) => a.horaInicio.localeCompare(b.horaInicio) || a.horaFin.localeCompare(b.horaFin))
        .map(([clave, { horaInicio, horaFin, items }]) => {
          const celdas: Record<number, HorarioPortalDto | undefined> = {};
          for (const it of items) {
            celdas[it.diaSemana] = it;
          }
          return {
            clave,
            rango: `${horaInicio.slice(0, 5)} – ${horaFin.slice(0, 5)}`,
            esRecreo: items.every(i => i.esRecreo),
            celdas,
          };
        });
    });
    readonly docentesHijo = signal<DocentePortalDto[]>([]);
    readonly incidenciasHijo = signal<IncidenciaPortalDto[]>([]);
    readonly salidasHijo = signal<SalidaEstudianteDto[]>([]);
    readonly justificacionesPortal = signal<JustificacionApoderadoDto[]>([]);
    readonly citasPortal = signal<CitaEntrevistaDto[]>([]);
    readonly calendarioPortal = signal<EventoCalendarioDto[]>([]);
    readonly guardandoTramite = signal(false);
    justFecha = new Date().toISOString().slice(0, 10);
    justMotivo = '';
    justDetalle = '';
    citaRol = 'TUTOR';
    citaFechaHora = new Date().toISOString().slice(0, 16);
    citaMotivo = '';
    saludGrupo = '';
    saludSeguro = '';
    saludAlergias = '';
    saludContactoNombre = '';
    saludContactoTelefono = '';
    readonly seccionPortal = signal<'NOTAS' | 'HORARIO' | 'ASISTENCIA' | 'INCIDENCIAS' | 'TRAMITES' | 'CALENDARIO' | 'SALUD_CONSTANCIAS'>('NOTAS');
    readonly vistaCalendario = signal<'CALENDARIO' | 'LISTA'>('CALENDARIO');
    readonly calendarioAnio = signal<number>(new Date().getFullYear());
    readonly calendarioMes = signal<number>(new Date().getMonth());
    readonly nombreMesCalendario = computed(() => {
      const f = new Date(this.calendarioAnio(), this.calendarioMes(), 1);
      return f.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
    });
    readonly celdasCalendario = computed(() => {
      const anio = this.calendarioAnio();
      const mes = this.calendarioMes();
      const primero = new Date(anio, mes, 1);
      const offsetLunes = (primero.getDay() + 6) % 7;
      const inicio = new Date(anio, mes, 1 - offsetLunes);
      const hoyIso = new Date().toISOString().slice(0, 10);
      const eventos = this.calendarioPortal();
      const celdas: Array<{ fechaIso: string; dia: number; enMes: boolean; esHoy: boolean; eventos: EventoCalendarioDto[] }> = [];
      for (let i = 0; i < 42; i++) {
        const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const fechaIso = `${yyyy}-${mm}-${dd}`;
        const delDia = eventos.filter(ev => {
          const ini = String(ev.fechaInicio ?? '').slice(0, 10);
          const fin = String(ev.fechaFin ?? ev.fechaInicio ?? '').slice(0, 10);
          return Boolean(ini) && fechaIso >= ini && fechaIso <= (fin || ini);
        });
        celdas.push({
          fechaIso,
          dia: d.getDate(),
          enMes: d.getMonth() === mes,
          esHoy: fechaIso === hoyIso,
          eventos: delDia
        });
      }
      return celdas;
    });
    readonly vistaPortal = signal<'RESUMEN' | 'HORARIO' | 'INCIDENCIAS' | 'TRAMITES'>('RESUMEN');
    readonly paginaAsistencia = signal<number>(1);
    readonly asistenciasPaginadas = computed(() => paginarRegistros(this.asistencias(), this.paginaAsistencia(), 10));
    readonly estado = signal<Stage9State>('loading');
    readonly mensaje = signal('');
    readonly aviso = signal('');
    readonly puedePagarOnline = computed(() => this.store.hasAnyRole(['APODERADO', 'SECRETARIA']));
    readonly pagosPendientes = computed(() =>
      this.pagos().filter(p => p.canPay ?? (p.status === 'PENDIENTE' || p.status === 'PAGO PARCIAL' || p.status === 'VENCIDO'))
    );
    readonly totalPendientePortal = computed(() =>
      this.pagosPendientes().reduce((sum, p) => sum + Number(p.rawAmount ?? p.amount ?? 0), 0)
    );
    readonly checkoutLote = signal<Stage9Payment[]>([]);
    readonly checkoutUrlPortal = signal<string | null>(null);
    readonly checkoutMontoPortal = signal<number>(0);
    readonly preparandoPagoPortal = signal(false);
    readonly verificandoCheckoutPortal = signal(false);
    readonly errorCheckoutPortal = signal<string | null>(null);
    readonly checkoutResumenPortal = computed(() =>
      this.checkoutLote().map(p => `${p.concept} — S/ ${Number(p.rawAmount ?? p.amount ?? 0).toFixed(2)}`)
    );
    private pollingPortal: ReturnType<typeof setInterval> | null = null;
    private revision = 0;
    readonly opciones = computed(() => this.hijos().map(h => ({ id: h.matriculaId, fullName: `${h.nombres} ${h.apellidoPaterno} ${h.apellidoMaterno}`, gradeLabel: `${h.grado} ${h.seccion} · ${h.anio}` })));
    readonly hijoActual = computed(() => this.hijos().find(h => h.matriculaId === this.matriculaId()));
    readonly opcionesPeriodos = computed(() => this.periodos().map(p => ({ id: p.id, label: p.nombre })));
    readonly notasPeriodo = computed(() => this.notas().filter(n => n.periodoId === this.periodoId()).map(n => ({ areaId: n.areaId, areaName: n.areaNombre, competenciaId: n.competenciaId, competenciaName: n.competenciaNombre, grade: n.nota, conclusion: n.conclusion })));
    readonly resumenCortoAsistencia = computed(() => {
        const total = this.asistencias().length;
        if (!total) return 'Sin registros';
        const presentes = this.asistencias().filter(a => a.estado === 'PRESENTE').length;
        return `${Math.round(presentes * 100 / total)}% asistencia (${presentes}/${total})`;
    });
    readonly proximoPagoResumen = computed(() => {
        const pendiente = this.pagos().find(p => p.status === 'PENDIENTE' || p.status === 'VENCIDO' || p.status === 'PAGO PARCIAL');
        if (!pendiente) {
            return { titulo: 'Al día', detalle: 'Sin cuotas pendientes registradas' };
        }
        return {
            titulo: `S/ ${Number(pendiente.amount).toFixed(2)} · ${pendiente.status}`,
            detalle: `${pendiente.concept} (Vence: ${pendiente.dueDate})`
        };
    });
    readonly resumenAsistencia = computed(() => {
        const total = this.asistencias().length;
        if (!total)
            return 'Sin registros de asistencia.';
        const presentes = this.asistencias().filter(a => a.estado === 'PRESENTE').length;
        const tardanzas = this.asistencias().filter(a => a.estado === 'TARDANZA').length;
        const faltasJustificadas = this.asistencias().filter(a => a.estado === 'FALTA_JUSTIFICADA').length;
        const faltasInjustificadas = this.asistencias().filter(a => a.estado === 'FALTA_INJUSTIFICADA').length;
        return `De ${total} registros: ${presentes} presentes (${Math.round(presentes * 100 / total)}%), ${tardanzas} tardanzas, ${faltasJustificadas} faltas justificadas y ${faltasInjustificadas} faltas injustificadas.`;
    });
    ngOnInit() {
        const sec = this.route?.snapshot?.data?.['seccionPortal'];
        if (
          sec === 'NOTAS' ||
          sec === 'HORARIO' ||
          sec === 'ASISTENCIA' ||
          sec === 'INCIDENCIAS' ||
          sec === 'TRAMITES' ||
          sec === 'CALENDARIO' ||
          sec === 'SALUD_CONSTANCIAS'
        ) {
            this.seccionPortal.set(sec);
        }
        this.cargar();
    }
    cargar() {
        this.estado.set('loading');
        this.portal.hijos().subscribe({ next: hijos => {
                this.hijos.set(hijos);
                if (!hijos.length) {
                    this.estado.set('empty');
                    return;
                }
                const guardado = this.leerMatriculaGuardada();
                const preferido = this.matriculaId() ?? guardado;
                const destino = preferido && hijos.some(h => h.matriculaId === preferido) ? preferido : hijos[0].matriculaId;
                this.seleccionar(destino);
            }, error: e => { this.estado.set('error'); this.mensaje.set(e?.error?.message ?? 'No se pudo cargar el portal familiar.'); } });
    }
    seleccionar(id: number) {
        const hijo = this.hijos().find(h => h.matriculaId === id);
        if (!hijo)
            return;
        const revision = ++this.revision;
        this.matriculaId.set(id);
        this.guardarMatriculaSeleccionada(id);
        this.periodoId.set(null);
        this.estado.set('loading');
        this.notas.set([]);
        this.pagos.set([]);
        this.asistencias.set([]);
        this.aviso.set('');
        const obligaciones = this.store.hasAnyRole(['DIRECCION']) ? this.tesoreria.listarObligaciones(id) : this.tesoreria.listarMisObligaciones();
        const horario$ = typeof this.portal.horarioHijo === 'function' ? this.portal.horarioHijo(id).pipe(catchError(() => of([]))) : of([]);
        const docentes$ = typeof this.portal.docentesHijo === 'function' ? this.portal.docentesHijo(id).pipe(catchError(() => of([]))) : of([]);
        const incidencias$ = typeof this.portal.incidenciasHijo === 'function' ? this.portal.incidenciasHijo(id).pipe(catchError(() => of([]))) : of([]);
        const salidas$ = typeof this.portal.salidasHijo === 'function' ? this.portal.salidasHijo(id).pipe(catchError(() => of([]))) : of([]);
        forkJoin({ notas: this.portal.calificaciones(id), periodos: this.portal.periodos(id), asistencias: this.portal.asistencia(id), obligaciones, horario: horario$, docentes: docentes$, incidencias: incidencias$, salidas: salidas$ }).subscribe({ next: datos => {
                if (revision !== this.revision)
                    return;
                this.notas.set(datos.notas);
                this.periodos.set(datos.periodos);
                this.periodoId.set(datos.periodos[0]?.id ?? null);
                this.asistencias.set(datos.asistencias);
                this.horarioHijo.set(datos.horario);
                this.docentesHijo.set(datos.docentes);
                this.incidenciasHijo.set(datos.incidencias);
                this.salidasHijo.set(datos.salidas);
                this.pagos.set(datos.obligaciones.filter(o => o.matriculaId === id && o.estado !== 'CANCELADO_POR_TRASLADO').map(o => {
                    const monto = o.saldoPendiente > 0 ? o.saldoPendiente : o.totalPagado;
                    const pagable = o.saldoPendiente > 0 && (o.estado === 'PENDIENTE' || o.estado === 'PAGADO_PARCIAL' || o.estado === 'VENCIDO');
                    return {
                        id: o.id,
                        concept: o.saldoPendiente > 0 ? `${o.descripcion} (saldo por pagar)` : o.descripcion,
                        schoolYear: hijo.anio,
                        amount: monto,
                        rawAmount: monto,
                        amountLabel: o.saldoPendiente > 0 ? 'Saldo pendiente' : 'Pagado',
                        currency: 'PEN',
                        dueDate: o.fechaVencimiento,
                        status: o.estado === 'PAGADO_TOTAL' ? 'PAGADO' : o.estado === 'PAGADO_PARCIAL' ? 'PAGO PARCIAL' : o.estado === 'VENCIDO' ? 'VENCIDO' : o.estado === 'PENDIENTE' ? 'PENDIENTE' : 'SIN ESTADO',
                        canPay: pagable,
                        canDownloadReceipt: o.estado === 'PAGADO_TOTAL'
                    };
                }));
                this.estado.set('normal');
                const sec = this.seccionPortal();
                if (sec === 'TRAMITES' || sec === 'CALENDARIO' || sec === 'SALUD_CONSTANCIAS') {
                    this.abrirTabTramites();
                }
            }, error: e => { if (revision !== this.revision)
                return; this.estado.set('error'); this.mensaje.set(e?.error?.message ?? 'No se pudo consultar la información del estudiante.'); } });
    }
    pagarCuotaPortal(payment: Stage9Payment): void {
        if (!this.puedePagarOnline() || !payment.id || this.preparandoPagoPortal()) return;
        this.iniciarCheckoutPortal([payment]);
    }
    pagarTodoPorAdelantadoPortal(): void {
        const lote = this.pagosPendientes();
        if (!this.puedePagarOnline() || !lote.length || this.preparandoPagoPortal()) return;
        this.iniciarCheckoutPortal(lote);
    }
    private iniciarCheckoutPortal(lote: Stage9Payment[]): void {
        this.cerrarCheckoutPortal();
        this.preparandoPagoPortal.set(true);
        this.errorCheckoutPortal.set(null);
        const total = lote.reduce((sum, p) => sum + Number(p.rawAmount ?? p.amount ?? 0), 0);
        const peticion = lote.length === 1
            ? this.tesoreria.crearPreferenciaMercadoPago({ obligacionPagoId: lote[0].id })
            : this.tesoreria.crearPreferenciaAdelantoMercadoPago({ obligacionPagoIds: lote.map(p => p.id) });
        peticion.subscribe({
            next: pref => {
                this.preparandoPagoPortal.set(false);
                try {
                    const url = new URL(pref.initPoint);
                    const dominio = url.hostname.toLowerCase();
                    if (url.protocol !== 'https:' || !['mercadopago.com', 'mercadopago.com.pe'].some(base => dominio === base || dominio.endsWith(`.${base}`))) {
                        throw new Error('URL de Mercado Pago no válida');
                    }
                    this.checkoutUrlPortal.set(url.toString());
                    this.checkoutMontoPortal.set(total);
                    this.checkoutLote.set(lote);
                    if (this.pollingPortal) clearInterval(this.pollingPortal);
                    this.pollingPortal = setInterval(() => this.confirmarCheckoutPortal(), 10000);
                } catch {
                    this.aviso.set('Mercado Pago devolvió un enlace de pago no válido.');
                }
            },
            error: err => {
                this.preparandoPagoPortal.set(false);
                this.aviso.set(err?.error?.message ?? 'No se pudo iniciar el pago con Mercado Pago.');
            }
        });
    }
    simularPagoPortal(evento: PagoSimuladoEvent): void {
        const lote = this.checkoutLote();
        if (!this.puedePagarOnline() || !lote.length || this.verificandoCheckoutPortal()) return;
        this.verificandoCheckoutPortal.set(true);
        this.errorCheckoutPortal.set(null);
        const finalizarExito = () => {
            this.cerrarCheckoutPortal();
            this.aviso.set(lote.length > 1
                ? `Pago adelantado de ${lote.length} cuotas confirmado con Mercado Pago.`
                : 'Pago confirmado y boleta registrada con Mercado Pago.');
            const idActual = this.matriculaId();
            if (idActual) this.seleccionar(idActual);
        };
        const manejarFallo = (err: { error?: { message?: string } }) => {
            this.verificandoCheckoutPortal.set(false);
            this.errorCheckoutPortal.set(err?.error?.message ?? 'No se pudo completar el pago con Mercado Pago.');
        };
        if (lote.length === 1) {
            this.tesoreria.simularPagoMercadoPago(lote[0].id, evento.metodoPago, evento.referenciaOperacion)
                .subscribe({ next: finalizarExito, error: manejarFallo });
            return;
        }
        this.tesoreria.simularPagoAdelantoMercadoPago(lote.map(p => p.id), evento.metodoPago, evento.referenciaOperacion)
            .subscribe({ next: finalizarExito, error: manejarFallo });
    }
    confirmarCheckoutPortal(): void {
        const lote = this.checkoutLote();
        if (!this.puedePagarOnline() || !lote.length || this.verificandoCheckoutPortal()) return;
        this.verificandoCheckoutPortal.set(true);
        this.errorCheckoutPortal.set(null);
        const manejarError = (err: { error?: { message?: string } }) => {
            this.verificandoCheckoutPortal.set(false);
            this.errorCheckoutPortal.set(err?.error?.message ?? 'No se pudo verificar el estado en Mercado Pago.');
        };
        if (lote.length === 1) {
            this.tesoreria.confirmarPago(lote[0].id).subscribe({
                next: pago => {
                    this.verificandoCheckoutPortal.set(false);
                    if (!pago) return;
                    this.cerrarCheckoutPortal();
                    this.aviso.set('Pago confirmado en Mercado Pago.');
                    const idActual = this.matriculaId();
                    if (idActual) this.seleccionar(idActual);
                },
                error: manejarError
            });
            return;
        }
        this.tesoreria.confirmarPagoAdelanto(lote.map(p => p.id)).subscribe({
            next: pagos => {
                this.verificandoCheckoutPortal.set(false);
                if (!pagos?.length) return;
                this.cerrarCheckoutPortal();
                this.aviso.set('Pago adelantado confirmado en Mercado Pago.');
                const idActual = this.matriculaId();
                if (idActual) this.seleccionar(idActual);
            },
            error: manejarError
        });
    }
    cerrarCheckoutPortal(): void {
        this.ngOnDestroy();
        this.checkoutLote.set([]);
        this.checkoutUrlPortal.set(null);
        this.checkoutMontoPortal.set(0);
        this.verificandoCheckoutPortal.set(false);
        this.errorCheckoutPortal.set(null);
    }
    descargarBoletaPortal(payment: Stage9Payment): void {
        this.tesoreria.descargarConstancia(payment.id).subscribe({
            next: blob => guardarDescarga(blob, `boleta_${payment.id}.pdf`),
            error: () => this.aviso.set('No se pudo descargar la boleta PDF.')
        });
    }
    abrirTabTramites(): void {
        this.vistaPortal.set('TRAMITES');
        const matId = this.matriculaId();
        const hijo = this.hijoActual();
        if (!matId || !hijo) return;
        this.gestionEscolar.listarJustificaciones(matId).pipe(catchError(() => of([]))).subscribe(j => this.justificacionesPortal.set(j));
        this.gestionEscolar.listarCitas(matId).pipe(catchError(() => of([]))).subscribe(c => this.citasPortal.set(c));
        this.gestionEscolar.listarCalendario(hijo.anioLectivoId).pipe(catchError(() => of([]))).subscribe(ev => {
            this.calendarioPortal.set(ev);
            if (ev.length > 0) {
                const pref = `${this.calendarioAnio()}-${String(this.calendarioMes() + 1).padStart(2, '0')}`;
                const hayEnMesActual = ev.some(item => String(item.fechaInicio ?? '').startsWith(pref));
                if (!hayEnMesActual) {
                    const hoy = new Date().toISOString().slice(0, 10);
                    const elegido = ev.find(item => String(item.fechaInicio ?? '').slice(0, 10) >= hoy) ?? ev[0];
                    const iso = String(elegido?.fechaInicio ?? '').slice(0, 10);
                    const [y, m] = iso.split('-').map(Number);
                    if (y > 2000 && m >= 1 && m <= 12) {
                        this.calendarioAnio.set(y);
                        this.calendarioMes.set(m - 1);
                    }
                }
            }
        });
        this.gestionEscolar.obtenerFichaSalud(hijo.estudianteId).pipe(catchError(() => of({} as FichaSaludDto))).subscribe(s => {
            this.saludGrupo = s.grupoSanguineo ?? '';
            this.saludSeguro = s.seguroMedico ?? '';
            this.saludAlergias = s.alergias ?? '';
            this.saludContactoNombre = s.contactoEmergenciaNombre ?? '';
            this.saludContactoTelefono = s.contactoEmergenciaTelefono ?? '';
        });
    }
    enviarJustificacionPortal(): void {
        const matId = this.matriculaId();
        if (!matId || !this.justMotivo.trim() || this.guardandoTramite()) return;
        this.guardandoTramite.set(true);
        this.gestionEscolar.crearJustificacion({
            matriculaId: matId,
            fechaInasistencia: this.justFecha,
            motivo: this.justMotivo.trim(),
            detalle: this.justDetalle.trim() || undefined
        }).subscribe({
            next: () => {
                this.guardandoTramite.set(false);
                this.justMotivo = '';
                this.justDetalle = '';
                this.aviso.set('Justificación enviada al Auxiliar / Secretaría para su revisión.');
                this.abrirTabTramites();
            },
            error: () => this.guardandoTramite.set(false)
        });
    }
    solicitarCitaPortal(): void {
        const matId = this.matriculaId();
        if (!matId || !this.citaMotivo.trim() || this.guardandoTramite()) return;
        this.guardandoTramite.set(true);
        const fechaIso = new Date(this.citaFechaHora).toISOString();
        this.gestionEscolar.crearCita({
            matriculaId: matId,
            destinatarioRol: this.citaRol,
            fechaPropuesta: fechaIso,
            motivo: this.citaMotivo.trim()
        }).subscribe({
            next: () => {
                this.guardandoTramite.set(false);
                this.citaMotivo = '';
                this.aviso.set('Solicitud de cita registrada correctamente.');
                this.abrirTabTramites();
            },
            error: () => this.guardandoTramite.set(false)
        });
    }
    guardarSaludPortal(): void {
        const hijo = this.hijoActual();
        if (!hijo || this.guardandoTramite()) return;
        this.guardandoTramite.set(true);
        this.gestionEscolar.guardarFichaSalud(hijo.estudianteId, {
            grupoSanguineo: this.saludGrupo.trim(),
            seguroMedico: this.saludSeguro.trim(),
            alergias: this.saludAlergias.trim(),
            contactoEmergenciaNombre: this.saludContactoNombre.trim(),
            contactoEmergenciaTelefono: this.saludContactoTelefono.trim()
        }).subscribe({
            next: () => {
                this.guardandoTramite.set(false);
                this.aviso.set('Ficha de salud y emergencias actualizada.');
            },
            error: () => this.guardandoTramite.set(false)
        });
    }
    descargarConstancia(tipo: 'ESTUDIOS' | 'VACANTE' | 'NO_ADEUDO'): void {
        const matId = this.matriculaId();
        if (!matId) return;
        this.gestionEscolar.descargarConstanciaTipo(matId, tipo).subscribe({
            next: blob => guardarDescarga(blob, `constancia-${tipo.toLowerCase()}-${matId}.pdf`),
            error: () => this.aviso.set('No se pudo descargar la constancia PDF.')
        });
    }
    descargarHorarioPdfPortal(): void {
        const matId = this.matriculaId();
        if (!matId) return;
        this.portal.descargarHorarioPdf(matId).subscribe({
            next: blob => guardarDescarga(blob, `horario-escolar-${matId}.pdf`),
            error: () => this.aviso.set('No se pudo descargar el horario en PDF.')
        });
    }
    etiquetaBotonCorreo(): string {
        switch (this.seccionPortal()) {
            case 'HORARIO':
                return '📧 Enviar horario y docentes';
            case 'NOTAS':
                return '📧 Enviar notas por correo';
            case 'ASISTENCIA':
                return '📧 Enviar asistencia por correo';
            case 'INCIDENCIAS':
                return '📧 Enviar reporte de convivencia';
            case 'TRAMITES':
                return '📧 Enviar trámites por correo';
            case 'CALENDARIO':
                return '📧 Enviar calendario por correo';
            case 'SALUD_CONSTANCIAS':
                return '📧 Enviar ficha de salud por correo';
            default:
                return '📧 Enviar resumen por correo';
        }
    }
    enviarResumenSemanalPortal(): void {
        const matId = this.matriculaId();
        if (!matId || this.enviandoResumen()) return;
        this.enviandoResumen.set(true);
        this.portal.enviarResumenSemanal(matId, this.seccionPortal()).subscribe({
            next: res => {
                this.enviandoResumen.set(false);
                this.aviso.set(res?.mensaje || 'Información enviada a tu correo.');
            },
            error: () => {
                this.enviandoResumen.set(false);
                this.aviso.set('No se pudo enviar el correo solicitado.');
            }
        });
    }
    descargarPaseSalida(salidaId: number): void {
        this.asistenciaService.descargarPaseSalidaPdf(salidaId).subscribe({
            next: blob => guardarDescarga(blob, `pase-salida-${salidaId}.pdf`),
            error: () => this.aviso.set('No se pudo descargar el pase de salida PDF.')
        });
    }
    ngOnDestroy(): void {
        if (this.pollingPortal) clearInterval(this.pollingPortal);
        this.pollingPortal = null;
    }
    descargar(id: number) {
        if (id !== this.matriculaId() || !this.hijos().some(h => h.matriculaId === id))
            return;
        this.evaluacion.descargarLibretaPdf(id).subscribe({ next: blob => guardarDescarga(blob, `libreta_${id}.pdf`), error: () => this.aviso.set('No se pudo descargar la libreta.') });
    }
    cambiarMesCalendario(delta: number): void {
        const d = new Date(this.calendarioAnio(), this.calendarioMes() + delta, 1);
        this.calendarioAnio.set(d.getFullYear());
        this.calendarioMes.set(d.getMonth());
    }
    irHoyCalendario(): void {
        const hoy = new Date();
        this.calendarioAnio.set(hoy.getFullYear());
        this.calendarioMes.set(hoy.getMonth());
    }
    inicialesDocente(nombre: string): string {
        const partes = (nombre || '').trim().split(/\s+/).filter(Boolean);
        if (!partes.length) return 'DK';
        return (partes[0][0] + (partes.length > 1 ? partes[1][0] : '')).toUpperCase();
    }
    private leerMatriculaGuardada(): number | null {
        try {
            const raw = sessionStorage.getItem(STORAGE_PORTAL_STUDENT_KEY);
            const num = raw ? Number(raw) : NaN;
            return Number.isSafeInteger(num) && num > 0 ? num : null;
        } catch {
            return null;
        }
    }
    private guardarMatriculaSeleccionada(id: number): void {
        try {
            sessionStorage.setItem(STORAGE_PORTAL_STUDENT_KEY, String(id));
        } catch {
            // ignore storage errors in restricted environments
        }
    }
}
