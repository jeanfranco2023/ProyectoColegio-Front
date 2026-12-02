import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AsistenciaAulaResponseDto } from '../models/asistencia.model';
import { PeriodoResponseDto } from '../models/academico.model';
export interface HijoPortalDto {
    estudianteId: number;
    matriculaId: number;
    anioLectivoId: number;
    anio: number;
    seccionId: number;
    nombres: string;
    apellidoPaterno: string;
    apellidoMaterno: string;
    numeroDocumento: string;
    nivel: string;
    grado: string;
    seccion: string;
}
export interface CalificacionPortalDto {
    areaId: number;
    areaNombre: string;
    competenciaId: number;
    competenciaNombre: string;
    periodoId: number;
    periodoNombre: string;
    nota: 'AD' | 'A' | 'B' | 'C';
    conclusion: string | null;
}
export interface CalificacionRiesgoTutorDto {
    matriculaId: number;
    periodoId: number;
    nota: 'B' | 'C';
}
export interface HorarioPortalDto {
    diaSemana: number;
    diaNombre: string;
    horaInicio: string;
    horaFin: string;
    esRecreo: boolean;
    cursoNombre: string;
    aulaCodigo: string;
    docenteTitularNombre: string;
    docenteSuplenteNombre?: string | null;
    motivoSuplencia?: string | null;
}
export interface DocentePortalDto {
    asignacionDocenteId: number;
    cursoNombre: string;
    aulaCodigo: string;
    docenteTitularId: number;
    docenteTitularNombre: string;
    docenteTitularCorreo?: string | null;
    docenteSuplenteNombre?: string | null;
    suplenciaTipo?: string | null;
    suplenciaHasta?: string | null;
}
export interface IncidenciaPortalDto {
    id: number;
    tipoIncidencia: string;
    gravedad: string;
    descripcion: string;
    medidasAdoptadas?: string | null;
    estadoCaso: string;
    requiereCitacionFamiliar: boolean;
    fechaOcurrencia: string;
}
@Injectable({ providedIn: 'root' })
export class PortalFamiliarService {
    private readonly http = inject(HttpClient);
    private readonly url = `${environment.apiUrl}/portal-familiar`;
    hijos() { return this.http.get<HijoPortalDto[]>(`${this.url}/hijos`); }
    hijosPropios() { return this.http.get<HijoPortalDto[]>(`${this.url}/hijos-propios`); }
    alumnosSeguimiento() { return this.http.get<HijoPortalDto[]>(`${this.url}/alumnos-seguimiento`); }
    calificacionesRiesgoTutor() { return this.http.get<CalificacionRiesgoTutorDto[]>(`${this.url}/seguimiento/riesgo-calificaciones`); }
    periodos(id: number) { return this.http.get<PeriodoResponseDto[]>(`${this.url}/matriculas/${id}/periodos`); }
    periodosSeguimiento(anioId: number) { return this.http.get<PeriodoResponseDto[]>(`${this.url}/periodos-seguimiento`, { params: { anioId } }); }
    asistencia(id: number) { return this.http.get<AsistenciaAulaResponseDto[]>(`${this.url}/matriculas/${id}/asistencia`); }
    calificaciones(id: number) { return this.http.get<CalificacionPortalDto[]>(`${this.url}/matriculas/${id}/calificaciones`); }
    horarioHijo(matriculaId: number) { return this.http.get<HorarioPortalDto[]>(`${this.url}/hijos/${matriculaId}/horario`); }
    docentesHijo(matriculaId: number) { return this.http.get<DocentePortalDto[]>(`${this.url}/hijos/${matriculaId}/docentes`); }
    incidenciasHijo(matriculaId: number) { return this.http.get<IncidenciaPortalDto[]>(`${this.url}/hijos/${matriculaId}/incidencias`); }
    salidasHijo(matriculaId: number) {
        return this.http.get<import('./asistencia.service').SalidaEstudianteDto[]>(`${this.url}/hijos/${matriculaId}/salidas`);
    }
    descargarHorarioPdf(matriculaId: number) {
        return this.http.get(`${this.url}/hijos/${matriculaId}/horario-pdf`, { responseType: 'blob' });
    }
    enviarResumenSemanal(matriculaId: number, seccion?: string) {
        const query = seccion ? `?seccion=${encodeURIComponent(seccion)}` : '';
        return this.http.post<{ mensaje: string }>(`${this.url}/hijos/${matriculaId}/enviar-resumen-semanal${query}`, {});
    }
}
