import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface JustificacionApoderadoDto {
  id: number;
  matriculaId: number;
  fechaInasistencia: string;
  motivo: string;
  detalle?: string | null;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
  respuestaRevision?: string | null;
  creadoEn: string;
  estudianteNombre?: string;
  seccionLabel?: string;
}

export interface CitaEntrevistaDto {
  id: number;
  matriculaId: number;
  destinatarioRol: string;
  docenteUsuarioId?: number | null;
  fechaPropuesta: string;
  motivo: string;
  estado: 'SOLICITADA' | 'CONFIRMADA' | 'ATENDIDA' | 'CANCELADA';
  acuerdosActa?: string | null;
  estudianteNombre?: string;
}

export interface FichaSaludDto {
  estudianteId: number;
  grupoSanguineo?: string | null;
  alergias?: string | null;
  medicamentos?: string | null;
  seguroMedico?: string | null;
  contactoEmergenciaNombre?: string | null;
  contactoEmergenciaTelefono?: string | null;
  observaciones?: string | null;
}

export interface EventoCalendarioDto {
  id: number;
  anioLectivoId?: number | null;
  titulo: string;
  tipoEvento: string;
  fechaInicio: string;
  fechaFin?: string | null;
  descripcion?: string | null;
}

export interface ParametroInstitucionalDto {
  clave: string;
  valor: string;
  descripcion?: string | null;
}

export interface CumplimientoNotasDto {
  asignacionDocenteId: number;
  anioLectivoId: number;
  docenteId: number;
  docenteNombre: string;
  cursoNombre: string;
  seccionLabel: string;
  totalCalificaciones: number;
}

export interface AutorizadoRecojoDto {
  matriculaId: number;
  estudianteId: number;
  nombreCompleto: string;
  dni: string;
  parentesco: string;
  tipoAutorizado: 'APODERADO' | 'SUPLENTE';
  permiteRecojo: boolean;
}

@Injectable({ providedIn: 'root' })
export class GestionEscolarService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/gestion-escolar`;

  listarJustificaciones(matriculaId?: number, estado?: string): Observable<JustificacionApoderadoDto[]> {
    let params = new HttpParams();
    if (matriculaId) params = params.set('matriculaId', String(matriculaId));
    if (estado) params = params.set('estado', estado);
    return this.http.get<JustificacionApoderadoDto[]>(`${this.baseUrl}/justificaciones`, { params });
  }

  crearJustificacion(payload: {
    matriculaId: number;
    fechaInasistencia: string;
    motivo: string;
    detalle?: string;
  }): Observable<JustificacionApoderadoDto> {
    return this.http.post<JustificacionApoderadoDto>(`${this.baseUrl}/justificaciones`, payload);
  }

  resolverJustificacion(id: number, estado: 'APROBADA' | 'RECHAZADA', respuesta?: string): Observable<JustificacionApoderadoDto> {
    return this.http.patch<JustificacionApoderadoDto>(`${this.baseUrl}/justificaciones/${id}/resolver`, { estado, respuesta });
  }

  listarCitas(matriculaId?: number): Observable<CitaEntrevistaDto[]> {
    const params = matriculaId ? new HttpParams().set('matriculaId', String(matriculaId)) : undefined;
    return this.http.get<CitaEntrevistaDto[]>(`${this.baseUrl}/citas`, { params });
  }

  crearCita(payload: {
    matriculaId: number;
    destinatarioRol: string;
    fechaPropuesta: string;
    motivo: string;
  }): Observable<CitaEntrevistaDto> {
    return this.http.post<CitaEntrevistaDto>(`${this.baseUrl}/citas`, payload);
  }

  actualizarActaCita(id: number, estado: string, acuerdosActa?: string): Observable<CitaEntrevistaDto> {
    return this.http.patch<CitaEntrevistaDto>(`${this.baseUrl}/citas/${id}/acta`, { estado, acuerdosActa });
  }

  obtenerFichaSalud(estudianteId: number): Observable<FichaSaludDto> {
    return this.http.get<FichaSaludDto>(`${this.baseUrl}/salud/${estudianteId}`);
  }

  guardarFichaSalud(estudianteId: number, payload: Partial<FichaSaludDto>): Observable<FichaSaludDto> {
    return this.http.put<FichaSaludDto>(`${this.baseUrl}/salud/${estudianteId}`, payload);
  }

  listarCalendario(anioLectivoId?: number): Observable<EventoCalendarioDto[]> {
    const params = anioLectivoId ? new HttpParams().set('anioLectivoId', String(anioLectivoId)) : undefined;
    return this.http.get<EventoCalendarioDto[]>(`${this.baseUrl}/calendario`, { params });
  }

  crearEventoCalendario(payload: {
    anioLectivoId?: number;
    titulo: string;
    tipoEvento: string;
    fechaInicio: string;
    fechaFin?: string;
    descripcion?: string;
  }): Observable<EventoCalendarioDto> {
    return this.http.post<EventoCalendarioDto>(`${this.baseUrl}/calendario`, payload);
  }

  eliminarEventoCalendario(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/calendario/${id}`);
  }

  listarParametros(): Observable<ParametroInstitucionalDto[]> {
    return this.http.get<ParametroInstitucionalDto[]>(`${this.baseUrl}/parametros`);
  }

  actualizarParametros(valores: Record<string, string>): Observable<ParametroInstitucionalDto[]> {
    return this.http.put<ParametroInstitucionalDto[]>(`${this.baseUrl}/parametros`, valores);
  }

  listarCumplimientoNotas(anioLectivoId?: number): Observable<CumplimientoNotasDto[]> {
    const params = anioLectivoId ? new HttpParams().set('anioLectivoId', String(anioLectivoId)) : undefined;
    return this.http.get<CumplimientoNotasDto[]>(`${this.baseUrl}/cumplimiento-notas`, { params });
  }

  listarAutorizadosRecojo(matriculaId: number): Observable<AutorizadoRecojoDto[]> {
    return this.http.get<AutorizadoRecojoDto[]>(`${environment.apiUrl}/asistencia/salidas/autorizados/${matriculaId}`);
  }

  descargarConstanciaTipo(matriculaId: number, tipo: 'ESTUDIOS' | 'VACANTE' | 'NO_ADEUDO'): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/matriculas/${matriculaId}/constancia-tipo`, {
      params: { tipo },
      responseType: 'blob'
    });
  }
}
