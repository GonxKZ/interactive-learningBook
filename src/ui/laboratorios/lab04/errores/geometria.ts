/**
 * Dónde va cada cosa. A la izquierda, las variables, cada una a la altura del trozo al que lleva; en medio, la memoria;
 * a la derecha, lo que solo sigue el asignador. A lo alto se mide en `rem`.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { motorDeErrores } from '#dominio/laboratorios/lab04/errores/motor.ts';
import type {
  ConfiguracionDeErrores,
  EstadoDeErrores,
  Puesto,
} from '#dominio/laboratorios/lab04/errores/motor.ts';
import type { Clase } from '#dominio/laboratorios/lab04/errores/narrar.ts';
import { examinarPieza } from '#dominio/laboratorios/lab04/errores/piezas.ts';
import { GRANULO } from '#dominio/laboratorios/lab04/errores/sombra.ts';
import { contenidoDe } from './trozos.ts';
import type { Byte, Fila, Guardado, Renglon, Trozo } from './trozos.ts';

/** Lo que se toca con el dedo mide al menos esto, y le queda aire hasta lo de al lado. */
export const FILA = 1.625;
const ENTRE_TROZOS = 0.375;

type ConSitio<Cosa> = Cosa & { readonly y: number };

export type TrozoEnSuSitio = ConSitio<Omit<Trozo, 'filas'>> & {
  readonly alto: number;
  readonly filas: readonly ConSitio<Fila>[];
};

export interface VariableEnSuSitio extends Guardado {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly y: number;
  /** El bloque para el que se hizo ya no existe, diga lo que diga lo que guarda. */
  readonly vieja: boolean;
}

export interface Hilo {
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  readonly de: number;
  readonly a: number;
  readonly vieja: boolean;
}

/** Hasta dónde deja llegar una capacidad: una regla pegada a su trozo. */
export interface Limite {
  readonly variable: string;
  readonly y: number;
  readonly alto: number;
  readonly etiqueta: boolean;
}

export interface PuestoDibujado {
  readonly clase: Clase;
  readonly alto: number;
  /** Hasta dónde llega la memoria, sin lo que se escribe debajo de ella. */
  readonly altoDeMemoria: number;
  /** No hay nada que dibujar en ella. */
  readonly vacia: boolean;
  readonly trozos: readonly TrozoEnSuSitio[];
  readonly variables: readonly VariableEnSuSitio[];
  readonly debajo: readonly ConSitio<Renglon>[];
  /** El sitio de las listas de libres, si las lleva. También cuando todavía no hay ninguna. */
  readonly listas: { readonly y: number; readonly alto: number } | null;
  readonly hilos: readonly Hilo[];
  /** Los del asignador: del enlace de un bloque libre al siguiente, de una lista a su primero. */
  readonly porDentro: readonly Hilo[];
  readonly limites: readonly Limite[];
}

function colocarTrozos(trozos: readonly Trozo[]): { suyos: readonly TrozoEnSuSitio[]; hasta: number } {
  let hasta = 0;
  const suyos = trozos.map((trozo): TrozoEnSuSitio => {
    const y = hasta;
    const primera = y + FILA;
    const alto = FILA + trozo.filas.length * FILA;
    hasta = y + alto + ENTRE_TROZOS;
    return { ...trozo, y, alto, filas: trozo.filas.map((fila, i) => ({ ...fila, y: primera + i * FILA })) };
  });
  return { suyos, hasta };
}

/** Sin ningún bloque todavía, ni un terreno del que cortarlos, se deja un renglón para decirlo. */
const VACIA = FILA + ENTRE_TROZOS;

/** Cada variable, a la altura de lo que señala. Si varias señalan lo mismo, una debajo de otra. */
function colocarVariables(
  guardado: Readonly<Record<string, Guardado>>,
  alturaDe: (nombre: string) => number | null,
  esVieja: (nombre: string) => boolean,
  clase: Clase,
): readonly VariableEnSuSitio[] {
  const enOrden = Object.entries(guardado)
    .map(([nombre, suyo], orden) => ({ nombre, suyo, orden, altura: alturaDe(nombre) ?? Infinity }))
    .toSorted((una, otra) =>
      una.altura === otra.altura ? una.orden - otra.orden : una.altura - otra.altura,
    );
  let libre = 0;
  return enOrden.map(({ nombre, suyo, altura }) => {
    const y = Number.isFinite(altura) ? Math.max(altura, libre) : libre;
    libre = y + FILA;
    return { ...suyo, id: `${clase}/variable/${nombre}`, nombre, y, vieja: esVieja(nombre) };
  });
}

export function dibujar(estado: EstadoDeErrores, puesto: Puesto): PuestoDibujado {
  const { clase } = puesto.memoria;
  const { trozos, guardado, debajo } = contenidoDe(puesto, estado.programa, estado.hechas);
  const { suyos, hasta: acaban } = colocarTrozos(trozos);
  const vacia = trozos.length === 0 && debajo.every(({ grupo }) => grupo !== 'memoria');
  const hasta = vacia ? VACIA : acaban;
  const porId = new Map(suyos.map((trozo) => [trozo.id, trozo]));
  /** A qué trozo lleva una pieza, según el motor. */
  const destinosDe = (id: IdPieza): readonly TrozoEnSuSitio[] =>
    (examinarPieza(estado, id)?.relaciones ?? []).flatMap(({ hacia }) => porId.get(hacia) ?? []);
  const { bloques, variables: deVerdad } = estado.verdad;
  const esVieja = (nombre: string): boolean =>
    bloques.some((bloque) => bloque.nombre === deVerdad[nombre] && !bloque.vivo);
  const variables = colocarVariables(
    guardado,
    (nombre) => destinosDe(`${clase}/variable/${nombre}`)[0]?.y ?? null,
    esVieja,
    clase,
  );
  const renglones = debajo.map((renglon, i) => ({ ...renglon, y: hasta + i * FILA }));
  const cuantasListas = debajo.filter(({ grupo }) => grupo === 'listas').length;
  const listas = clase === 'nada' ? { y: hasta + FILA, alto: Math.max(1, cuantasListas) * FILA } : null;
  const hiloA = (desde: IdPieza, de: number, vieja: boolean): readonly Hilo[] =>
    destinosDe(desde).map((trozo) => ({ desde, hacia: trozo.id, de, a: trozo.y + FILA / 2, vieja }));
  return {
    clase,
    trozos: suyos,
    variables,
    debajo: renglones,
    vacia,
    altoDeMemoria: Math.max(
      FILA,
      ...suyos.map((trozo) => trozo.y + trozo.alto),
      ...renglones.flatMap(({ grupo, y }) => (grupo === 'memoria' ? [y + FILA] : [])),
    ),
    listas,
    alto: Math.max(
      FILA,
      listas === null ? 0 : listas.y + listas.alto,
      hasta + renglones.length * FILA,
      ...variables.map(({ y }) => y + FILA),
    ),
    hilos: variables.flatMap(({ id, y, vieja }) => hiloA(id, y + FILA / 2, vieja)),
    porDentro: [
      ...suyos.flatMap(({ filas }) => filas.flatMap(({ id, y }) => hiloA(id, y + FILA / 2, false))),
      ...renglones.flatMap(({ id, y }) => hiloA(id, y + FILA / 2, false)),
    ],
    limites: variables.flatMap(({ id, nombre, limite }) => {
      const primera = destinosDe(id)[0]?.filas[0];
      return limite === null || primera === undefined
        ? []
        : [
            {
              variable: nombre,
              y: primera.y,
              alto: (limite.bytes / GRANULO) * FILA,
              etiqueta: limite.etiqueta,
            },
          ];
    }),
  };
}

/** Lo que ocupan de alto el programa y la memoria cuando más ocupan. */
export interface Altos {
  readonly programa: number;
  readonly memoria: number;
}

/** El nombre de una protección, con su raya, y lo que hay de una a la siguiente. */
const NOMBRE = 1.375;
const ENTRE_PUESTOS = 0.75;
/** Lo que está mal, escrito debajo de su línea. */
const FALTA = 1;

const yaMedidas = new WeakMap<ConfiguracionDeErrores, Altos>();

/** Se ejecuta el programa entero, para que la lámina mida lo mismo en todos sus pasos y no le sobre papel. */
export function altosDe(configuracion: ConfiguracionDeErrores): Altos {
  const medida = yaMedidas.get(configuracion);
  if (medida !== undefined) return medida;
  let estado = motorDeErrores.iniciar(configuracion);
  let memoria = 0;
  for (;;) {
    const { puestos } = estado;
    const deTodos = puestos.map((puesto) => NOMBRE + dibujar(estado, puesto).alto);
    memoria = Math.max(
      memoria,
      deTodos.reduce((suma, alto) => suma + alto + ENTRE_PUESTOS, -ENTRE_PUESTOS),
    );
    const accion = motorDeErrores.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motorDeErrores.reducir(estado, accion));
  }
  const altos = { programa: estado.programa.length * FILA + estado.faltas.length * FALTA, memoria };
  yaMedidas.set(configuracion, altos);
  return altos;
}

/** Bytes seguidos que se dibujan de una vez, con un solo elemento. */
export interface Tramo {
  readonly desde: number;
  readonly bytes: readonly [Byte, ...Byte[]];
  /** No ponía esto un paso antes. */
  readonly nuevo: boolean;
}

/** Con la letra al doble, los ocho bytes de una fila van en dos renglones de cuatro. */
const MEDIA_FILA = 4;

/**
 * Los bytes sin letra que no ha tocado nadie van juntos, de cuatro en cuatro como mucho: así una fila de ceros son dos
 * elementos, y no ocho. Los demás, de uno en uno. `previa` es la misma fila un paso antes.
 */
export function enTramos(bytes: readonly Byte[], previa: readonly Byte[] | null): readonly Tramo[] {
  const tramos: Tramo[] = [];
  for (const [i, byte] of bytes.entries()) {
    const antes = previa?.[i];
    const nuevo = previa !== null && (antes?.cifras !== byte.cifras || antes.como !== byte.como);
    const ultimo = tramos.at(-1);
    const junta = (otro: Byte): boolean =>
      otro.letra === null && otro.tocado === null && otro.como === byte.como;
    if (i !== MEDIA_FILA && ultimo?.nuevo === nuevo && junta(byte) && junta(ultimo.bytes[0]))
      tramos.splice(-1, 1, { ...ultimo, bytes: [...ultimo.bytes, byte] });
    else tramos.push({ desde: i, bytes: [byte], nuevo });
  }
  return tramos;
}

/** La curva de un hilo entre dos orillas, en un dibujo de 100 de ancho. */
export const curva = ({ de, a }: Hilo): string =>
  `M0 ${String(de)}C55 ${String(de)} 45 ${String(a)} 100 ${String(a)}`;

/** La de uno que sale por la derecha y vuelve a entrar por la derecha. Si acaba donde empieza, se ve la vuelta. */
export const vuelta = ({ de, a }: Hilo): string =>
  `M0 ${String(de)}C130 ${String(de)} 130 ${String(a)} 0 ${String(a)}`;
