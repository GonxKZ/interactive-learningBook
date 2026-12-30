/**
 * El mapa entero, como una cajonera: dieciséis armarios de dieciséis cajones, con dieciséis casillas de 1 MiB en cada
 * cajón. Las tres primeras cifras de una dirección dicen el armario, el cajón y la casilla, y las otras cinco, el byte.
 *
 * Todo está a escala. Un cajón cerrado son 16 MiB en los que no hay nada que enseñar, y de los que llevan algo asoma lo que
 * ocupa: la flash, dos casillas, y la SRAM, menos de un quinto de una. Lo que saldría más fino que un pelo tiene un ancho
 * mínimo, y lo dice `omite`.
 */
import { caja, dePie, enCuesta, letra } from '#dominio/montaje/formas.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const MIB = 2 ** 20;
const POR_CAJON = 16 * MIB;
const POR_ARMARIO = 16 * POR_CAJON;

/** Lo que mide un armario de lado a lado, y un cajón de alto, con el hueco que los separa. */
export const ARMARIO = 3.4;
const FILA = 0.56;
const FRENTE = { ancho: 3.15, alto: 0.49, grueso: 0.16 } as const;
const CASILLA = FRENTE.ancho / 16;
const ZOCALO = 0.7;
const HONDO = 2.6;
/** Donde acaban los cajones y empieza la cornisa, que lleva la primera cifra de cada armario. */
const TECHO = ZOCALO + 16 * FILA;
const CORNISA = 1.7;
export const ALTO = TECHO + CORNISA;

export interface Sitio {
  readonly armario: number;
  readonly cajon: number;
  readonly casilla: number;
}

/** Las tres primeras cifras de una dirección. */
export const sitioDe = (direccion: number): Sitio => ({
  armario: Math.floor(direccion / POR_ARMARIO),
  cajon: Math.floor(direccion / POR_CAJON) % 16,
  casilla: Math.floor(direccion / MIB) % 16,
});

/** El centro de un armario, y la altura a la que se apoya un cajón. El 0 es el de arriba. */
const xDe = (armario: number): number => (armario - 7.5) * ARMARIO;
const yDe = (cajon: number): number => ZOCALO + (15 - cajon) * FILA + 0.04;

/** Lo que hay desde el lado izquierdo de un cajón hasta un byte suyo. */
const dentroDelCajon = (direccion: number): number => ((direccion % POR_CAJON) / MIB) * CASILLA;

/** Dónde cae una dirección, si su cajón sale `sale` hacia quien mira. */
export function donde(direccion: number, sale: number): V3 {
  const { armario, cajon } = sitioDe(direccion);
  return [xDe(armario) - FRENTE.ancho / 2 + dentroDelCajon(direccion), yDe(cajon) + 0.3, sale * 0.55];
}

interface Region {
  readonly pieza: string;
  readonly nombre: string;
  /** El primer armario y cuántos son. */
  readonly desde: number;
  readonly cuantos: number;
  readonly material: Material;
  readonly tono: number;
  /** El cuerpo de su nombre: algo mayor donde queda más lejos de quien mira. */
  readonly cuerpo?: number;
}

/** Blanco es memoria, de la que se pueden ejecutar instrucciones, y metal, circuitos. */
export const REGIONES: readonly Region[] = [
  { pieza: 'codigo', nombre: 'código', desde: 0, cuantos: 2, material: 'papel', tono: 0.05 },
  { pieza: 'sram', nombre: 'SRAM', desde: 2, cuantos: 2, material: 'papel', tono: -0.12 },
  { pieza: 'perifericos', nombre: 'periféricos', desde: 4, cuantos: 2, material: 'aluminio', tono: 0 },
  { pieza: 'ram-externa', nombre: 'RAM externa', desde: 6, cuantos: 4, material: 'papel', tono: 0.05 },
  {
    pieza: 'dispositivos-externos',
    nombre: 'dispositivos externos',
    desde: 10,
    cuantos: 4,
    material: 'aluminio',
    tono: -0.12,
    cuerpo: 1.035,
  },
  {
    pieza: 'fabricante',
    nombre: 'fabricante',
    desde: 14,
    cuantos: 2,
    material: 'aluminio',
    tono: 0.1,
    cuerpo: 1.07,
  },
];

const regionDe = (armario: number): Region | undefined =>
  REGIONES.find(({ desde, cuantos }) => armario >= desde && armario < desde + cuantos);

/** Al sacar una región, sus armarios se adelantan. Hacia un lado se meterían en los de la región vecina. */
const SE_ADELANTA = { aparte: [0, 0, 1.6], turno: 0.6 } as const;

/** Los armarios de una región: el mueble, los frentes de sus cajones, su nombre arriba y una cifra en cada uno. */
function armarios(region: Region, encendidos: readonly number[]): readonly Solido[] {
  const { pieza, nombre, desde, cuantos, material, tono, cuerpo = 1.02 } = region;
  const centro = xDe(desde + (cuantos - 1) / 2);
  const ancho = cuantos * ARMARIO - 0.12;
  return [
    caja(`armarios/${pieza}`, pieza, [centro, 0, -HONDO / 2], [ancho, TECHO, HONDO], material, {
      tono: tono - 0.35,
      ...SE_ADELANTA,
    }),
    {
      ...caja(
        `frentes/${pieza}`,
        pieza,
        [xDe(desde), yDe(15), FRENTE.grueso / 2],
        [FRENTE.ancho, FRENTE.alto, FRENTE.grueso],
        material,
        { tono, ...SE_ADELANTA },
      ),
      copias: { cuantas: [cuantos, 16, 1], paso: [ARMARIO, FILA, 1] },
    },
    ...Array.from({ length: cuantos }, (_, i): Solido => {
      const cual = desde + i;
      const suyo = encendidos.includes(cual);
      return dePie(
        `cifra/${String(cual)}`,
        pieza,
        [xDe(cual), TECHO, suyo ? 0.9 : 0.2],
        [FRENTE.ancho, CORNISA - 0.1, 0.25],
        suyo ? 'dato' : material,
        {
          renglones: [cual.toString(16).toUpperCase()],
          cuerpo: 1.45,
          tono: suyo ? 0 : tono,
          luz: suyo ? 1 : 0,
          ...SE_ADELANTA,
        },
      );
    }),
    enCuesta(
      caja(`nombre/${pieza}`, pieza, [centro, ALTO - 0.1, -0.5], [ancho, 0.2, 1.7], material, {
        tono,
        impresos: [letra(nombre, cuerpo)],
        ...SE_ADELANTA,
      }),
      35,
    ),
  ];
}

/** Los dos cajones de un alias. Son direcciones que llevan a otra memoria, y por eso van de cartón. */
export const cajonesDeAlias = (pieza: string, armario: number): Solido => ({
  ...caja(
    `alias/${pieza}`,
    pieza,
    [xDe(armario), yDe(3), FRENTE.grueso / 2 + 0.05],
    [FRENTE.ancho + 0.06, FRENTE.alto + 0.04, FRENTE.grueso + 0.1],
    'carton',
    { tono: 0.15, aparte: [0, 0, 3], turno: 0.2 },
  ),
  copias: { cuantas: [1, 2, 1], paso: [1, FILA, 1] },
});

/** Un trozo ocupado de un cajón: de qué pieza es, dónde empieza y cuánto mide. */
export interface Ocupado {
  readonly id: string;
  readonly pieza: string;
  readonly desde: number;
  readonly bytes: number;
  readonly material: Material;
  readonly tono?: number;
}

export interface Cajon {
  readonly armario: number;
  readonly cajon: number;
  /** Cuánto sale hacia quien mira. */
  readonly sale: number;
  readonly pieza: string;
  readonly ocupado: readonly Ocupado[];
}

/** Un cajón abierto, con sus dieciséis casillas y lo que haya en ellas. */
export function cajonAbierto({ armario, cajon, sale, pieza, ocupado }: Cajon): readonly Solido[] {
  const [x, y] = [xDe(armario), yDe(cajon)];
  const material = regionDe(armario)?.material ?? 'papel';
  const id = `cajon/${armario.toString(16)}${cajon.toString(16)}`;
  const hueco = sale - FRENTE.grueso;
  return [
    caja(`${id}/hueco`, pieza, [x, y, 0.12], [FRENTE.ancho + 0.02, FRENTE.alto, 0.2], 'resina', SE_ADELANTA),
    caja(`${id}/suelo`, pieza, [x, y, sale / 2 + 0.1], [FRENTE.ancho, 0.06, sale], material, {
      tono: -0.2,
      ...SE_ADELANTA,
    }),
    caja(
      `${id}/frente`,
      pieza,
      [x, y, sale + 0.1],
      [FRENTE.ancho, FRENTE.alto * 0.7, FRENTE.grueso],
      material,
      SE_ADELANTA,
    ),
    {
      ...caja(
        `${id}/tabiques`,
        pieza,
        [x - FRENTE.ancho / 2, y + 0.06, hueco / 2 + 0.15],
        [0.03, FRENTE.alto * 0.5, hueco],
        material,
        { tono: -0.1, ...SE_ADELANTA },
      ),
      copias: { cuantas: [17, 1, 1], paso: [CASILLA, 1, 1] },
    },
    ...ocupado.map(({ id: suyo, pieza: suya, desde, bytes, material: de, tono = 0 }): Solido => {
      const ancho = Math.max((bytes / MIB) * CASILLA, 0.09);
      return caja(
        suyo,
        suya,
        [x - FRENTE.ancho / 2 + dentroDelCajon(desde) + ancho / 2, y + 0.06, hueco / 2 + 0.15],
        [ancho, FRENTE.alto * 0.62, hueco * 0.94],
        de,
        { tono, aparte: [0, 1, 2.2], turno: 0.1 },
      );
    }),
  ];
}

/**
 * La casilla de una dirección, encendida: una ficha de su ancho que sobresale del cajón. En los de abajo sobresale más,
 * porque lo que hay en la mesa los tapa.
 */
export function casillaEncendida(id: string, pieza: string, direccion: number, sale: number): Solido {
  const { armario, cajon, casilla } = sitioDe(direccion);
  return caja(
    id,
    pieza,
    [xDe(armario) - FRENTE.ancho / 2 + (casilla + 0.5) * CASILLA, yDe(cajon) + 0.08, sale / 2 + 0.1],
    [CASILLA * 0.9, FRENTE.alto * (cajon > 12 ? 4 : 1.5), sale * 0.8],
    'dato',
    { luz: 1, minimo: 3, ...SE_ADELANTA },
  );
}

/** Una tapa encima de la casilla de una dirección. Es más ancha que ella, para que se vea que la cierra. */
export function tapaDeLaCasilla(pieza: string, direccion: number, sale: number): Solido {
  const { armario, cajon, casilla } = sitioDe(direccion);
  return caja(
    'tapa',
    pieza,
    [
      xDe(armario) - FRENTE.ancho / 2 + (casilla + 0.5) * CASILLA,
      yDe(cajon) + FRENTE.alto * 0.8,
      sale / 2 + 0.15,
    ],
    [CASILLA * 2, 0.16, sale + 0.3],
    'cobre',
  );
}

/** Lo que mide el letrero que se pone al lado de un cajón, a qué altura van las cifras de la dirección y lo que mide una. */
const LETRERO = { alto: 4.3, tablillas: 2.2, echado: 40, cifra: 0.98, cuerpo: 1.2, prefijo: 1.9 } as const;
const ANCHO_DE_LA_DIRECCION = LETRERO.prefijo + 8 * LETRERO.cifra;

/** Qué cifras de una dirección se están mirando: ninguna, una de las tres primeras o las cinco que quedan. */
export type Miradas = (cual: number) => boolean;

/**
 * Un letrero delante de los armarios que quedan a la derecha de un cajón, o a la izquierda si no caben. Lleva la dirección,
 * con una tablilla para cada cifra, y debajo lo que se dice de ella.
 */
export function alLado(pieza: string, direccion: number, texto: string, miradas: Miradas): readonly Solido[] {
  const { armario, cajon, casilla } = sitioDe(direccion);
  const ancho = Math.max(ANCHO_DE_LA_DIRECCION, anchoDeLetra(texto, 1.1)) + 0.8;
  const lado = armario > 11 ? -1 : 1;
  // Cuanto más cerca de ese lado está la casilla, más se aparta, para no taparla.
  const deEseLado = lado === 1 ? casilla - 7 : 8 - casilla;
  const hueco = Math.min(0.2 + Math.max(deEseLado, 0) * 0.5, 3);
  const x = xDe(armario) + lado * (ARMARIO / 2 + ancho / 2 + hueco);
  const y = Math.max(Math.min(yDe(cajon) - 1.6, TECHO - 3.4), 5.2);
  const atras = (LETRERO.echado * Math.PI) / 180;
  // Entero por delante de los hilos que cuelgan de otros cajones, y por encima de lo que hay en la mesa.
  const [z, sube, hunde] = [5.1, Math.cos(atras), Math.sin(atras)];
  const primera = x - ANCHO_DE_LA_DIRECCION / 2 + LETRERO.prefijo + LETRERO.cifra / 2;
  const cifras = direccion.toString(16).toUpperCase().padStart(8, '0');
  /** Un punto del letrero, contado desde su canto de abajo. */
  const sobreEl = (desde: number, fuera: number): readonly [y: number, z: number] => [
    y + desde * sube + fuera * hunde,
    z - desde * hunde + fuera * sube,
  ];
  const tablilla = (id: string, enX: number, mide: number, pone: string, mirada: boolean): Solido => {
    const [enY, enZ] = sobreEl(LETRERO.tablillas, mirada ? 0.75 : 0.25);
    return dePie(id, pieza, [enX, enY, enZ], [mide, 1.95, 0.16], mirada ? 'dato' : 'papel', {
      renglones: [pone],
      cuerpo: LETRERO.cuerpo,
      echada: LETRERO.echado,
      luz: mirada ? 1 : 0,
    });
  };
  return [
    dePie('cartel', pieza, [x, y, z], [ancho, LETRERO.alto, 0.2], 'papel', {
      renglones: ['', texto],
      cuerpo: 1.1,
      echada: LETRERO.echado,
      tono: -0.15,
    }),
    tablilla(
      'cartel/0x',
      x - ANCHO_DE_LA_DIRECCION / 2 + LETRERO.prefijo / 2,
      LETRERO.prefijo - 0.08,
      '0x',
      false,
    ),
    ...Array.from(cifras, (cifra, i) =>
      tablilla(
        `cartel/cifra/${String(i)}`,
        primera + i * LETRERO.cifra,
        LETRERO.cifra - 0.08,
        cifra,
        miradas(i),
      ),
    ),
  ];
}

/** El mueble entero, con la cornisa de los armarios de los que se está hablando encendida. */
export const mueble = (encendidos: readonly number[]): readonly Solido[] =>
  REGIONES.flatMap((region) => armarios(region, encendidos));
