/** Un catálogo compacto pequeño, escrito a mano, para los ejemplos del índice y del explorador. */
import type { CatalogoCompacto } from '../catalogo.ts';

/**
 * Seis obras. Posiciones, en orden de lectura:
 *   0  Turing 1936, libro, introductorio, carpeta 01, tema «causal», rutas 1 y 2
 *   1  Lamport 1978, artículo, avanzado, carpetas 01 y 12, tema «concurrencia», ruta 1
 *   2  Herlihy 1991, artículo, avanzado, carpeta 12, temas «concurrencia» y «causal»
 *   3  Ámbito 2020 (edición de 2024), curso, introductorio, carpeta 12, ruta 2
 *   4  Patterns 1994, libro de pago, intermedio, carpeta 16
 *   5  CUDA 2007, manual, de consulta, carpeta 17, ruta 2
 */
export const SEIS_OBRAS: CatalogoCompacto = {
  anios: { desde: 1936, hasta: 2020 },
  opciones: {
    carpeta: [
      { clave: '01', etiqueta: 'Fundamentos' },
      { clave: '12', etiqueta: 'Concurrencia' },
      { clave: '16', etiqueta: 'Patrones' },
      { clave: '17', etiqueta: 'GPU' },
    ],
    tipo: [
      { clave: 'libro', etiqueta: 'Libro' },
      { clave: 'articulo', etiqueta: 'Artículo' },
      { clave: 'especificacion', etiqueta: 'Norma o manual' },
      { clave: 'curso', etiqueta: 'Curso o guía' },
    ],
    nivel: [
      { clave: 'introductorio', etiqueta: 'Introductorio' },
      { clave: 'intermedio', etiqueta: 'Intermedio' },
      { clave: 'avanzado', etiqueta: 'Avanzado' },
      { clave: 'consulta', etiqueta: 'De consulta' },
    ],
    acceso: [
      { clave: 'obra-abierta', etiqueta: 'Obra abierta' },
      { clave: 'referencia-comercial', etiqueta: 'Referencia comercial' },
    ],
    licencia: [
      { clave: 'mit', etiqueta: 'MIT' },
      { clave: 'derechos-reservados', etiqueta: 'Con derechos reservados' },
    ],
    tema: [
      { clave: 'causal', etiqueta: 'Columna causal' },
      { clave: 'concurrencia', etiqueta: 'Concurrencia' },
    ],
    ruta: [
      { clave: '1', etiqueta: 'Ascendente' },
      { clave: '2', etiqueta: 'Descendente' },
    ],
    capitulo: [
      { clave: 'que-es-calcular', etiqueta: '¿Qué puede calcular una máquina?' },
      { clave: 'ocurre-antes', etiqueta: '¿Quién llegó antes?' },
    ],
  },
  miembros: {
    carpeta: [[0, 1], [1, 2, 3], [4], [5]],
    tipo: [[0, 4], [1, 2], [5], [3]],
    nivel: [[0, 3], [4], [1, 2], [5]],
    acceso: [[0, 1, 2, 3, 5], [4]],
    licencia: [[0, 1, 2, 3, 5], [4]],
    tema: [
      [0, 2],
      [1, 2],
    ],
    ruta: [
      [1, 0],
      [5, 3, 0],
    ],
    capitulo: [
      [0, 4],
      [1, 2, 3],
    ],
  },
  obras: {
    ids: ['turing-1936', 'lamport-1978', 'herlihy-1991', 'ambito-2020', 'gof-1994', 'cuda-2007'],
    carpetas: [0, 0, 1, 1, 2, 3],
    titulos: [
      'On Computable Numbers',
      'Time, Clocks, and the Ordering of Events',
      'Wait-Free Synchronization',
      'Ámbito y vida útil',
      'Design Patterns',
      'CUDA C++ Programming Guide',
    ],
    autores: [
      ['Alan M. Turing'],
      ['Leslie Lamport'],
      ['Maurice Herlihy'],
      ['Edward Tomasz Napierała'],
      ['Erich Gamma', 'Richard Helm', 'Ralph Johnson', 'John Vlissides'],
      ['NVIDIA'],
    ],
    anios: [1936, 1978, 1991, 2024, 1994, 2007],
    aniosOriginales: [1936, 1978, 1991, 2020, 1994, 2007],
  },
};
