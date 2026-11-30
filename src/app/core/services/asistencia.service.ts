import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AsistenciaAulaResponseDto,
  ConciliacionAsistenciaResponseDto,
  DiscrepanciaAlertaResponseDto,
  ImportarLoteBiometricoRequestDto,
  ImportacionBiometricaResponseDto,
  JustificarInasistenciaRequestDto,
  RegistrarAsistenciaAulaRequestDto,
  ReporteAsistenciaDiariaResponseDto
} from '../models/asistencia.model';

export interface MatriculaAsistenciaDocenteDto {
  matriculaId: number;
  estudiante: string;
}

export interface AsistenciaDocenteDto {
  id: number;
  matriculaId: number;
  estudiante: string;
  seccionId?: number | null;
  seccion?: string | null;
  fechaSesion: string;
  horaRegistro?: string;
  estado: AsistenciaAulaResponseDto['estado'];
}

export interface SalidaEstudianteDto {
  id: number;
  matriculaId: number;
  estudianteId: number;
  estudianteNombre: string;
  estudianteDni: string;
  seccionLabel: string;
  tipoSalida: 'ANTICIPADA' | 'EXTRACURRICULAR';
  fechaHoraSalida: string;
  motivo: string;
  personaRetiraNombre: string;
  personaRetiraDni?: string | null;
  parentesco?: string | null;
  observacion?: string | null;
  registradoPorUsuarioId?: number | null;
  registradoPorNombre: string;
}

@Injectable({
  providedIn: 'root'
})
export class AsistenciaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/asistencia`;

  obtenerReporteDiario(fecha: string): Observable<ReporteAsistenciaDiariaResponseDto> {
    const params = new HttpParams().set('fecha', fecha);
    return this.http.get<ReporteAsistenciaDiariaResponseDto>(`${this.baseUrl}/aula`, { params });
  }

  obtenerFechasConRegistros(desde: string, hasta: string): Observable<string[]> {
    const params = new HttpParams().set('desde', desde).set('hasta', hasta);
    return this.http.get<string[]>(`${this.baseUrl}/aula/fechas`, { params });
  }

  obtenerMatriculasDocente(): Observable<MatriculaAsistenciaDocenteDto[]> {
    return this.http.get<MatriculaAsistenciaDocenteDto[]>(`${this.baseUrl}/aula/docente/matriculas`);
  }

  obtenerReporteDocente(fecha: string): Observable<AsistenciaDocenteDto[]> {
    const params = new HttpParams().set('fecha', fecha);
    return this.http.get<AsistenciaDocenteDto[]>(`${this.baseUrl}/aula/docente`, { params });
  }

  registrarAsistenciaAula(request: RegistrarAsistenciaAulaRequestDto): Observable<AsistenciaAulaResponseDto> {
    return this.http.post<AsistenciaAulaResponseDto>(`${this.baseUrl}/aula`, request);
  }

  justificarInasistencia(request: JustificarInasistenciaRequestDto, archivo: File): Observable<AsistenciaAulaResponseDto> {
    const form = new FormData();
    form.append('asistenciaId', request.asistenciaId.toString());
    form.append('motivo', request.motivo);
    form.append('archivo', archivo);
    return this.http.post<AsistenciaAulaResponseDto>(`${this.baseUrl}/aula/justificacion`, form);
  }

  obtenerUrlSustentoPrivado(asistenciaId: number): Observable<{ url: string }> {
    return this.http.get<{ url: string }>(`${this.baseUrl}/aula/${asistenciaId}/justificacion/documento`);
  }

  importarLoteBiometrico(request: ImportarLoteBiometricoRequestDto): Observable<ImportacionBiometricaResponseDto> {
    return this.http.post<ImportacionBiometricaResponseDto>(`${this.baseUrl}/biometrico/importar`, request);
  }

  importarArchivoBiometrico(archivo: File): Observable<ImportacionBiometricaResponseDto> {
    const form = new FormData();
    form.append('archivo', archivo);
    return this.http.post<ImportacionBiometricaResponseDto>(`${this.baseUrl}/biometrico/importar-csv`, form);
  }

  obtenerEstadoImportacion(id: string): Observable<ImportacionBiometricaResponseDto> {
    return this.http.get<ImportacionBiometricaResponseDto>(`${this.baseUrl}/biometrico/importaciones/${id}`);
  }

  listarAlertasConciliacion(fecha: string): Observable<DiscrepanciaAlertaResponseDto[]> {
    const params = new HttpParams().set('fecha', fecha);
    return this.http.get<DiscrepanciaAlertaResponseDto[]>(`${this.baseUrl}/conciliacion/alertas`, { params });
  }

  conciliarAsistencia(
    anioId: number,
    fecha: string,
    turnoCerrado: boolean
  ): Observable<ConciliacionAsistenciaResponseDto[]> {
    const params = new HttpParams()
      .set('anioId', anioId.toString())
      .set('fecha', fecha)
      .set('turnoCerrado', turnoCerrado.toString());
    return this.http.post<ConciliacionAsistenciaResponseDto[]>(`${this.baseUrl}/conciliacion`, {}, { params });
  }

  listarSalidas(filtros?: { fecha?: string; tipoSalida?: string; matriculaId?: number }): Observable<SalidaEstudianteDto[]> {
    let params = new HttpParams();
    if (filtros?.fecha) params = params.set('fecha', filtros.fecha);
    if (filtros?.tipoSalida) params = params.set('tipoSalida', filtros.tipoSalida);
    if (filtros?.matriculaId) params = params.set('matriculaId', String(filtros.matriculaId));
    return this.http.get<SalidaEstudianteDto[]>(`${this.baseUrl}/salidas`, { params });
  }

  registrarSalida(payload: {
    matriculaId: number;
    tipoSalida: 'ANTICIPADA' | 'EXTRACURRICULAR';
    motivo: string;
    personaRetiraNombre: string;
    personaRetiraDni?: string;
    parentesco?: string;
    observacion?: string;
  }): Observable<SalidaEstudianteDto> {
    return this.http.post<SalidaEstudianteDto>(`${this.baseUrl}/salidas`, payload);
  }

  descargarPaseSalidaPdf(salidaId: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/salidas/${salidaId}/pase-pdf`, { responseType: 'blob' });
  }
}
