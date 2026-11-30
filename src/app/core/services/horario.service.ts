import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
export interface HorarioDto {
    id: number;
    anioLectivoId: number;
    gradoId: number;
    areaCurricularId: number;
    diaSemana: number;
    bloqueHorarioId: number;
    activo: boolean;
}
export interface BloqueHorarioDto {
    id: number;
    numeroBloque: number;
    horaInicio: string;
    horaFin: string;
    esRecreo: boolean;
}
export interface MallaHorariaDto {
    horarios: HorarioDto[];
}
export interface HorarioSeccionDto {
    id: number;
    anioLectivoId: number;
    seccionId: number;
    docenteUsuarioId: number;
    asignacionDocenteId: number;
    diaSemana: number;
    bloqueHorarioId: number;
    activo: boolean;
}
export interface MallaHorariaSeccionDto {
    horarios: HorarioSeccionDto[];
}
export interface AsignacionHorarioOpcionDto {
    asignacionId: number;
    anioLectivoId: number;
    anio: number;
    seccionId: number;
    nivelId: number;
    gradoId: number;
    nivel: string;
    grado: string;
    letra: string;
    areaId: number;
    areaNombre: string;
    docenteUsuarioId: number;
    docenteNombre: string;
    aulaCodigo: string;
}
export type DiaHorario = 'LUNES' | 'MARTES' | 'MIERCOLES' | 'JUEVES' | 'VIERNES';
export interface SuplenciaDocenteDto {
    id: number;
    asignacionDocenteId: number;
    anioLectivoId: number;
    seccionId: number;
    seccionLabel: string;
    cursoNombre: string;
    docenteTitularId: number;
    docenteTitularNombre: string;
    docenteSuplenteId: number;
    docenteSuplenteNombre: string;
    tipoJustificacion: string;
    motivo: string;
    fechaInicio: string;
    fechaFin: string;
    estado: 'ACTIVA' | 'PROGRAMADA' | 'FINALIZADA' | 'CANCELADA';
    documentoReferencia?: string | null;
    observacion?: string | null;
    creadoEn: string;
}
@Injectable({ providedIn: 'root' })
export class HorarioService {
    private readonly http = inject(HttpClient);
    private readonly url = `${environment.apiUrl}/horarios`;
    obtenerPorGrado(id: number, anioId: number) { return this.http.get<HorarioDto[]>(`${this.url}/grado/${id}`, { params: { anioId } }); }
    bloques() { return this.http.get<BloqueHorarioDto[]>(`${environment.apiUrl}/curriculo/bloques`); }
    catalogo() { return this.http.get<AsignacionHorarioOpcionDto[]>(`${this.url}/catalogo`); }
    horariosPorSeccion(seccionId: number, anioId: number) {
        return this.http.get<MallaHorariaSeccionDto>(`${this.url}/seccion/${seccionId}`, { params: { anioId } });
    }
    programarAsignacion(payload: { asignacionDocenteId: number; diaSemana: DiaHorario; bloqueHorarioId: number }) {
        return this.http.post<HorarioSeccionDto>(this.url, payload);
    }
    retirarAsignacion(id: number) { return this.http.delete<HorarioSeccionDto>(`${this.url}/${id}`); }
    programar(payload: {
        anioLectivoId: number;
        gradoId: number;
        areaCurricularId: number;
        diaSemana: DiaHorario;
        bloqueHorarioId: number;
    }) { return this.http.post<HorarioDto>(`${this.url}/grado`, payload); }
    actualizar(id: number, payload: { anioLectivoId: number; gradoId: number; areaCurricularId: number; diaSemana: DiaHorario; bloqueHorarioId: number }) {
        return this.http.put<HorarioDto>(`${this.url}/grado/${id}`, payload);
    }
    retirar(id: number) { return this.http.delete<HorarioDto>(`${this.url}/grado/${id}`); }
    listarSuplenciasDocentes(estado?: string) {
        return this.http.get<SuplenciaDocenteDto[]>(`${environment.apiUrl}/suplencias-docentes`, {
            params: estado ? { estado } : {}
        });
    }
    registrarSuplenciaDocente(payload: {
        asignacionDocenteId: number;
        docenteSuplenteId: number;
        tipoJustificacion: string;
        motivo: string;
        fechaInicio: string;
        fechaFin: string;
        documentoReferencia?: string;
        observacion?: string;
    }) {
        return this.http.post<SuplenciaDocenteDto>(`${environment.apiUrl}/suplencias-docentes`, payload);
    }
    cambiarEstadoSuplenciaDocente(id: number, estado: 'FINALIZADA' | 'CANCELADA' | 'ACTIVA') {
        return this.http.patch<SuplenciaDocenteDto>(`${environment.apiUrl}/suplencias-docentes/${id}/estado`, { estado });
    }
}
