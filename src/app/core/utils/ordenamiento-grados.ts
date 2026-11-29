/**
 * Utilidades para ordenamiento ascendente de niveles, grados y secciones escolares.
 *
 * Secuencia institucional ascendente:
 * 1. Inicial: 3 años, 4 años, 5 años.
 * 2. Primaria: 1°, 2°, 3°, 4°, 5°, 6°.
 * 3. Secundaria: 1°, 2°, 3°, 4°, 5°.
 */

export function obtenerPesoGradoNombre(nombre: string): number {
  const norm = (nombre || '').toLowerCase().trim();

  // Nivel Inicial: 3 años, 4 años, 5 años
  if (norm.includes('inicial') || norm.includes('año') || norm.includes('ano')) {
    if (norm.includes('3')) return 10;
    if (norm.includes('4')) return 20;
    if (norm.includes('5')) return 30;
    return 35;
  }

  // Nivel Primaria: 1° a 6°
  if (norm.includes('primaria')) {
    if (norm.includes('1')) return 110;
    if (norm.includes('2')) return 120;
    if (norm.includes('3')) return 130;
    if (norm.includes('4')) return 140;
    if (norm.includes('5')) return 150;
    if (norm.includes('6')) return 160;
    return 170;
  }

  // Nivel Secundaria: 1° a 5°
  if (norm.includes('secundaria')) {
    if (norm.includes('1')) return 210;
    if (norm.includes('2')) return 220;
    if (norm.includes('3')) return 230;
    if (norm.includes('4')) return 240;
    if (norm.includes('5')) return 250;
    return 260;
  }

  return 999;
}

export function compararGradosPorSecuenciaInstitucional(nombreA: string, nombreB: string): number {
  const pesoA = obtenerPesoGradoNombre(nombreA);
  const pesoB = obtenerPesoGradoNombre(nombreB);
  if (pesoA !== pesoB) return pesoA - pesoB;
  return (nombreA || '').localeCompare(nombreB || '', 'es');
}

export function obtenerPesoNivelNombre(nombre: string): number {
  const norm = (nombre || '').toUpperCase().trim();
  if (norm.includes('INICIAL')) return 1;
  if (norm.includes('PRIMARIA')) return 2;
  if (norm.includes('SECUNDARIA')) return 3;
  return 99;
}

export function compararNivelesInstitucional(nombreA: string, nombreB: string): number {
  const pesoA = obtenerPesoNivelNombre(nombreA);
  const pesoB = obtenerPesoNivelNombre(nombreB);
  if (pesoA !== pesoB) return pesoA - pesoB;
  return (nombreA || '').localeCompare(nombreB || '', 'es');
}

export function obtenerLetrasSeccionUnicas(
  secciones: ReadonlyArray<{ letra?: string | null }>
): string[] {
  const letras = new Set<string>();
  for (const s of secciones) {
    const l = (s.letra ?? '').trim().toUpperCase();
    if (l) letras.add(l);
  }
  return Array.from(letras).sort((a, b) => a.localeCompare(b, 'es'));
}
