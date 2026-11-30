import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ConceptoCobroResponseDto,
  CrearObligacionMatriculaRequestDto,
  GenerarObligacionesAnualesRequestDto,
  GenerarObligacionesMasivasRequestDto,
  GenerarObligacionesMasivasResponseDto,
  CrearPreferenciaAdelantoMercadoPagoDto,
  CrearPreferenciaMercadoPagoDto,
  ObligacionResponseDto,
  PreferenciaMercadoPagoResponseDto,
  RegistrarPagoCajaRequestDto,
  TransaccionResponseDto
} from '../models/tesoreria.model';

@Injectable({
  providedIn: 'root'
})
export class TesoreriaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tesoreria`;

  conceptosExtraordinarios() {
    return this.http.get<ConceptoCobroResponseDto[]>(this.baseUrl + '/extraordinarios/conceptos');
  }

  guardarConceptoExtraordinario(id: number | null, concepto: import('../models/tesoreria.model').ConceptoExtraordinario) {
    const url = this.baseUrl + '/extraordinarios/conceptos';
    return id === null
      ? this.http.post<ConceptoCobroResponseDto>(url, concepto)
      : this.http.put<ConceptoCobroResponseDto>(url + '/' + id, concepto);
  }

  configurarPension(diaVencimiento: number) {
    return this.http.put<ConceptoCobroResponseDto>(this.baseUrl + '/pensiones/configuracion', { diaVencimiento });
  }

  matriculasParaCobro() {
    return this.http.get<import('../models/tesoreria.model').MatriculaParaCobro[]>(this.baseUrl + '/extraordinarios/matriculas');
  }

  generarExtraordinarios(conceptoId: number, matriculaIds: number[], vencimiento: string) {
    return this.http.post<ObligacionResponseDto[]>(this.baseUrl + '/extraordinarios/obligaciones',
      { conceptoId, matriculaIds, vencimiento });
  }

  listarExtraordinarios(matriculaId?: number | null) {
    if (matriculaId != null && matriculaId > 0) {
      return this.http.get<ObligacionResponseDto[]>(this.baseUrl + '/extraordinarios/obligaciones', { params: { matriculaId } });
    }
    return this.http.get<ObligacionResponseDto[]>(this.baseUrl + '/extraordinarios/obligaciones');
  }

  descargarConstancia(id: number) {
    return this.http.get(this.baseUrl + '/extraordinarios/obligaciones/' + id + '/constancia', { responseType: 'blob' });
  }

  listarConceptos(): Observable<ConceptoCobroResponseDto[]> {
    return this.http.get<ConceptoCobroResponseDto[]>(`${this.baseUrl}/conceptos`);
  }

  generarCronograma(payload: GenerarObligacionesAnualesRequestDto): Observable<ObligacionResponseDto[]> {
    return this.http.post<ObligacionResponseDto[]>(`${this.baseUrl}/obligaciones`, payload);
  }

  generarObligacionMatricula(payload: CrearObligacionMatriculaRequestDto): Observable<ObligacionResponseDto> {
    return this.http.post<ObligacionResponseDto>(`${this.baseUrl}/obligaciones/matricula`, payload);
  }

  generarObligacionesMasivas(payload: GenerarObligacionesMasivasRequestDto): Observable<GenerarObligacionesMasivasResponseDto> {
    return this.http.post<GenerarObligacionesMasivasResponseDto>(`${this.baseUrl}/obligaciones/masivo`, payload);
  }

  listarObligaciones(matriculaId?: number | null): Observable<ObligacionResponseDto[]> {
    if (matriculaId != null && matriculaId > 0) {
      const params = new HttpParams().set('matriculaId', matriculaId.toString());
      return this.http.get<ObligacionResponseDto[]>(`${this.baseUrl}/obligaciones`, { params });
    }
    return this.http.get<ObligacionResponseDto[]>(`${this.baseUrl}/obligaciones`);
  }

  listarObligacionesVista(filtros: {
    q?: string;
    anioLectivoId?: number | null;
    nivelId?: number | null;
    gradoId?: number | null;
    seccionId?: number | null;
    estado?: string;
    matriculaId?: number | null;
    page?: number;
    size?: number;
  }): Observable<{
    items: ObligacionResponseDto[];
    totalRegistros: number;
    page: number;
    size: number;
    totalPaginas: number;
    totalPagado: number;
    saldoPendiente: number;
    cuotasDisponibles: number;
  }> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 10));
    if (filtros.q?.trim()) params = params.set('q', filtros.q.trim());
    if (filtros.anioLectivoId != null && filtros.anioLectivoId > 0) {
      params = params.set('anioLectivoId', String(filtros.anioLectivoId));
    }
    if (filtros.nivelId != null && filtros.nivelId > 0) {
      params = params.set('nivelId', String(filtros.nivelId));
    }
    if (filtros.gradoId != null && filtros.gradoId > 0) {
      params = params.set('gradoId', String(filtros.gradoId));
    }
    if (filtros.seccionId != null && filtros.seccionId > 0) {
      params = params.set('seccionId', String(filtros.seccionId));
    }
    if (filtros.estado && filtros.estado !== 'TODOS') {
      params = params.set('estado', filtros.estado);
    }
    if (filtros.matriculaId != null && filtros.matriculaId > 0) {
      params = params.set('matriculaId', String(filtros.matriculaId));
    }
    return this.http.get<{
      items: ObligacionResponseDto[];
      totalRegistros: number;
      page: number;
      size: number;
      totalPaginas: number;
      totalPagado: number;
      saldoPendiente: number;
      cuotasDisponibles: number;
    }>(`${this.baseUrl}/obligaciones/vista`, { params });
  }

  listarMisObligaciones(): Observable<ObligacionResponseDto[]> {
    return this.http.get<ObligacionResponseDto[]>(`${this.baseUrl}/mis-obligaciones`);
  }

  registrarPagoCaja(payload: RegistrarPagoCajaRequestDto): Observable<TransaccionResponseDto> {
    return this.http.post<TransaccionResponseDto>(`${this.baseUrl}/pagos/caja`, payload);
  }

  crearPreferenciaMercadoPago(payload: CrearPreferenciaMercadoPagoDto): Observable<PreferenciaMercadoPagoResponseDto> {
    return this.http.post<PreferenciaMercadoPagoResponseDto>(
      `${this.baseUrl}/pagos/mercadopago/preferencia`,
      payload
    );
  }

  confirmarPago(id: number): Observable<TransaccionResponseDto | null> {
    return this.http.post<TransaccionResponseDto | null>(`${this.baseUrl}/obligaciones/${id}/confirmar-pago`, {});
  }

  simularPagoMercadoPago(
    id: number,
    metodoPago: import('../../shared/ui/simulador-checkout.component').MetodoPagoOnline,
    referenciaOperacion?: string
  ): Observable<TransaccionResponseDto> {
    return this.http.post<TransaccionResponseDto>(
      `${this.baseUrl}/obligaciones/${id}/simular-pago`,
      { metodoPago, referenciaOperacion: referenciaOperacion ?? null }
    );
  }

  crearPreferenciaAdelantoMercadoPago(
    payload: CrearPreferenciaAdelantoMercadoPagoDto
  ): Observable<PreferenciaMercadoPagoResponseDto> {
    return this.http.post<PreferenciaMercadoPagoResponseDto>(
      `${this.baseUrl}/pagos/mercadopago/preferencia-adelanto`,
      payload
    );
  }

  confirmarPagoAdelanto(obligacionPagoIds: number[]): Observable<TransaccionResponseDto[]> {
    return this.http.post<TransaccionResponseDto[]>(
      `${this.baseUrl}/obligaciones/adelanto/confirmar-pago`,
      { obligacionPagoIds }
    );
  }

  simularPagoAdelantoMercadoPago(
    obligacionPagoIds: number[],
    metodoPago: import('../../shared/ui/simulador-checkout.component').MetodoPagoOnline,
    referenciaOperacion?: string
  ): Observable<TransaccionResponseDto[]> {
    return this.http.post<TransaccionResponseDto[]>(
      `${this.baseUrl}/obligaciones/adelanto/simular-pago`,
      { obligacionPagoIds, metodoPago, referenciaOperacion: referenciaOperacion ?? null }
    );
  }

  obtenerArqueoDiario(fecha?: string): Observable<{
    fecha: string;
    totalGeneral: number;
    totalOperaciones: number;
    porMetodo: Array<{ metodoPago: string; cantidad: number; total: number }>;
  }> {
    const params = fecha ? new HttpParams().set('fecha', fecha) : undefined;
    return this.http.get<{
      fecha: string;
      totalGeneral: number;
      totalOperaciones: number;
      porMetodo: Array<{ metodoPago: string; cantidad: number; total: number }>;
    }>(`${this.baseUrl}/arqueo-diario`, { params });
  }
}
