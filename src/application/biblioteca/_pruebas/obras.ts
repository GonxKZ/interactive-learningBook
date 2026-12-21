/** Obras y catálogos de prueba, con todos sus campos: lo que no se indica toma un valor neutro. */
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { IdCarpeta } from '#dominio/compartido/identificadores.ts';
import type { Carpeta, Hiperarista, Hipergrafo, Ruta } from '#dominio/hipergrafo/hipergrafo.ts';

export function obra(datos: Partial<Recurso> & Pick<Recurso, 'id'>): Recurso {
  return {
    titulo: `Título de ${datos.id}`,
    autores: ['Ada Lovelace'],
    anio: 2000,
    anioOriginal: datos.anio ?? 2000,
    tipo: 'articulo',
    carpeta: '01_fundamentos_calculo_y_maquina',
    temas: [],
    nivel: 'intermedio',
    idioma: 'en',
    url: `https://ejemplo.org/${datos.id}`,
    archivo: null,
    copiaDe: null,
    acceso: 'obra-abierta',
    licencia: 'CC BY 4.0',
    familiaDeLicencia: 'Creative Commons BY',
    porQueEsencial: 'Porque sí.',
    resumen: 'Un resumen.',
    prerrequisitos: [],
    relacionados: [],
    hiperaristas: [],
    hitos: [],
    rutas: [],
    ...datos,
  };
}

export function carpeta(id: IdCarpeta, datos: Partial<Carpeta> = {}): Carpeta {
  return {
    id,
    titulo: `Carpeta ${id.slice(0, 2)}`,
    pilar: 'pilar',
    descripcion: 'Descripción.',
    bloques: ['A'],
    prerrequisitos: [],
    continuaEn: [],
    hiperaristas: [],
    entradas: [],
    ...datos,
  };
}

export function tema(id: Hiperarista['id'], datos: Partial<Hiperarista> = {}): Hiperarista {
  return {
    id,
    titulo: `Tema ${id}`,
    tema: 'Un tema.',
    aniosDeSusFuentes: { desde: 1936, hasta: 2026 },
    carpetas: [],
    recursos: [],
    hitos: [],
    ...datos,
  };
}

export function ruta(id: Ruta['id'], datos: Partial<Ruta> = {}): Ruta {
  return {
    id,
    titulo: `Ruta ${id}`,
    direccion: 'tematica',
    nivel: 'intermedio',
    descripcion: 'Una ruta.',
    carpetas: [],
    recursos: [],
    ...datos,
  };
}

export function hipergrafo(datos: Partial<Hipergrafo> = {}): Hipergrafo {
  return { hitos: [], aristas: [], hiperaristas: [], rutas: [], carpetas: [], ...datos };
}
