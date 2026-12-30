/**
 * Por dónde pasa cada mensaje. El motor solo recuerda los que esperan, y aquí se saca de las miradas la historia entera:
 * dónde empezó cada búsqueda, en qué plantas ha mirado y qué ha contestado.
 */
import { cuerpoDe, metodoEn } from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/mundo.ts';
import type { Cuerpo, Mensaje, Sitio } from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/mundo.ts';
import type { Estado } from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/motor.ts';

export interface Busqueda {
  readonly mensaje: Mensaje;
  /** Quién lo manda: alguien de fuera, o el método de la búsqueda anterior con `self` o con `super`. */
  readonly entra: 'fuera' | 'self' | 'super';
  /** Las plantas en las que ha mirado, por orden. */
  readonly miradas: readonly Sitio[];
  /** Donde le toca mirar ahora. `null` si ha terminado. */
  readonly va: Sitio | null;
  readonly encontrado: boolean;
  /** Lo que ha contestado su método. */
  readonly da: number | string | null;
}

type SinRespuesta = Omit<Busqueda, 'entra' | 'da'>;

/** Una búsqueda acaba en cuanto encuentra el método, y la mirada siguiente ya es de otra. */
function lasQueHay({ miradas, envios }: Estado): readonly SinRespuesta[] {
  const empiezan = miradas.flatMap((_, i) => (i === 0 || miradas[i - 1]?.esta === true ? [i] : []));
  const ultimo = envios.at(-1);
  const buscando = ultimo?.metodo === null ? ultimo : null;
  const hechas = empiezan.flatMap((desde, cual): readonly SinRespuesta[] => {
    const suyas = miradas.slice(desde, empiezan[cual + 1]);
    const [primera] = suyas;
    if (primera === undefined) return [];
    const encontrado = suyas.at(-1)?.esta === true;
    const va = encontrado ? null : (buscando?.aqui ?? null);
    return [{ mensaje: primera.mensaje, miradas: suyas.map(({ sitio }) => sitio), va, encontrado }];
  });
  // El último mensaje puede estar recién mandado.
  const recien = buscando !== null && hechas.at(-1)?.encontrado !== false;
  return recien
    ? [...hechas, { mensaje: buscando.mensaje, miradas: [], va: buscando.aqui, encontrado: false }]
    : hechas;
}

export function busquedasDe(estado: Estado): readonly Busqueda[] {
  const { envios, escritos, pide, resultado } = estado;
  const todas = lasQueHay(estado);
  const cuerpos = todas.map(({ mensaje, miradas, encontrado }): Cuerpo | null => {
    const donde = miradas.at(-1);
    const metodo = encontrado && donde !== undefined ? metodoEn(donde, mensaje, escritos) : null;
    return metodo === null ? null : cuerpoDe(metodo, pide);
  });
  const hayRespuestas = resultado === null || resultado.tipo === 'da';
  /** Cada método pide como mucho un mensaje, así que contestan de dentro afuera. */
  const contesta = (cual: number): number | string | null => {
    const cuerpo = cuerpos[cual];
    if (cuerpo === undefined || cuerpo === null || !hayRespuestas || cual < envios.length) return null;
    if (cuerpo.tipo === 'da') return cuerpo.valor;
    const dentro = contesta(cual + 1);
    return typeof dentro === 'number' ? dentro + cuerpo.mas : dentro;
  };
  return todas.map((una, cual) => {
    const anterior = cuerpos[cual - 1];
    const entra = anterior?.tipo === 'pide' ? anterior.a : 'fuera';
    return { ...una, entra, da: contesta(cual) };
  });
}

/* — El dibujo —————————————————————————————————————————————————————————————— */

/** Como mucho se dibujan estas, una al lado de otra. Es donde el motor corta al que no acaba. */
export const CARRILES = 6;

/** De arriba abajo, con lo que mide cada una en renglones. La última es la del propio objeto. */
export const PLANTAS = [
  { sitio: 'object', alto: 2.875 },
  { sitio: 'vehiculo', alto: 2.875 },
  { sitio: 'camion', alto: 1.875 },
  { sitio: 'frigorifico', alto: 3.625 },
  { sitio: 'propio', alto: 1.625 },
] as const satisfies readonly { readonly sitio: Sitio; readonly alto: number }[];
/** Donde están aparcados los objetos. */
export const CALLE = 2.75;
export const ALTO = PLANTAS.reduce((suma, { alto }) => suma + alto, CALLE);
/** La carretera que hay delante de ellos. De ahí salen los mensajes que reciben. */
export const CARRETERA = ALTO - 0.3;

/** A qué altura está el centro de una planta, contando desde el tejado. */
export function alturaDe(sitio: Sitio): number {
  const cual = PLANTAS.findIndex((planta) => planta.sitio === sitio);
  const encima = PLANTAS.slice(0, cual).reduce((suma, { alto }) => suma + alto, 0);
  return encima + (PLANTAS[cual]?.alto ?? 0) / 2;
}

export type Punto = readonly [x: number, y: number];

/**
 * La raya de una búsqueda, en carriles y en renglones. Lo que se pide a `self` baja otra vez hasta el objeto. Lo que se
 * pide a `super` va derecho a la planta de encima.
 */
export function trazoDe(
  { entra, miradas, va }: Busqueda,
  cual: number,
  anterior: Busqueda | undefined,
): readonly Punto[] {
  const centro = cual + 0.5;
  const [primera] = [...miradas, ...(va === null ? [] : [va])];
  const ultima = va ?? miradas.at(-1);
  const deDonde = anterior?.miradas.at(-1);
  const empieza = entra === 'super' && primera !== undefined ? alturaDe(primera) : CARRETERA;
  const viene: readonly Punto[] =
    deDonde === undefined
      ? [[0, CARRETERA]]
      : [
          [cual - 0.5, alturaDe(deDonde)],
          [cual, alturaDe(deDonde)],
          [cual, empieza],
        ];
  return [
    ...viene,
    [centro, empieza],
    ...(ultima === undefined ? [] : [[centro, alturaDe(ultima)] as const]),
  ];
}
