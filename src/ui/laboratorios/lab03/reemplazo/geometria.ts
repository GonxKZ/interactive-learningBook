/**
 * Qué va en cada sitio del dibujo del reemplazo: una columna por página y una fila por petición. Lo que ha pasado lo
 * sabe el motor; aquí se coloca.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { claveDePagina } from '#dominio/laboratorios/lab03/reemplazo/atender.ts';
import { paginasConocidas } from '#dominio/laboratorios/lab03/reemplazo/piezas.ts';
import { futuro } from '#dominio/laboratorios/lab03/reemplazo/planificador.ts';
import { idDePeticion } from '#dominio/laboratorios/lab03/reemplazo/textos.ts';
import type {
  EstadoDeReemplazo,
  Pagina,
  PeticionEnCurso,
  Politica,
  SucesoDeReemplazo,
} from '#dominio/laboratorios/lab03/reemplazo/tipos.ts';

type Estado = EstadoDeReemplazo;

// ── Las columnas ──

export interface Columna extends Pagina {
  readonly clave: string;
}

export const columnasDe = (estado: Estado): readonly Columna[] =>
  paginasConocidas(estado).map((pagina) => ({ ...pagina, clave: claveDePagina(pagina) }));

/** Las columnas de cada proceso, que van seguidas. */
export interface Grupo {
  readonly proceso: string;
  /** Contando desde cero. */
  readonly desde: number;
  readonly cuantas: number;
}

export function gruposDe(estado: Estado, columnas: readonly Columna[]): readonly Grupo[] {
  return estado.procesos.map(({ nombre }) => {
    const suyas = columnas.filter(({ proceso }) => proceso === nombre);
    return {
      proceso: nombre,
      desde: suyas[0] === undefined ? 0 : columnas.indexOf(suyas[0]),
      cuantas: suyas.length,
    };
  });
}

/** «1» o, si hay varios procesos, «A1». */
export const nombreCorto = ({ procesos }: Estado, { proceso, pagina }: Pagina): string =>
  procesos.length > 1 ? `${proceso}${pagina}` : String(pagina);

// ── Las filas ──

/** `falta`: su proceso está suspendido, y nadie sabe cuándo llegará. */
export type Como = 'acierto' | 'fallo' | 'en-curso' | 'pendiente' | 'falta';

export interface Fila extends PeticionEnCurso {
  readonly clave: string;
  /** `null` si la ha pedido el lector, que no está en ningún programa. */
  readonly id: IdPieza | null;
  readonly columna: number;
  readonly como: Como;
}

/** En qué petición va la historia: la que se está atendiendo o la última atendida. Cero, si no ha empezado. */
export const ahoraEn = ({ instante }: Estado): number => instante;

/** Todas las peticiones en el orden en que ocurren: las que ya han pasado y las que quedan. */
export function filasDe(estado: Estado, columnas: readonly Columna[]): readonly Fila[] {
  const { atendidas, enCurso, procesos, configuracion } = estado;
  const colocar = (peticion: PeticionEnCurso, como: Como, lugar: number): Fila => {
    const { proceso, pagina, orden, escritura } = peticion;
    const id = orden === null ? null : idDePeticion(proceso, orden);
    const clave = claveDePagina(peticion);
    return {
      proceso,
      pagina,
      orden,
      escritura,
      como,
      id,
      clave: id ?? `lector-${lugar}`,
      columna: columnas.findIndex((una) => una.clave === clave),
    };
  };
  const suspendidas = procesos.flatMap(({ nombre, hechas, suspendido }, indice) =>
    suspendido
      ? (configuracion.programas[indice]?.peticiones ?? [])
          .slice(hechas)
          .map(({ pagina, escritura = false }, lugar): PeticionEnCurso => ({
            proceso: nombre,
            pagina,
            escritura,
            orden: hechas + lugar + 1,
          }))
      : [],
  );
  return [
    ...atendidas.map((una, lugar) => colocar(una, una.resultado, lugar)),
    ...(enCurso === null ? [] : [colocar(enCurso.peticion, 'en-curso', atendidas.length)]),
    ...futuro(estado).map((una) => colocar(una, 'pendiente', 0)),
    ...suspendidas.map((una) => colocar(una, 'falta', 0)),
  ];
}

// ── Las tiras: el tiempo que cada página pasa en la memoria ──

export interface Tira {
  readonly clave: string;
  readonly columna: number;
  readonly marco: number;
  /** De la fila en la que llega a la fila en la que sale o, si sigue dentro, a la de ahora. Se cuentan desde uno. */
  readonly desde: number;
  readonly hasta: number;
  readonly sigue: boolean;
  /** La fila de la primera escritura que aún no estaba en el disco cuando se hizo. `null` si nadie ha escrito. */
  readonly escritaEn: number | null;
}

export function tirasDe(estado: Estado, columnas: readonly Columna[]): readonly Tira[] {
  const ahora = ahoraEn(estado);
  return estado.estancias.map((estancia) => {
    const { marco, desde, hasta } = estancia;
    const clave = claveDePagina(estancia);
    const ultima = hasta ?? ahora;
    const escrita = estado.atendidas.find(
      (una) =>
        una.escritura && una.instante >= desde && una.instante <= ultima && claveDePagina(una) === clave,
    );
    return {
      clave: `${clave}-${desde}`,
      columna: columnas.findIndex((una) => una.clave === clave),
      marco,
      desde,
      hasta: ultima,
      sigue: hasta === null,
      escritaEn: escrita?.instante ?? null,
    };
  });
}

/** Las filas que mira el conjunto de trabajo de cada proceso, si la política se guía por él. */
export interface Velo {
  readonly grupo: Grupo;
  readonly desde: number;
  readonly hasta: number;
}

export function velosDe(estado: Estado, grupos: readonly Grupo[], filas: readonly Fila[]): readonly Velo[] {
  if (estado.configuracion.politica !== 'conjunto-de-trabajo') return [];
  const ahora = ahoraEn(estado);
  return grupos.flatMap((grupo) => {
    const suyas = filas
      .slice(0, ahora)
      .flatMap(({ proceso }, lugar) => (proceso === grupo.proceso ? [lugar + 1] : []))
      .slice(-estado.ventana);
    const [desde] = suyas;
    const hasta = suyas.at(-1);
    return desde === undefined || hasta === undefined ? [] : [{ grupo, desde, hasta }];
  });
}

// ── Por qué sale una y no otra ──

/** Lo que mide la política en cada página que hay en la memoria. */
export interface Medida {
  readonly columna: number;
  /** Peticiones que han pasado, o que faltan. `null`: no se vuelve a pedir. */
  readonly cuantas: number | null;
  /** Las filas entre las que se mide. */
  readonly desde: number;
  readonly hasta: number;
  /** La que ha salido, que es la que más tiene. `null` si todavía no se ha elegido. */
  readonly sale: boolean | null;
}

const QUE_MIDE: Partial<Record<Politica, 'llegada' | 'uso' | 'vuelta'>> = {
  fifo: 'llegada',
  lru: 'uso',
  'conjunto-de-trabajo': 'uso',
  optima: 'vuelta',
};

/**
 * Se ven mientras se elige y en el paso en que sale una. Al azar no hay nada que medir, y el reloj no mide: mira un
 * bit detrás de otro.
 */
export function medidasDe(
  estado: Estado,
  anterior: Estado | null,
  sucesos: readonly SucesoDeReemplazo[],
  columnas: readonly Columna[],
): readonly Medida[] {
  const mide = QUE_MIDE[estado.configuracion.politica];
  const victima = sucesos.find((suceso) => suceso.tipo === 'victima');
  const eligiendo = estado.enCurso?.fase === 'elegir';
  if (mide === undefined || (!eligiendo && (victima === undefined || anterior === null))) return [];
  // Las que ya han salido por no estar en el conjunto de trabajo no entraban en la elección.
  const soltadas = new Set(
    sucesos.flatMap((suceso) => (suceso.tipo === 'liberada' ? [claveDePagina(suceso.pagina)] : [])),
  );
  const candidatas = (eligiendo ? estado : (anterior ?? estado)).marcos.filter((marco) => marco !== null);
  const ahora = ahoraEn(estado);
  const pedidas = futuro(estado).map(claveDePagina);
  return candidatas.flatMap((marco): readonly Medida[] => {
    const clave = claveDePagina(marco);
    if (soltadas.has(clave)) return [];
    const sale = victima === undefined ? null : claveDePagina(victima.pagina) === clave;
    const columna = columnas.findIndex((una) => una.clave === clave);
    if (mide === 'vuelta') {
      const faltan = pedidas.indexOf(clave) + 1;
      return faltan === 0
        ? [{ columna, cuantas: null, desde: ahora, hasta: ahora + pedidas.length, sale }]
        : [{ columna, cuantas: faltan, desde: ahora, hasta: ahora + faltan, sale }];
    }
    const desde = mide === 'llegada' ? marco.cargadaEn : marco.usadaEn;
    return [{ columna, cuantas: ahora - desde, desde, hasta: ahora, sale }];
  });
}

// ── Lo que se lee ──

const NOMBRES: Readonly<Record<Politica, string>> = {
  fifo: 'FIFO',
  lru: 'LRU',
  optima: 'La óptima',
  azar: 'Al azar',
  reloj: 'El reloj',
  'reloj-y-escritura': 'El reloj',
  'conjunto-de-trabajo': 'Conjunto de trabajo',
};
const REGLAS: Readonly<Record<Politica, string>> = {
  fifo: 'sale la que entró antes',
  lru: 'sale la que lleva más sin usarse',
  optima: 'sale la que más tarda en volver',
  azar: 'sale una cualquiera',
  reloj: 'sale la primera con el uso a 0',
  'reloj-y-escritura': 'primero, sin usar y limpia',
  'conjunto-de-trabajo': 'lo de la última petición',
};

/** «LRU» y «sale la que lleva más sin usarse». */
export function laRegla({ configuracion, ventana }: Estado): {
  readonly nombre: string;
  readonly regla: string;
} {
  const { politica } = configuracion;
  const conVentana = politica === 'conjunto-de-trabajo' && ventana > 1;
  return {
    nombre: NOMBRES[politica],
    regla: conVentana ? `lo de las ${ventana} últimas` : REGLAS[politica],
  };
}
