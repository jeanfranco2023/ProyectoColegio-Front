import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, ViewEncapsulation } from '@angular/core';
import { AppAlertComponent } from '../../shared/ui/app-alert.component';
import { ListStateComponent } from '../../shared/ui/list-state.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge.component';
import { UiDatePePipe } from '../../shared/ui/ui-date-pe.pipe';
import { UiPaginacionComponent, paginarRegistros } from '../../shared/ui/ui-paginacion.component';
import { Stage9PeriodOption, Stage9State, Stage9TutorFilters, Stage9TutorStudent } from './stage9.contract';

@Component({
  selector: 'app-seguimiento-tutoria-screen',
  standalone: true,
  imports: [CommonModule, AppAlertComponent, ListStateComponent, StatusBadgeComponent, UiDatePePipe, UiPaginacionComponent],
  template: `
    <section class="mx-auto w-full max-w-[1360px] p-6 font-sans text-ui-text max-[700px]:px-[14px] max-[700px]:pt-4 max-[700px]:pb-6" aria-labelledby="ui-s9-tutor-title">
      <header class="s9-header mb-[22px] border-t-[3px] border-t-ui-gold pt-3 max-[700px]:mb-[18px]"><p class="text-[11px] leading-[1.4] tracking-[.075em] font-bold text-ui-muted">TUTOR</p><h1 id="ui-s9-tutor-title" class="tracking-[-.025em]">Seguimiento de tutoría</h1><p class="text-[13px] leading-[1.5] text-ui-muted">Consulta la asistencia, incidencias y observaciones de tus estudiantes.</p></header>
      @if (state === 'error') { <ui-app-alert tone="error" title="No se pudo cargar el seguimiento" [message]="errorMessage" /><button class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-transparent px-4 py-2 text-center font-sans text-[14px] leading-[1.2] font-semibold no-underline transition-[background-color,border-color,color,box-shadow] duration-[140ms] [cursor:pointer] focus-visible:outline-3 focus-visible:outline-ui-focus focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:!border-ui-divider disabled:bg-ui-surface-soft disabled:text-ui-muted aria-disabled:cursor-not-allowed aria-disabled:!border-ui-divider aria-disabled:bg-ui-surface-soft aria-disabled:text-ui-muted !border-ui-divider bg-ui-surface text-ui-text hover:bg-ui-surface-soft mb-4 mt-2" type="button" (click)="retry.emit()">Reintentar</button> }
      <div class="s9-filters s9-actions mb-[18px] flex flex-wrap items-end gap-[14px] max-[700px]:grid max-[700px]:grid-cols-1 max-[700px]:gap-3"><label class="s9-field flex min-w-0 flex-col gap-[7px] font-sans text-[13px] leading-[1.4] font-medium text-ui-muted">Sección<select [value]="filters.sectionId ?? ''" (change)="updateFilter('sectionId', +$any($event.target).value)">@for (section of sections; track section.id) { <option [value]="section.id">{{ section.label }}</option> }</select></label><label class="s9-field flex min-w-0 flex-col gap-[7px] font-sans text-[13px] leading-[1.4] font-medium text-ui-muted">Periodo<select [value]="filters.periodId ?? ''" (change)="updateFilter('periodId', +$any($event.target).value)">@for (period of periods; track period.id) { <option [value]="period.id">{{ period.label }}</option> }</select></label><label class="s9-field flex min-w-0 flex-col gap-[7px] font-sans text-[13px] leading-[1.4] font-medium text-ui-muted">Buscar estudiante<input type="search" [value]="filters.search" (input)="updateFilter('search', $any($event.target).value)" placeholder="Nombre o matrícula" /></label></div>
      <div class="s9-kpis mb-[18px] grid grid-cols-4 gap-3 max-[700px]:grid-cols-2 max-[700px]:gap-2"><article><span>Estudiantes</span><strong>{{ studentCount }}</strong></article><article><span>Asistencia</span><strong>{{ attendanceSummary }}</strong></article><article><span>Incidencias</span><strong>{{ incidentCount }}</strong></article><article><span>Observaciones</span><strong>{{ observationCount }}</strong></article></div>
      <section class="mb-[18px] min-w-0 rounded-2xl border border-ui-divider bg-ui-surface p-5 shadow-[var(--ui-card-shadow)] max-[700px]:rounded-xl max-[700px]:px-[14px] max-[700px]:py-4" aria-labelledby="ui-s9-tutor-list-title"><div class="s9-card-hd mb-4 flex items-start justify-between gap-3"><div><p class="text-[11px] leading-[1.4] tracking-[.075em] font-bold text-ui-muted">ESTUDIANTES ASIGNADOS</p><h2 id="ui-s9-tutor-list-title" class="tracking-[-.025em]">Mi sección</h2></div></div>
        @if (state === 'loading') { <ui-list-state state="loading" title="Cargando estudiantes" /> }
        @else if (state === 'empty') { <ui-list-state state="empty" title="Sin estudiantes asignados" message="No hay estudiantes asignados a esta sección." /> }
        @else if (state === 'normal') { <div class="w-full overflow-x-auto overscroll-x-contain"><table class="s9-table w-full min-w-[620px] border-collapse text-left text-[13px]" data-mobile-table-cards=""><thead><tr><th>Estudiante</th><th>Asistencia</th><th>Incidencias</th><th>Observaciones</th><th>Última actividad</th><th></th></tr></thead><tbody>@for (student of studentsPaginados; track student.id) { <tr><td data-label="Estudiante">{{ student.fullName }}</td><td data-label="Asistencia"><ui-status-badge [label]="student.attendanceSummary" [tone]="student.attendanceSummary.includes('falta') ? 'warning' : 'success'" /></td><td data-label="Incidencias">{{ student.incidentsSummary }}</td><td data-label="Observaciones">{{ student.observationsCount }}</td><td data-label="Última actividad">{{ student.lastActivity | uiDatePe }}</td><td data-label="Acción"><button class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-transparent px-4 py-2 text-center font-sans text-[14px] leading-[1.2] font-semibold no-underline transition-[background-color,border-color,color,box-shadow] duration-[140ms] [cursor:pointer] focus-visible:outline-3 focus-visible:outline-ui-focus focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:!border-ui-divider disabled:bg-ui-surface-soft disabled:text-ui-muted aria-disabled:cursor-not-allowed aria-disabled:!border-ui-divider aria-disabled:bg-ui-surface-soft aria-disabled:text-ui-muted !border-ui-divider bg-ui-surface text-ui-text hover:bg-ui-surface-soft min-h-11 !px-3" type="button" (click)="studentRequested.emit(student.id)">Ver</button></td></tr> }</tbody></table></div><ui-paginacion [totalRegistros]="students.length" [paginaActual]="paginaActual" [tamanoPagina]="10" etiqueta="estudiantes" ariaLabel="Paginación de estudiantes asignados" (cambioPagina)="paginaActual = $event" /> }
      </section>
    </section>
  `,
styleUrls: ['./stage9-shared.css'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeguimientoTutoriaComponent {
  @Input() state: Stage9State = 'empty';
  @Input() errorMessage = 'Intenta cargar el seguimiento otra vez.';
  @Input() filters: Stage9TutorFilters = { sectionId: null, periodId: null, search: '' };
  @Input() sections: Array<{ id: number; label: string }> = [];
  @Input() periods: Stage9PeriodOption[] = [];
  @Input() students: Stage9TutorStudent[] = [];
  paginaActual = 1;
  get studentsPaginados(): Stage9TutorStudent[] { return paginarRegistros(this.students, this.paginaActual, 10); }
  @Input() studentCount = 0;
  @Input() attendanceSummary = '—';
  @Input() incidentCount = 0;
  @Input() observationCount = 0;
  @Output() readonly filtersChanged = new EventEmitter<Stage9TutorFilters>();
  @Output() readonly studentRequested = new EventEmitter<number>();
  @Output() readonly retry = new EventEmitter<void>();

  updateFilter<K extends keyof Stage9TutorFilters>(key: K, value: Stage9TutorFilters[K]): void {
    this.filtersChanged.emit({ ...this.filters, [key]: value });
  }
}
