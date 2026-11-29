import { describe, it, expect } from 'vitest';
import {
  compararGradosPorSecuenciaInstitucional,
  compararNivelesInstitucional,
  obtenerLetrasSeccionUnicas
} from './ordenamiento-grados';

describe('ordenamiento-grados', () => {
  it('ordena grados en secuencia ascendente institucional (menor a mayor)', () => {
    const grados = [
      '6° de Primaria',
      '3° de Secundaria',
      'Inicial 5 años',
      '5° de Secundaria',
      '1° de Primaria',
      'Inicial 3 años',
      'Inicial 4 años',
      '5° de Primaria',
      '1° de Secundaria'
    ];

    const ordenados = [...grados].sort(compararGradosPorSecuenciaInstitucional);

    expect(ordenados).toEqual([
      'Inicial 3 años',
      'Inicial 4 años',
      'Inicial 5 años',
      '1° de Primaria',
      '5° de Primaria',
      '6° de Primaria',
      '1° de Secundaria',
      '3° de Secundaria',
      '5° de Secundaria'
    ]);
  });

  it('ordena niveles de Inicial a Secundaria y deduplica letras de sección', () => {
    expect(['Secundaria', 'Inicial', 'Primaria'].sort(compararNivelesInstitucional)).toEqual([
      'Inicial',
      'Primaria',
      'Secundaria'
    ]);
    expect(obtenerLetrasSeccionUnicas([
      { letra: 'C' }, { letra: 'A' }, { letra: 'B' }, { letra: 'A' }, { letra: 'c' }, { letra: '' }
    ])).toEqual(['A', 'B', 'C']);
  });
});
