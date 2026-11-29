import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, Subject } from 'rxjs';
import { afterEach, expect, it } from 'vitest';
import { FilaCalificacionResponseDto } from '../../core/models/evaluacion.model';
import { AcademicoService } from '../../core/services/academico.service';
import { EvaluacionService } from '../../core/services/evaluacion.service';
import { HorarioService } from '../../core/services/horario.service';
import { AuthStore } from '../../core/state/auth.store';
import { CalificacionesComponent } from './calificaciones.component';

afterEach(() => TestBed.resetTestingModule());

it('abre la asignación enlazada, muestra sus 30 alumnos y descarta respuestas de la sección anterior', () => {
  const asignaciones = [53, 54, 55].map(seccionId => ({
    id: seccionId, docenteUsuarioId: 9, seccionId, anioLectivoId: 1, nivelId: 3, areaCurricularId: 23
  }));
  const matrices = new Map(asignaciones.map(({ id }) => [id, new Subject<FilaCalificacionResponseDto[]>()]));
  TestBed.configureTestingModule({providers: [
    {provide: ActivatedRoute, useValue: {snapshot: {queryParamMap: convertToParamMap({asignacion: '54'})}}},
    {provide: AcademicoService, useValue: {
      listarAsignaciones: () => of(asignaciones),
      listarAreas: () => of([{id: 23, nombre: 'Matemática'}]),
      listarCompetencias: () => of([{id: 1}]),
      listarPeriodos: () => of([{id: 1}])
    }},
    {provide: EvaluacionService, useValue: {
      listarMatriz: (id: number) => matrices.get(id)!,
      listarCalificaciones: () => of([])
    }},
    {provide: HorarioService, useValue: {catalogo: () => of([])}},
    {provide: AuthStore, useValue: {hasRole: (rol: string) => rol === 'DOCENTE'}}
  ]});

  const componente = TestBed.runInInjectionContext(() => new CalificacionesComponent());
  componente.ngOnInit();
  expect(componente.asignacionId).toBe(54);

  const completarMatriz = (seccion: number) => {
    const matriz = matrices.get(seccion)!;
    matriz.next(Array.from({length: 30}, (_, i) => ({
      matriculaId: seccion * 100 + i,
      nombreEstudiante: `Alumno ${i + 1} de la sección ${seccion}`,
      competenciaId: 1,
      calificacionCualitativa: null,
      conclusionDescriptiva: null,
      requiereRefuerzo: false
    })));
    matriz.complete();
  };

  componente.asignacionId = 55;
  componente.cambiarAsignacion();
  completarMatriz(55);
  completarMatriz(54);
  expect(componente.alumnos()).toHaveLength(30);
  expect(componente.alumnos().every(alumno => Math.floor(alumno.matriculaId / 100) === 55)).toBe(true);
});

it('separa y filtra en cascada los selectores Año, Periodo, Nivel, Grado, Sección, Curso y Competencia', () => {
  const detalle = [
    {
      id: 101, anioLectivoId: 1, anio: 2026, nivelId: 2, codigoNivel: 'PRIMARIA', nivelNombre: 'Primaria',
      gradoId: 4, numeroGrado: 4, gradoNombre: '4° Primaria', seccionId: 11, seccionLetra: 'A',
      aulaCodigo: 'P-401', areaCurricularId: 20, areaNombre: 'Matemática', docenteUsuarioId: 9, docenteNombre: 'Docente Demo'
    },
    {
      id: 102, anioLectivoId: 1, anio: 2026, nivelId: 2, codigoNivel: 'PRIMARIA', nivelNombre: 'Primaria',
      gradoId: 5, numeroGrado: 5, gradoNombre: '5° Primaria', seccionId: 12, seccionLetra: 'B',
      aulaCodigo: 'P-502', areaCurricularId: 21, areaNombre: 'Comunicación', docenteUsuarioId: 9, docenteNombre: 'Docente Demo'
    },
    {
      id: 201, anioLectivoId: 2, anio: 2027, nivelId: 3, codigoNivel: 'SECUNDARIA', nivelNombre: 'Secundaria',
      gradoId: 7, numeroGrado: 1, gradoNombre: '1° Secundaria', seccionId: 21, seccionLetra: 'A',
      aulaCodigo: 'S-101', areaCurricularId: 30, areaNombre: 'Ciencia y Tecnología', docenteUsuarioId: 9, docenteNombre: 'Docente Demo'
    }
  ];

  TestBed.configureTestingModule({
    providers: [
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } },
      {
        provide: AcademicoService,
        useValue: {
          listarAsignacionesDetalle: () => of(detalle),
          listarAreas: () => of([{ id: 20, nombre: 'Matemática' }, { id: 21, nombre: 'Comunicación' }, { id: 30, nombre: 'Ciencia y Tecnología' }]),
          listarCompetencias: (areaId: number) => of([{ id: areaId * 10, areaId, numeroOrden: 1, nombre: `Comp ${areaId}`, descripcion: '' }]),
          listarPeriodos: (anioId: number) => of([{ id: anioId * 100, anioLectivoId: anioId, numeroPeriodo: 1, nombre: `I Bimestre ${anioId === 1 ? '2026' : '2027'}`, fechaInicio: '2026-03-01', fechaFin: '2026-05-15', cerrado: false }])
        }
      },
      {
        provide: EvaluacionService,
        useValue: {
          listarMatriz: () => of([])
        }
      },
      { provide: HorarioService, useValue: { catalogo: () => of([]) } },
      { provide: AuthStore, useValue: { hasRole: (rol: string) => rol === 'DOCENTE' } }
    ]
  });

  const componente = TestBed.runInInjectionContext(() => new CalificacionesComponent());
  componente.ngOnInit();

  expect(componente.anioFiltroId()).toBe(1);
  expect(componente.nivelFiltroId()).toBe(2);
  expect(componente.gradoFiltroId()).toBe(4);
  expect(componente.seccionFiltroId()).toBe(11);
  expect(componente.cursoFiltroId()).toBe(20);
  expect(componente.asignacionId).toBe(101);
  expect(componente.aniosDisponibles().map(a => a.label)).toEqual(['2027', '2026']);
  expect(componente.gradosDisponibles().map(g => g.id)).toEqual([4, 5]);
  expect(componente.seccionesDisponibles().map(s => s.id)).toEqual([11]);
  expect(componente.cursosDisponibles().map(c => c.areaId)).toEqual([20]);

  componente.seleccionarGrado(5);
  expect(componente.gradoFiltroId()).toBe(5);
  expect(componente.seccionesDisponibles().map(s => s.id)).toEqual([12]);
  expect(componente.cursoFiltroId()).toBe(21);
  expect(componente.asignacionId).toBe(102);
  expect(componente.competenciaId).toBe(210);

  componente.seleccionarAnio(2);
  expect(componente.anioFiltroId()).toBe(2);
  expect(componente.nivelFiltroId()).toBe(3);
  expect(componente.gradoFiltroId()).toBe(7);
  expect(componente.seccionFiltroId()).toBe(21);
  expect(componente.cursoFiltroId()).toBe(30);
  expect(componente.asignacionId).toBe(201);
  expect(componente.periodoId).toBe(200);
  expect(componente.competenciaId).toBe(300);
});
