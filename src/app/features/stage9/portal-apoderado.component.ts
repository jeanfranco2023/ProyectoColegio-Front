import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, ViewEncapsulation } from '@angular/core';
import { AppAlertComponent } from '../../shared/ui/app-alert.component';
import { ListStateComponent } from '../../shared/ui/list-state.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge.component';
import { UiDatePePipe } from '../../shared/ui/ui-date-pe.pipe';
import { UiPaginacionComponent, paginarRegistros } from '../../shared/ui/ui-paginacion.component';
import { Stage9GradeRow, Stage9Payment, Stage9PeriodOption, Stage9State, Stage9StudentOption } from './stage9.contract';

@Component({
  selector: 'app-portal-apoderado-screen',
  standalone: true,
  imports: [CommonModule, AppAlertComponent, ListStateComponent, StatusBadgeComponent, UiDatePePipe, UiPaginacionComponent],
  template: `
    <section class="mx-auto w-full max-w-[1360px] p-6 font-sans text-ui-text max-[700px]:px-[14px] max-[700px]:pt-4 max-[700px]:pb-6" aria-labelledby="ui-s9-guardian-title">
      <header class="s9-header mb-[22px] border-t-[3px] border-t-ui-gold pt-3 max-[700px]:mb-[18px]">
        <p class="text-[11px] leading-[1.4] tracking-[.075em] font-bold text-ui-muted">PORTAL FAMILIAR · APODERADO</p>
        <h1 id="ui-s9-guardian-title" class="tracking-[-.025em]">{{ hidePayments ? 'Notas y libreta escolar' : 'Portal del apoderado' }}</h1>
        <p class="text-[13px] leading-[1.5] text-ui-muted">{{ hidePayments ? 'Consulta las calificaciones CNEB y descarga la libreta oficial de tus hijos.' : 'Consulta las notas y el estado de cuenta de tus hijos.' }}</p>
      </header>
      @if (state === 'error') {
        <ui-app-alert tone="error" title="No se pudo cargar el portal" [message]="errorMessage" />
        <button class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-transparent px-4 py-2 text-center font-sans text-[14px] leading-[1.2] font-semibold no-underline transition-[background-color,border-color,color,box-shadow] duration-[140ms] [cursor:pointer] focus-visible:outline-3 focus-visible:outline-ui-focus focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:!border-ui-divider disabled:bg-ui-surface-soft disabled:text-ui-muted aria-disabled:cursor-not-allowed aria-disabled:!border-ui-divider aria-disabled:bg-ui-surface-soft aria-disabled:text-ui-muted !border-ui-divider bg-ui-surface text-ui-text hover:bg-ui-surface-soft mb-4 mt-2" type="button" (click)="retry.emit()">Reintentar</button>
      }
      <div class="s9-filters s9-actions mb-[18px] flex flex-wrap items-end gap-[14px] max-[700px]:grid max-[700px]:grid-cols-1 max-[700px]:gap-3">
        <label class="s9-field flex min-w-0 flex-col gap-[7px] font-sans text-[13px] leading-[1.4] font-medium text-ui-muted">Hijo
          <select [value]="selectedStudentId ?? ''" (change)="childSelected.emit(+$any($event.target).value)">
            @for (student of children; track student.id) { <option [value]="student.id">{{ student.fullName }} · {{ student.gradeLabel }}</option> }
          </select>
        </label>
        <label class="s9-field flex min-w-0 flex-col gap-[7px] font-sans text-[13px] leading-[1.4] font-medium text-ui-muted">Periodo
          <select [value]="selectedPeriodId ?? ''" (change)="periodSelected.emit(+$any($event.target).value)">
            @for (period of periods; track period.id) { <option [value]="period.id">{{ period.label }}</option> }
          </select>
        </label>
        <button class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-transparent px-4 py-2 text-center font-sans text-[14px] leading-[1.2] font-semibold no-underline transition-[background-color,border-color,color,box-shadow] duration-[140ms] [cursor:pointer] focus-visible:outline-3 focus-visible:outline-ui-focus focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:!border-ui-divider disabled:bg-ui-surface-soft disabled:text-ui-muted aria-disabled:cursor-not-allowed aria-disabled:!border-ui-divider aria-disabled:bg-ui-surface-soft aria-disabled:text-ui-muted bg-ui-action text-ui-action-text hover:opacity-90" type="button" [disabled]="!selectedStudentId || !selectedPeriodId" (click)="reportRequested.emit({ studentId: selectedStudentId!, periodId: selectedPeriodId! })">Descargar reporte</button>
      </div>
      <div class="grid gap-[18px] grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] max-[700px]:grid-cols-1" [class.!grid-cols-1]="hidePayments">
        <section class="mb-[18px] min-w-0 rounded-2xl border border-ui-divider bg-ui-surface p-5 shadow-[var(--ui-card-shadow)] max-[700px]:rounded-xl max-[700px]:px-[14px] max-[700px]:py-4" aria-labelledby="ui-s9-grades-title">
          <div class="s9-card-hd mb-4 flex items-start justify-between gap-3"><div><p class="text-[11px] leading-[1.4] tracking-[.075em] font-bold text-ui-muted">RENDIMIENTO ACADÉMICO</p><h2 id="ui-s9-grades-title" class="tracking-[-.025em]">Notas por área</h2></div><span class="self-center whitespace-nowrap rounded-full bg-ui-warning-bg px-[10px] py-[7px] text-[11px] font-semibold text-ui-warning-text max-[700px]:max-w-[136px] max-[700px]:whitespace-normal max-[700px]:text-center max-[700px]:text-[11px]">Escala CNEB · AD / A / B / C</span></div>
          @if (state === 'loading') { <ui-list-state state="loading" title="Cargando notas" /> }
          @else if (state === 'empty') { <ui-list-state state="empty" title="Sin notas para este periodo" message="Las notas aparecerán cuando hayan sido publicadas." /> }
          @else if (state === 'normal') {
            <div class="w-full overflow-x-auto overscroll-x-contain"><table class="s9-table w-full min-w-[620px] border-collapse text-left text-[13px]" data-mobile-table-cards=""><thead><tr><th>Área</th><th>Calificación</th><th>Conclusión</th></tr></thead><tbody>
              @for (row of gradesPaginadas; track row.areaId + "/" + (row.competenciaId ?? 0)) { <tr><td data-label="Área">{{ row.areaName }} {{ row.competenciaName ? "· " + row.competenciaName : "" }}</td><td data-label="Calificación"><span class="inline-flex min-h-8 min-w-9 items-center justify-center rounded-lg bg-ui-info-bg font-extrabold text-ui-info-text" [ngClass]="row.grade === 'AD' ? '!bg-ui-success-bg !text-ui-success-text' : row.grade === 'B' ? 'bg-ui-warning-bg text-ui-warning-text' : row.grade === 'C' ? 'bg-ui-error-bg text-ui-error-text' : ''">{{ row.grade }}</span></td><td data-label="Conclusión">{{ row.conclusion || '—' }}</td></tr> }
            </tbody></table></div>
            <ui-paginacion [totalRegistros]="grades.length" [paginaActual]="paginaGrades" [tamanoPagina]="10" etiqueta="calificaciones" ariaLabel="Paginación de notas por área" (cambioPagina)="paginaGrades = $event" />
          }
        </section>
        @if (!hidePayments) {
        <section class="mb-[18px] min-w-0 rounded-2xl border border-ui-divider bg-ui-surface p-5 shadow-[var(--ui-card-shadow)] max-[700px]:rounded-xl max-[700px]:px-[14px] max-[700px]:py-4" aria-labelledby="ui-s9-account-title">
          <div class="s9-card-hd mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-[11px] leading-[1.4] tracking-[.075em] font-bold text-[#0369a1]">ESTADO DE CUENTA · MERCADO PAGO</p>
              <h2 id="ui-s9-account-title" class="tracking-[-.025em]">Pagos del año {{ schoolYear }}</h2>
            </div>
            @if (canExecutePayments && pendingPayments.length > 0) {
              <button
                type="button"
                (click)="advanceAllRequested.emit()"
                data-testid="btn-portal-adelantar-todo"
                class="min-h-10 rounded-xl bg-[#009EE3] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#007eb5] transition cursor-pointer"
              >
                ⚡ Pagar todo por adelantado (S/ {{ pendingTotalAmount | number:'1.2-2' }})
              </button>
            }
          </div>
          @if (state === 'loading') { <ui-list-state state="loading" title="Cargando estado de cuenta" /> }
          @else if (state === 'empty') { <ui-list-state state="empty" title="Sin movimientos registrados" message="No hay pagos que mostrar para este año lectivo." /> }
          @else if (state === 'normal') {
            @if (payments.length > 0) {
              <div class="mb-3 grid grid-cols-2 gap-2.5 rounded-xl border border-ui-divider bg-ui-surface-soft/70 p-3 text-xs">
                <div>
                  <span class="block font-semibold text-ui-muted">Pagado</span>
                  <strong class="text-sm font-extrabold text-emerald-700">S/ {{ paidTotalAmount | number:'1.2-2' }}</strong>
                </div>
                <div class="text-right">
                  <span class="block font-semibold text-ui-muted">Pendiente ({{ pendingPayments.length }})</span>
                  <strong class="text-sm font-extrabold text-amber-700">S/ {{ pendingTotalAmount | number:'1.2-2' }}</strong>
                </div>
              </div>
            }
            <ul class="m-0 list-none p-0 divide-y divide-ui-divider">
              @for (payment of payments; track payment.id) {
                <li class="s9-item-row flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1">
                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <h3 class="tracking-[-.025em]">{{ payment.concept }} · {{ payment.schoolYear }}</h3>
                      <ui-status-badge [label]="payment.status" [tone]="payment.status === 'PAGADO' ? 'success' : payment.status === 'PENDIENTE' || payment.status === 'PAGO PARCIAL' ? 'warning' : payment.status === 'SIN ESTADO' ? 'info' : 'error'" />
                    </div>
                    <p>{{ payment.amountLabel }}: <strong class="text-ui-text">S/ {{ payment.amount | number:'1.2-2' }}</strong> · Vence {{ payment.dueDate | uiDatePe }}</p>
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    @if (canExecutePayments && isPayable(payment)) {
                      <button
                        type="button"
                        (click)="paymentRequested.emit(payment)"
                        class="min-h-9 rounded-xl bg-[#009EE3] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#007eb5] transition cursor-pointer"
                      >
                        💳 Pagar con MP
                      </button>
                    }
                    @if (isReceiptReady(payment)) {
                      <button
                        type="button"
                        (click)="receiptRequested.emit(payment)"
                        class="min-h-9 rounded-xl border border-ui-divider bg-white px-3 py-1.5 text-xs font-semibold text-[#173B67] hover:bg-ui-surface-soft transition cursor-pointer"
                      >
                        📄 Descargar boleta PDF
                      </button>
                    }
                  </div>
                </li>
              } @empty {
                <li class="py-[15px] text-sm text-ui-muted">No se recibieron obligaciones para esta matrícula. El estado de cuenta incluye las asociadas al apoderado responsable económico.</li>
              }
            </ul>
          }
        </section>
        }
      </div>
    </section>
  `,
styleUrls: ['./stage9-shared.css'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortalApoderadoComponent {
  @Input() state: Stage9State = 'empty';
  @Input() errorMessage = 'Intenta cargar la información otra vez.';
  @Input() schoolYear = 2026;
  @Input() children: Stage9StudentOption[] = [];
  @Input() periods: Stage9PeriodOption[] = [];
  @Input() grades: Stage9GradeRow[] = [];
  @Input() payments: Stage9Payment[] = [];
  @Input() selectedStudentId: number | null = null;
  @Input() selectedPeriodId: number | null = null;
  @Input() canExecutePayments = false;
  @Input() hidePayments = false;
  paginaGrades = 1;
  get gradesPaginadas(): Stage9GradeRow[] { return paginarRegistros(this.grades, this.paginaGrades, 10); }
  get pendingPayments(): Stage9Payment[] { return this.payments.filter(p => this.isPayable(p)); }
  get pendingTotalAmount(): number {
    return this.pendingPayments.reduce((sum, p) => sum + Number(p.rawAmount ?? p.amount ?? 0), 0);
  }
  get paidTotalAmount(): number {
    return this.payments
      .filter(p => p.status === 'PAGADO')
      .reduce((sum, p) => sum + Number(p.amount ?? 0), 0);
  }
  isPayable(payment: Stage9Payment): boolean {
    return payment.canPay ?? (payment.status === 'PENDIENTE' || payment.status === 'PAGO PARCIAL' || payment.status === 'VENCIDO');
  }
  isReceiptReady(payment: Stage9Payment): boolean {
    return payment.canDownloadReceipt ?? payment.status === 'PAGADO';
  }
  @Output() readonly childSelected = new EventEmitter<number>();
  @Output() readonly periodSelected = new EventEmitter<number>();
  @Output() readonly reportRequested = new EventEmitter<{ studentId: number; periodId: number }>();
  @Output() readonly paymentRequested = new EventEmitter<Stage9Payment>();
  @Output() readonly advanceAllRequested = new EventEmitter<void>();
  @Output() readonly receiptRequested = new EventEmitter<Stage9Payment>();
  @Output() readonly retry = new EventEmitter<void>();
}
