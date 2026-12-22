/**
 * Piezas para montar libros de prueba sin escribir cada vez todos los campos del dominio.
 *
 * Solo rellenan lo que el buscador no mira (definiciones, retos, fuentes) con valores neutros; lo que el
 * buscador lee (nombres, títulos, autores, años) lo da siempre quien llama.
 */
import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type {
  Cita,
  IdCapitulo,
  IdCarpeta,
  IdDiseccion,
  IdEcuacion,
  IdHiperarista,
  IdHito,
  IdLaboratorio,
  IdLamina,
  IdMito,
  IdMotor,
  IdRecurso,
  IdRuta,
  IdSecuencia,
  IdTermino,
  NumeroDeVolumen,
} from '#dominio/compartido/identificadores.ts';
import { indexarConexiones } from '#dominio/conexiones/conexiones.ts';
import type { Conexion, Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Seccion } from '#dominio/conexiones/sentidos.ts';
import { planificar } from '#dominio/curriculo/capitulo.ts';
import type { BorradorDeCapitulo, PlanDeCapitulo, PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';
import type { Carpeta, Hiperarista, Hito, Ruta } from '#dominio/hipergrafo/hipergrafo.ts';
import type { FichaDeMesa, Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mito } from '#dominio/mitos/mito.ts';
import type { Termino } from '#dominio/ontologia/termino.ts';
import type { Libro } from '#aplicacion/libro/libro.ts';

const CITA: Cita = { recurso: 'ostep', lugar: 'cap. 1' };

export function termino(
  id: IdTermino,
  nombre: string,
  ingles: string,
  variantes: readonly string[] = [],
): Termino {
  return {
    id,
    nombre,
    ingles,
    variantes,
    necesidad: '',
    definicion: '',
    frontera: '',
    falsosAmigos: [],
    lenguajes: null,
    vecinos: [],
    citas: [CITA],
  };
}

export function obra(
  id: IdRecurso,
  titulo: string,
  autores: readonly string[],
  anio: number,
  resto: Partial<Recurso> = {},
): Recurso {
  return {
    id,
    titulo,
    autores,
    anio,
    anioOriginal: anio,
    tipo: 'articulo',
    carpeta: '02_cpu_caches_y_transferencia',
    temas: [],
    nivel: 'intermedio',
    idioma: 'en',
    url: 'https://example.org/',
    archivo: null,
    copiaDe: null,
    acceso: 'obra-abierta',
    licencia: '',
    familiaDeLicencia: '',
    porQueEsencial: '',
    resumen: '',
    prerrequisitos: [],
    relacionados: [],
    hiperaristas: [],
    hitos: [],
    rutas: [],
    ...resto,
  };
}

export function hito(id: IdHito, anio: number, titulo: string): Hito {
  return {
    id,
    anio,
    aniosDeSusFuentes: { desde: anio, hasta: anio },
    fechas: {},
    titulo,
    era: '',
    arco: '',
    carpetas: [],
    recursos: [],
    problemaPrevio: '',
    mecanismo: '',
    queResolvio: '',
    nuevoLimite: '',
  };
}

export function hiperarista(id: IdHiperarista, titulo: string): Hiperarista {
  return {
    id,
    titulo,
    tema: '',
    aniosDeSusFuentes: { desde: 1960, hasta: 2025 },
    carpetas: [],
    recursos: [],
    hitos: [],
  };
}

export function ruta(id: IdRuta, titulo: string): Ruta {
  return { id, titulo, direccion: 'ascendente', nivel: '', descripcion: '', carpetas: [], recursos: [] };
}

export function carpeta(id: IdCarpeta, titulo: string): Carpeta {
  return {
    id,
    titulo,
    pilar: '',
    descripcion: '',
    bloques: 'todos',
    prerrequisitos: [],
    continuaEn: [],
    hiperaristas: [],
    entradas: [],
  };
}

export function pieza(id: string, nombre: string, resto: Partial<Pieza> = {}): Pieza {
  return { id, padre: null, nombre, categoria: 'ilustracion', queEs: '', porQue: '', ...resto };
}

export function lamina(id: IdLamina, titulo: string, piezas: readonly Pieza[] = []): Lamina {
  return { id, titulo, pregunta: '', omite: [''], fuentes: [CITA], piezas, relaciones: [], recorridos: [] };
}

export function diseccion(id: IdDiseccion, titulo: string, piezas: readonly Pieza[] = []): Diseccion {
  return {
    id,
    titulo,
    pregunta: '',
    texto: '',
    gramatica: 'txt',
    tramos: {},
    seLee: '',
    fuentes: [CITA],
    piezas,
    relaciones: [],
    recorridos: [],
  };
}

export function ecuacion(id: IdEcuacion, titulo: string): Ecuacion {
  const simbolo = {
    id: 't',
    tex: 't',
    nombre: 'tiempo',
    seLee: 'te',
    queEs: '',
    unidad: 'ns',
    minimo: 0,
    maximo: 1,
    paso: 1,
    inicial: 0,
    escala: 'lineal',
  } as const;
  return {
    id,
    titulo,
    tex: 't',
    seLee: 'te',
    simbolos: [simbolo],
    resultado: { tex: 'T', nombre: 'total', seLee: 'te', unidad: 'ns', queEs: '' },
    calcular: () => 0,
    ejemplo: { valores: {}, desarrollo: [] },
    limites: '',
    cita: CITA,
  };
}

export function secuencia(id: IdSecuencia, titulo: string): Secuencia {
  return {
    id,
    titulo,
    unidadDeTiempo: null,
    participantes: [
      { id: 'uno', nombre: 'Uno', queEs: '' },
      { id: 'otro', nombre: 'Otro', queEs: '' },
    ],
    intercambios: [],
    actividades: [],
    citas: [],
  };
}

/** La portada de un laboratorio, con las carpetas de sus mesas en el orden en que se presentan. */
export function laboratorio(
  id: IdLaboratorio,
  titulo: string,
  mesas: Laboratorio['mesas'] = ['mesa'],
): Laboratorio {
  return { id, titulo, resumen: '', mesas };
}

/** La ficha de una mesa de laboratorio («lab03/tlb») o de un instrumento («ins-reloj»). */
export function mesa(id: IdMotor, titulo: string): FichaDeMesa {
  return { id, titulo, resumen: '', representa: [''], omite: [''], fuentes: [CITA] };
}

export function mito(id: IdMito, creencia: string): Mito {
  return {
    id,
    creencia,
    porQueConvence: '',
    reto: {
      situacion: '',
      pregunta: '',
      opciones: [
        { texto: 'sí', razonamiento: '', ocurriria: { clase: 'exito' } },
        { texto: 'no', razonamiento: '', ocurriria: { clase: 'exito' } },
      ],
    },
    contraejemplo: { ejemplo: 'procesos/fork', paso: 'ejecutar' },
    queHaPasado: '',
    verdad: '',
    dondeSeRompe: '',
    citas: [CITA],
  };
}

export function capitulo(
  id: IdCapitulo,
  titulo: string,
  terminos: readonly IdTermino[] = [],
  resto: Partial<BorradorDeCapitulo> = {},
): PlanDeCapitulo {
  return planificar({
    id,
    titulo,
    pregunta: '',
    promesa: '',
    bloques: ['A'],
    temas: [{ id: 'tema', compromiso: '' }],
    prerrequisitos: [],
    terminos,
    fuentes: ['ostep', 'ostep'],
    ...resto,
  });
}

export function volumen(numero: NumeroDeVolumen, capitulos: readonly PlanDeCapitulo[]): PlanDeVolumen {
  return { numero, nombre: '', titulo: '', resumen: '', carpetas: [], capitulos };
}

/** Todo lo que hace falta para montar un libro, en listas: `armarLibro` lo convierte en almacenes. */
export interface PartesDelLibro {
  readonly volumenes: readonly PlanDeVolumen[];
  /** Apartados de los capítulos escritos. */
  readonly secciones: readonly (readonly [IdCapitulo, readonly Seccion[]])[];
  readonly terminos: readonly Termino[];
  readonly mitos: readonly Mito[];
  readonly laminas: readonly Lamina[];
  readonly disecciones: readonly Diseccion[];
  readonly ecuaciones: readonly Ecuacion[];
  readonly secuencias: readonly Secuencia[];
  readonly laboratorios: readonly Laboratorio[];
  /** Las mesas de los laboratorios y los instrumentos. */
  readonly mesas: readonly FichaDeMesa[];
  readonly incrustados: readonly (readonly [Elemento, string])[];
  readonly conexiones: readonly Conexion[];
  readonly recursos: readonly Recurso[];
  readonly hitos: readonly Hito[];
  readonly hiperaristas: readonly Hiperarista[];
  readonly rutas: readonly Ruta[];
  readonly carpetas: readonly Carpeta[];
}

const NADA: PartesDelLibro = {
  volumenes: [],
  secciones: [],
  terminos: [],
  mitos: [],
  laminas: [],
  disecciones: [],
  ecuaciones: [],
  secuencias: [],
  laboratorios: [],
  mesas: [],
  incrustados: [],
  conexiones: [],
  recursos: [],
  hitos: [],
  hiperaristas: [],
  rutas: [],
  carpetas: [],
};

export function armarLibro(partes: Partial<PartesDelLibro>): Libro {
  const todo = { ...NADA, ...partes };
  const extremos = todo.conexiones.flatMap(({ desde, hacia }) => [desde, hacia]);
  return {
    biblioteca: {
      modo: 'instantanea',
      recursos: new Map(todo.recursos.map((recurso) => [recurso.id, recurso])),
      hipergrafo: {
        hitos: todo.hitos,
        aristas: [],
        hiperaristas: todo.hiperaristas,
        rutas: todo.rutas,
        carpetas: todo.carpetas,
      },
    },
    contenido: {
      plan: todo.volumenes,
      secciones: new Map(todo.secciones),
      terminos: new Map(todo.terminos.map((uno) => [uno.id, uno])),
      mitos: new Map(todo.mitos.map((uno) => [uno.id, uno])),
      laminas: new Map(todo.laminas.map((una) => [una.id, una])),
      disecciones: new Map(todo.disecciones.map((una) => [una.id, una])),
      ecuaciones: new Map(todo.ecuaciones.map((una) => [una.id, una])),
      secuencias: new Map(todo.secuencias.map((una) => [una.id, una])),
      laboratorios: new Map(todo.laboratorios.map((uno) => [uno.id, uno])),
      mesas: new Map(todo.mesas.map((una) => [una.id, una])),
      incrustados: new Map(todo.incrustados),
      conexiones: indexarConexiones(extremos, todo.conexiones),
    },
  };
}
