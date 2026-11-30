import { RolNombre } from '../models/auth.model';

/** Fuente única de permisos para las rutas y el menú del área autenticada. */
export const ADMIN_ROUTE_ACCESS = {
  dashboard: ['DIRECCION', 'SECRETARIA', 'ADMINISTRADOR', 'DOCENTE', 'AUXILIAR', 'TUTOR', 'APODERADO'],
  matriculas: ['DIRECCION', 'SECRETARIA', 'ADMINISTRADOR'],
  'solicitudes-matricula': ['DIRECCION', 'SECRETARIA', 'ADMINISTRADOR'],
  academico: ['DIRECCION', 'ADMINISTRADOR'],
  horarios: ['DIRECCION', 'SECRETARIA', 'DOCENTE', 'ADMINISTRADOR'],
  refuerzos: ['DIRECCION', 'DOCENTE', 'ADMINISTRADOR'],
  calificaciones: ['DIRECCION', 'DOCENTE', 'ADMINISTRADOR'],
  asistencia: ['DIRECCION', 'SECRETARIA', 'AUXILIAR', 'TUTOR', 'ADMINISTRADOR'],
  convivencia: ['DIRECCION', 'SECRETARIA', 'AUXILIAR', 'TUTOR', 'DOCENTE', 'ADMINISTRADOR'],
  tutoria: ['TUTOR', 'ADMINISTRADOR'],
  tesoreria: ['DIRECCION', 'SECRETARIA', 'APODERADO', 'AUXILIAR', 'ADMINISTRADOR'],
  comunicados: ['DIRECCION', 'SECRETARIA', 'APODERADO', 'DOCENTE', 'ADMINISTRADOR'],
  usuarios: ['DIRECCION', 'SECRETARIA', 'ADMINISTRADOR'],
  auditoria: ['ADMINISTRADOR'],
  'solicitudes-cambio': ['DIRECCION', 'ADMINISTRADOR'],
  'portal-apoderado': ['APODERADO', 'ADMINISTRADOR'],
  'portal-horario': ['APODERADO', 'ADMINISTRADOR'],
  'portal-asistencia': ['APODERADO', 'ADMINISTRADOR'],
  'portal-incidencias': ['APODERADO', 'ADMINISTRADOR'],
  'portal-tramites': ['APODERADO', 'ADMINISTRADOR'],
  'portal-calendario': ['APODERADO', 'ADMINISTRADOR'],
  'portal-salud-constancias': ['APODERADO', 'ADMINISTRADOR'],
  suplencias: ['APODERADO', 'ADMINISTRADOR'],
  'aprobacion-suplencias': ['DIRECCION', 'ADMINISTRADOR'],
  perfil: []
} as const satisfies Record<string, readonly RolNombre[]>;
