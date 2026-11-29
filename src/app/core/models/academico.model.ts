export type NivelCodigo = 'INICIAL' | 'PRIMARIA' | 'SECUNDARIA';
export interface DocenteOpcionDto { id: number; username: string; nombreCompleto: string | null; }
export interface AsignacionDocenteResponseDto { id: number; docenteUsuarioId: number; seccionId: number; anioLectivoId: number; nivelId: number; areaCurricularId: number; }
export interface AsignacionDocenteDetalleDto {
  id: number;
  anioLectivoId: number;
  anio: number;
  nivelId: number;
  codigoNivel: string;
  nivelNombre: string;
  gradoId: number;
  numeroGrado: number;
  gradoNombre: string;
  seccionId: number;
  seccionLetra: string;
  aulaCodigo: string | null;
  areaCurricularId: number;
  areaNombre: string;
  docenteUsuarioId: number;
  docenteNombre: string;
}
export interface CompetenciaResponseDto { id: number; areaId: number; numeroOrden: number; nombre: string; descripcion: string; }

export interface AulaResponseDto {
  id: number;
  codigo: string;
  nombre: string;
  ubicacion: string;
  capacidad: number | null;
  activa: boolean | null;
}

export interface NivelResponseDto {
  id: number;
  codigo: NivelCodigo;
  nombre: string;
}

export interface GradoResponseDto {
  id: number;
  nivelId: number;
  numeroGrado: number;
  nombre: string;
}

export interface SeccionResponseDto {
  id: number;
  anioLectivoId: number;
  gradoId: number;
  nivelId: number;
  letra: string;
  cupoMaximo: number;
  vacantesOcupadas: number;
  aulaFisica?: string;
}

export interface PeriodoResponseDto {
  id: number;
  anioLectivoId: number;
  numeroPeriodo: number;
  nombre: string;
  fechaInicio: string;
  fechaFin: string;
  cerrado: boolean;
}

export interface AnioLectivoResponseDto {
  id: number;
  anio: number;
  fechaInicio: string;
  fechaFin: string;
  abierto: boolean;
}
