/** Una celda en un registro de dieciséis carriles, y sus vecinas pasando de una en una: P6 y P7. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { f32 } from '#dominio/particulas/binario32.ts';
import { celdasVecinas, crearEstadoInicial, empujar, ordenarPorCeldas } from '#dominio/particulas/modelo.ts';
import type { Particula } from '#dominio/particulas/modelo.ts';

export const CARRILES = 16;

export interface ConfiguracionDeCarriles {
  readonly que: 'empujar';
  readonly cuantas: number;
  readonly semilla: number;
  readonly version: 'P6' | 'P7';
  readonly celda: number;
}

/** Lo que ha recibido una partícula de la celda hasta ahora. */
export interface Suma {
  readonly fx: number;
  readonly fy: number;
  readonly veces: number;
}

export interface EstadoDeCarriles extends ConfiguracionDeCarriles {
  readonly celdasPorLado: number;
  /** Las partículas, ya repartidas. El lugar en la lista es su sitio. */
  readonly particulas: readonly Particula[];
  /** Los sitios de la celda van de `desde` a `hasta - 1`. */
  readonly desde: number;
  readonly hasta: number;
  /** En qué sitio empieza cada registro que hace falta. */
  readonly registros: readonly number[];
  /** Los sitios de las vecinas, en el orden del modelo. Incluye los de la propia celda. */
  readonly vecinas: readonly number[];
  readonly vuelta: number;
  /** De los sitios de la celda, en orden. */
  readonly sumas: readonly Suma[];
}

export interface SucesoDeCarriles {
  readonly tipo: 'vuelta';
  readonly vecina: number;
  readonly enElRegistro: number;
  readonly suman: number;
  readonly esSuya: boolean;
  readonly registroNuevo: boolean;
}

export function iniciarCarriles(configuracion: ConfiguracionDeCarriles): EstadoDeCarriles {
  const caja = crearEstadoInicial(configuracion.cuantas, configuracion.semilla);
  const { inicio, ordenadas } = ordenarPorCeldas(caja.particulas, caja.celdasPorLado);
  const desde = inicio[configuracion.celda] ?? 0;
  const hasta = inicio[configuracion.celda + 1] ?? desde;
  // P6 carga desde la primera de la celda. En P7 los registros son los bloques, y empiezan de 16 en 16.
  const primero = configuracion.version === 'P6' ? desde : desde - (desde % CARRILES);
  const registros: number[] = [];
  for (let sitio = primero; sitio < hasta; sitio += CARRILES) registros.push(sitio);
  return {
    ...configuracion,
    celdasPorLado: caja.celdasPorLado,
    particulas: ordenadas,
    desde,
    hasta,
    registros,
    vecinas: celdasVecinas(configuracion.celda, caja.celdasPorLado).flatMap((celda) => {
      const primera = inicio[celda] ?? 0;
      return Array.from({ length: (inicio[celda + 1] ?? primera) - primera }, (_, cual) => primera + cual);
    }),
    vuelta: 0,
    sumas: Array.from({ length: hasta - desde }, () => ({ fx: 0, fy: 0, veces: 0 })),
  };
}

export const vueltasDe = ({ registros, vecinas }: EstadoDeCarriles): number =>
  registros.length * vecinas.length;

export type Carril =
  | { readonly como: 'vacio' }
  | { readonly como: 'de-otra-celda' | 'espera' | 'es-ella' | 'lejos' | 'suma'; readonly particula: number };

/** El registro y la vecina de la última vuelta que se ha dado. Antes de la primera no hay vecina. */
export function ultimaVuelta(estado: EstadoDeCarriles): {
  readonly registro: number;
  readonly vecina: number | null;
} {
  const { vuelta, vecinas, registros } = estado;
  if (vuelta === 0) return { registro: 0, vecina: null };
  return {
    registro: Math.min(registros.length - 1, Math.floor((vuelta - 1) / vecinas.length)),
    vecina: vecinas[(vuelta - 1) % vecinas.length] ?? null,
  };
}

/** Qué hace cada carril en la última vuelta. */
export function carrilesDe(estado: EstadoDeCarriles): readonly Carril[] {
  const { registro, vecina } = ultimaVuelta(estado);
  const primera = estado.registros[registro] ?? 0;
  const otra = vecina === null ? undefined : estado.particulas[vecina];
  return Array.from({ length: CARRILES }, (_, carril): Carril => {
    const sitio = primera + carril;
    const una = estado.particulas[sitio];
    // P6 no carga lo que no es de su celda. En P7 está en el bloque, y se apaga.
    const suya = sitio >= estado.desde && sitio < estado.hasta;
    if (una === undefined || (!suya && estado.version === 'P6')) return { como: 'vacio' };
    if (!suya) return { como: 'de-otra-celda', particula: una.id };
    if (otra === undefined) return { como: 'espera', particula: una.id };
    if (sitio === vecina) return { como: 'es-ella', particula: una.id };
    return { como: empujar(una, otra) === null ? 'lejos' : 'suma', particula: una.id };
  });
}

export const cuantosSuman = (carriles: readonly Carril[]): number =>
  carriles.filter(({ como }) => como === 'suma').length;

export function darUnaVuelta(estado: EstadoDeCarriles): {
  readonly estado: EstadoDeCarriles;
  readonly suceso: SucesoDeCarriles | null;
} {
  if (estado.vuelta >= vueltasDe(estado)) return { estado, suceso: null };
  const siguiente = { ...estado, vuelta: estado.vuelta + 1 };
  const { registro, vecina } = ultimaVuelta(siguiente);
  const primera = estado.registros[registro] ?? 0;
  const otra = vecina === null ? undefined : estado.particulas[vecina];
  const sumas = estado.sumas.map((suma, lugar) => {
    const sitio = estado.desde + lugar;
    const una = estado.particulas[sitio];
    if (una === undefined || otra === undefined || sitio === vecina) return suma;
    if (sitio < primera || sitio >= primera + CARRILES) return suma;
    const empuje = empujar(una, otra);
    return empuje === null
      ? suma
      : { fx: f32(suma.fx + empuje.fx), fy: f32(suma.fy + empuje.fy), veces: suma.veces + 1 };
  });
  const carriles = carrilesDe(siguiente);
  return {
    estado: { ...siguiente, sumas },
    suceso: {
      tipo: 'vuelta',
      vecina: otra?.id ?? 0,
      enElRegistro: carriles.filter(({ como }) => como !== 'vacio' && como !== 'de-otra-celda').length,
      suman: cuantosSuman(carriles),
      esSuya: carriles.some(({ como }) => como === 'es-ella'),
      registroNuevo: estado.vuelta > 0 && estado.vuelta % estado.vecinas.length === 0,
    },
  };
}

const COMO: Readonly<Record<Carril['como'], { readonly valor: string; readonly explicacion: string }>> = {
  vacio: {
    valor: 'vacío',
    explicacion: 'No lleva ninguna partícula, y la máscara lo apaga en todas las vueltas.',
  },
  'de-otra-celda': {
    valor: 'de otra celda',
    explicacion: 'Está en el mismo bloque y no es de esta celda, así que la máscara la apaga.',
  },
  espera: { valor: 'espera', explicacion: 'Todavía no ha pasado ninguna vecina.' },
  'es-ella': {
    valor: 'es ella misma',
    explicacion: 'La vecina que pasa es su propia partícula, y el carril se apaga.',
  },
  lejos: { valor: 'apagado', explicacion: 'La vecina está a 1 o más, y la suma se queda como estaba.' },
  suma: { valor: 'suma', explicacion: 'La vecina está a menos de 1, y le suma su empujón.' },
};

export const RAICES_DE_CARRILES: readonly IdPieza[] = ['caja', 'registro', 'cuenta'];

export function examinarCarriles(estado: EstadoDeCarriles, id: IdPieza): PiezaViva | null {
  const base = { id, padre: null, partes: [], relaciones: [] };
  const { registro, vecina } = ultimaVuelta(estado);
  const carriles = carrilesDe(estado);
  if (id === 'caja')
    return {
      ...base,
      nombre: 'La caja',
      valor: vecina === null ? `celda ${estado.celda}` : `pasa la ${estado.particulas[vecina]?.id ?? ''}`,
      explicacion: `En la celda ${estado.celda} hay ${estado.hasta - estado.desde} partículas, y a su alrededor, contándolas, ${estado.vecinas.length}. El círculo es lo que alcanza la que está pasando.`,
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'registro',
          explicacion: 'La vecina que pasa se copia en los dieciséis carriles.',
        },
      ],
    };
  if (id === 'registro')
    return {
      ...base,
      nombre: 'El registro',
      valor: `${cuantosSuman(carriles)} de ${CARRILES} suman`,
      explicacion:
        estado.desde === estado.hasta
          ? 'En esta celda no hay ninguna partícula.'
          : estado.registros.length === 1
            ? 'La celda entera cabe en uno.'
            : `Es el ${registro + 1} de ${estado.registros.length}, porque la celda está repartida entre dos bloques.`,
      partes: carriles.map((_, carril): IdPieza => `registro/carril-${carril}`),
    };
  if (id === 'cuenta') {
    const utiles = estado.sumas.reduce((total, { veces }) => total + veces, 0);
    return {
      ...base,
      nombre: 'Las vueltas del bucle',
      valor: `${estado.vuelta} de ${vueltasDe(estado)}`,
      explicacion:
        estado.vuelta === 0
          ? 'Todavía no ha pasado ninguna vecina.'
          : `Han pasado ${estado.vuelta * CARRILES} carriles, y ${utiles === 0 ? 'ninguno ha sumado nada' : utiles === 1 ? 'solo uno ha sumado algo' : `${utiles} han sumado algo`}.`,
      partes: ['cuenta/sumas'],
    };
  }
  if (id === 'cuenta/sumas')
    return {
      ...base,
      padre: 'cuenta',
      nombre: 'Empujones sumados',
      valor: String(estado.sumas.reduce((total, { veces }) => total + veces, 0)),
      explicacion: 'Son los mismos en todas las versiones, y en el mismo orden para cada partícula.',
    };
  const cual = carriles.findIndex((_, carril) => id === `registro/carril-${carril}`);
  const suyo = carriles[cual];
  if (suyo === undefined) return null;
  const { valor, explicacion } = COMO[suyo.como];
  return {
    ...base,
    padre: 'registro',
    nombre: `Carril ${cual}`,
    valor: suyo.como === 'vacio' ? valor : `la ${suyo.particula}: ${valor}`,
    explicacion,
  };
}

export function narrarCarriles(suceso: SucesoDeCarriles): string {
  const { vecina, enElRegistro, suman, esSuya, registroNuevo } = suceso;
  const empieza = registroNuevo
    ? `Las vecinas vuelven a empezar con el otro bloque. Pasa la partícula ${vecina}`
    : `Pasa la partícula ${vecina}`;
  const suya = esSuya ? ', que está en el registro, y su carril se apaga' : '';
  const deCuantas = enElRegistro === 1 ? 'La única del registro' : `De las ${enElRegistro} del registro,`;
  if (enElRegistro === 0) return `${empieza}. En esta celda no hay nadie, y la vuelta se da igual.`;
  if (enElRegistro === 1)
    return `${empieza}${suya}. ${esSuya ? 'No suma nadie.' : suman === 1 ? `${deCuantas} la tiene cerca y suma.` : `${deCuantas} no la tiene cerca.`}`;
  return `${empieza}${suya}. ${deCuantas} ${suman === 0 ? 'no suma ninguna' : suman === 1 ? 'suma una' : `suman ${suman}`}.`;
}

export const describirCarriles = (estado: EstadoDeCarriles): string => {
  if (estado.vuelta >= vueltasDe(estado)) return 'Ya han pasado todas las vecinas';
  const sitio = estado.vecinas[estado.vuelta % estado.vecinas.length] ?? 0;
  return `Pasa la partícula ${estado.particulas[sitio]?.id ?? ''}`;
};
