/** Una biblioteca de tres obras, una de ellas repetida, y un hito: lo que usa el libro de `limpio/`. */
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { Hito } from '#dominio/hipergrafo/hipergrafo.ts';

export function obraDePrueba(id: string, copiaDe: string | null = null): Recurso {
  return {
    id,
    titulo: id,
    autores: ['Alguien'],
    anio: 2024,
    anioOriginal: 2024,
    tipo: 'especificacion',
    carpeta: '07_c_y_cpp_estandares_y_modelo_de_objetos',
    temas: [],
    nivel: 'consulta',
    idioma: 'en',
    url: 'https://example.org',
    archivo: null,
    copiaDe,
    acceso: 'borrador-de-norma',
    licencia: '',
    familiaDeLicencia: '',
    porQueEsencial: '',
    resumen: '',
    prerrequisitos: [],
    relacionados: [],
    hiperaristas: [],
    hitos: [],
    rutas: [],
  };
}

const ALGOL: Hito = {
  id: 'ms-1960-algol',
  anio: 1960,
  aniosDeSusFuentes: { desde: 1960, hasta: 1960 },
  fechas: {},
  titulo: 'ALGOL 60',
  era: 'e',
  arco: 'a',
  carpetas: [],
  recursos: [],
  problemaPrevio: 'p',
  mecanismo: 'm',
  queResolvio: 'q',
  nuevoLimite: 'n',
};

export function bibliotecaDePrueba(): Biblioteca {
  const obras = [obraDePrueba('r-c23'), obraDePrueba('r-cpp23'), obraDePrueba('r-c23-otra', 'r-c23')];
  return {
    modo: 'instantanea',
    recursos: new Map(obras.map((obra) => [obra.id, obra])),
    hipergrafo: { hitos: [ALGOL], aristas: [], hiperaristas: [], rutas: [], carpetas: [] },
  };
}
