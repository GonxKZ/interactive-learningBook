/**
 * Las cuatro particiones van apiladas sobre lo que usan entre todas, y la de encima está abierta. Lo que se puede contar va
 * contado: doce fichas en el planificador, doce tarjetas en el cajón de los registros, 32 casillas en `R5` y, delante de
 * cada una, la unidad que hace su cuenta. La orden sale una vez y corre por delante de las 32.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** La instrucción que toca: multiplicar y sumar, o leer de la memoria global. */
  readonly orden: 'FFMA' | 'LDG';
  /** El warp que ha elegido el planificador, y los que esperan un dato. */
  readonly elige: number | null;
  readonly esperan: readonly number[];
  /** Los registros del warp 5 que se han sacado del cajón. */
  readonly leidos: readonly string[];
  /** Hasta dónde ha llegado la orden. */
  readonly llegaA: 'nadie' | 'cuentas' | 'carga';
  /** La lectura que sale del SM, y el dato que vuelve. */
  readonly viaje: 'ninguno' | 'pide' | 'sale' | 'vuelve';
  readonly luces: readonly string[];
}

/** Los que le tocan a la partición 1, si el reparto es el que se midió en Volta: 1, 5, 9… */
const WARPS = Array.from({ length: 12 }, (_, i) => 1 + 4 * i);
const EL_DE_LA_CUENTA = 5;
const OTRO = 17;
const ESPERAN = [9, 21, 25, 41];

export const REPOSO: Estado = {
  orden: 'FFMA',
  elige: null,
  esperan: ESPERAN,
  leidos: ['R5'],
  llegaA: 'nadie',
  viaje: 'ninguno',
  luces: [],
};
const ELEGIDO: Estado = { ...REPOSO, elige: EL_DE_LA_CUENTA };
const LEIDO: Estado = { ...ELEGIDO, leidos: ['R5', 'R0', 'R1'] };
const CARGA: Estado = { ...ELEGIDO, orden: 'LDG' };

export const estadoDelPaso = pasosDe<Estado>({
  'una-cuenta': [
    { ...REPOSO, luces: ['cache-l0'] },
    { ...ELEGIDO, luces: ['planificador'] },
    { ...LEIDO, luces: ['registros'] },
    { ...LEIDO, llegaA: 'cuentas', luces: ['despacho'] },
    { ...LEIDO, llegaA: 'cuentas', luces: ['fp32', 'fp32-int32'] },
    { ...REPOSO, elige: OTRO, luces: ['registro-de-un-warp'] },
  ],
  'una-carga': [
    { ...CARGA, luces: ['planificador'] },
    { ...CARGA, llegaA: 'carga', viaje: 'pide', luces: ['carga'] },
    { ...CARGA, llegaA: 'carga', viaje: 'sale', luces: ['l1'] },
    { ...REPOSO, elige: OTRO, esperan: [...ESPERAN, EL_DE_LA_CUENTA], luces: ['planificador'] },
    { ...REPOSO, elige: OTRO, viaje: 'vuelve', luces: ['registros'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Lo que va de un carril al siguiente, en los registros y en las unidades. */
const CARRIL = 0.74;
const CARRILES = 32;
const xDelCarril = (carril: number): number => (carril - (CARRILES - 1) / 2) * CARRIL;

const SUELO = 0.5;
const PISO = 2.1;
const BANDEJA = { ancho: 41, fondo: 13.4, grosor: 0.4, z: -1.7 } as const;
const altoDe = (piso: number): number => SUELO + 1.3 + piso * PISO;
/** Dónde se apoya lo de la partición abierta. */
const ALTO = altoDe(3) + BANDEJA.grosor;

const FILA = { arriba: -5.9, cajon: -2.2, leidos: 0.55, unidades: 2.6, nombres: 4.35 } as const;
const FICHA = { paso: 1.66, x: 2.2 } as const;
const DESPACHO = { x: 16.6, ancho: 6.6 } as const;
const L0 = { x: -14.9, ancho: 10.4 } as const;
const CABLE = { z: 3.55, x: 12.55 } as const;
/** Lo que sube cada bandeja al separarlas, contado desde la de abajo. Lo que lleva encima sube un poco más. */
const SUBE = 2.2;

const luzDe = ({ luces }: Estado, pieza: string, cuanta = 1): number => (luces.includes(pieza) ? cuanta : 0);
const SALE = { aparte: [0, 3 * SUBE + 1, 0], turno: 0 } as const;

/** Muchas iguales de lado a lado, con la primera en su sitio. */
const varias = (
  id: string,
  pieza: string,
  en: V3,
  mide: V3,
  cuantas: number,
  paso: number,
  material: Material,
  mas: Mas = {},
): Solido => ({
  ...caja(id, pieza, en, mide, material, mas),
  copias: { cuantas: [cuantas, 1, 1], paso: [paso, 1, 1] },
});

const nombre = (
  id: string,
  pieza: string,
  en: V3,
  mide: readonly [number, number],
  texto: string,
  cuerpo = 1,
): Solido =>
  caja(id, pieza, en, [mide[0], 0.12, mide[1]], 'papel', {
    ...SALE,
    impresos: [letra(texto, cuerpo, [0, 0], { letra: 'interfaz' })],
  });

/** Lo que hay dentro de las tres de abajo es lo mismo. Sin letra, porque solo asoma. */
function cerrada(cual: number, piso: number): readonly Solido[] {
  const y = altoDe(piso);
  const mas: Mas = { ejemplar: String(cual), aparte: [0, piso * SUBE, 0], turno: 0.6 };
  const suelo = y + BANDEJA.grosor;
  return [
    ...bandejaDe(cual, y, piso),
    caja(`${String(cual)}/registros`, 'particion', [0, suelo, FILA.cajon], [24.6, 1, 3.6], 'aluminio', mas),
    caja(`${String(cual)}/l0`, 'particion', [L0.x, suelo, FILA.arriba], [L0.ancho, 0.5, 2.6], 'resina', mas),
    varias(
      `${String(cual)}/fichas`,
      'particion',
      [FICHA.x - 5.5 * FICHA.paso, suelo, FILA.arriba],
      [1.4, 0.7, 1.5],
      12,
      FICHA.paso,
      'papel',
      mas,
    ),
    varias(
      `${String(cual)}/unidades`,
      'particion',
      [xDelCarril(0), suelo, FILA.unidades],
      [0.58, 0.9, 1.4],
      CARRILES,
      CARRIL,
      'cobre',
      mas,
    ),
    varias(
      `${String(cual)}/carga`,
      'particion',
      [-18.6, suelo, FILA.unidades],
      [1.2, 0.9, 1.4],
      4,
      1.5,
      'laca',
      mas,
    ),
    caja(
      `${String(cual)}/tensor`,
      'particion',
      [15.4, suelo, FILA.unidades - 0.3],
      [3.6, 0.9, 2.6],
      'oro',
      mas,
    ),
  ];
}

/** La bandeja de una partición, con su número en el canto. */
function bandejaDe(cual: number, y: number, piso: number): readonly Solido[] {
  const mas: Mas = { ejemplar: String(cual), aparte: [0, piso * SUBE, 0], turno: 0.6 };
  const { ancho, fondo, grosor, z } = BANDEJA;
  return [
    caja(`${String(cual)}/bandeja`, 'particion', [0, y, z], [ancho, grosor, fondo], 'ceramica', mas),
    caja(
      `${String(cual)}/numero`,
      'particion',
      [-ancho / 2 + 4.3, y - 0.12, z + fondo / 2 + 0.5],
      [8.6, 0.12, 1.35],
      'papel',
      {
        ...mas,
        giro: [50, 0, 0],
        // Deja sitio a la izquierda para el hilo que baja a la L1.
        impresos: [letra(`partición ${String(cual)}`, 1.1, [0.75, 0], { letra: 'interfaz' })],
      },
    ),
  ];
}

function cacheL0(estado: Estado): readonly Solido[] {
  const pieza = 'cache-l0';
  const toca = estado.orden === 'FFMA' ? 0 : 1;
  return [
    caja('l0', pieza, [L0.x, ALTO, FILA.arriba], [L0.ancho, 0.3, 3], 'resina', SALE),
    ...['FFMA', 'LDG', 'IADD3'].map((texto, i) =>
      tarjeta(
        `l0/${texto}`,
        pieza,
        [L0.x + (i - 1) * 3.35, ALTO + 0.3, FILA.arriba + (i === toca ? 0.35 : 0)],
        { renglones: [texto], cuerpo: 0.95, ancho: 3.2, fondo: 1.7, grosor: i === toca ? 0.6 : 0.25 },
        { ...SALE, luz: i === toca ? luzDe(estado, pieza) : 0, tono: i === toca ? 0 : -0.15 },
      ),
    ),
  ];
}

const xDeLaFicha = (warp: number): number => FICHA.x + (WARPS.indexOf(warp) - 5.5) * FICHA.paso;

/** Doce fichas. Las que esperan un dato están hundidas, y encima de la elegida se pone el dedo. */
function planificador(estado: Estado): readonly Solido[] {
  const pieza = 'planificador';
  const { elige, esperan } = estado;
  const x = elige === null ? FICHA.x - 6.6 * FICHA.paso : xDeLaFicha(elige);
  return [
    caja('fichas/base', pieza, [FICHA.x, ALTO, FILA.arriba], [12 * FICHA.paso + 2, 0.2, 3], 'aluminio', SALE),
    ...WARPS.map((warp) =>
      caja(
        `fichas/${String(warp)}`,
        pieza,
        [xDeLaFicha(warp), ALTO + 0.2, FILA.arriba + 0.4],
        [1.5, esperan.includes(warp) ? 0.25 : warp === elige ? 1.1 : 0.62, 1.8],
        'papel',
        {
          ...SALE,
          luz: warp === elige ? luzDe(estado, pieza) : 0,
          tono: esperan.includes(warp) ? -0.45 : 0,
          impresos: [letra(String(warp), 0.98)],
        },
      ),
    ),
    {
      id: 'fichas/dedo',
      pieza,
      forma: 'cilindro',
      en: [x, ALTO + (elige === null ? 0.2 : 1.3), FILA.arriba - 0.95],
      mide: [0.7, elige === null ? 0.7 : 0.5, 0.7],
      material: 'oro',
      luz: luzDe(estado, pieza),
      ...SALE,
    },
  ];
}

/** La tarjeta con la orden y el cable que pasa por delante de los 32 carriles, con una punta para cada unidad. */
function despacho(estado: Estado): readonly Solido[] {
  const pieza = 'despacho';
  const { orden, elige, llegaA } = estado;
  const sale = llegaA === 'nadie' ? 0 : 1;
  const luz = { ...SALE, luz: sale };
  const final = llegaA === 'carga' ? -19 : xDelCarril(0) - 0.17;
  const nace = FILA.arriba + 2.5;
  const y = ALTO + 0.02;
  return [
    caja(
      'despacho',
      pieza,
      [DESPACHO.x, ALTO, FILA.arriba + 0.5],
      [DESPACHO.ancho, 0.3, 4],
      'aluminio',
      SALE,
    ),
    tarjeta(
      'despacho/orden',
      pieza,
      [DESPACHO.x, ALTO + 0.3, FILA.arriba + 0.5],
      {
        renglones: elige === null ? ['···'] : [orden, `warp ${String(elige)}`],
        cuerpo: 1.15,
        ancho: 5.8,
        fondo: 3.2,
      },
      { ...SALE, luz: luzDe(estado, pieza) },
    ),
    caja('cable/sale', pieza, [(CABLE.x + 13.5) / 2, y, nace - 0.6], [1.3, 0.22, 0.34], 'cobre', luz),
    caja(
      'cable/baja',
      pieza,
      [CABLE.x, y, (nace - 0.77 + CABLE.z) / 2],
      [0.34, 0.22, CABLE.z - nace + 1.11],
      'cobre',
      luz,
    ),
    caja(
      'cable/pasa',
      pieza,
      [(CABLE.x + final) / 2, y, CABLE.z],
      [CABLE.x - final, 0.22, 0.34],
      'cobre',
      luz,
    ),
  ];
}

/** Una fila de 32 casillas, una por carril, y su nombre a la izquierda. */
function fila(id: string, cual: string, en: V3, luz: number): readonly Solido[] {
  const pieza = cual === 'R5' ? 'registro-de-un-warp' : 'registros';
  const [, y, z] = en;
  return [
    varias(
      `${id}/casillas`,
      pieza,
      [xDelCarril(0), y, z],
      [CARRIL - 0.1, 0.3, 0.62],
      CARRILES,
      CARRIL,
      'papel',
      {
        ...SALE,
        luz,
      },
    ),
    caja(`${id}/nombre`, pieza, [xDelCarril(0) - 1.6, y, z], [2, 0.3, 1.1], 'papel', {
      ...SALE,
      luz,
      impresos: [letra(cual, 1)],
    }),
  ];
}

function registros(estado: Estado): readonly Solido[] {
  const pieza = 'registros';
  const { leidos, viaje } = estado;
  const luz = luzDe(estado, pieza);
  const suya = leidos.length > 1 || viaje === 'vuelve';
  return [
    caja('cajon', pieza, [0, ALTO, FILA.cajon], [24.8, 0.5, 3.7], 'aluminio', SALE),
    // Doce tarjetas, una por warp. La del que se lee se levanta.
    ...WARPS.map((warp, i) => {
      const esta = warp === EL_DE_LA_CUENTA && suya;
      return caja(
        `cajon/${String(warp)}`,
        pieza,
        [0, ALTO + 0.5, FILA.cajon + (i - 5.5) * 0.28],
        [23.7, esta ? 1.25 : 0.75, 0.13],
        'papel',
        { ...SALE, luz: esta ? luz : 0, tono: i % 2 === 0 ? 0 : -0.2 },
      );
    }),
    nombre('cajon/nombre', pieza, [-17, ALTO, FILA.cajon], [6.6, 1.7], 'registros', 1.1),
    ...['R5', 'R0', 'R1'].flatMap((cual, i) => {
      const fuera = leidos.includes(cual);
      const en: V3 = [0, ALTO + i * 1.05, FILA.leidos - i * 1.05];
      const suLuz = cual === 'R5' ? luzDe(estado, 'registro-de-un-warp') : 0;
      return fuera ? fila(`leido/${cual}`, cual, en, Math.max(luz, suLuz)) : [];
    }),
  ];
}

function unidades(estado: Estado): readonly Solido[] {
  const mitad = CARRILES / 2;
  const grupo = (id: string, pieza: string, desde: number, texto: string, material: Material) => [
    varias(id, pieza, [xDelCarril(desde), ALTO, FILA.unidades], [0.58, 0.9, 1.4], mitad, CARRIL, material, {
      ...SALE,
      luz: luzDe(estado, pieza),
    }),
    nombre(
      `${id}/nombre`,
      pieza,
      [xDelCarril(desde + (mitad - 1) / 2), ALTO, FILA.nombres],
      [mitad * CARRIL - 0.3, 1.2],
      texto,
      0.95,
    ),
  ];
  return [
    ...grupo('fp32', 'fp32', 0, '16 de FP32', 'cobre'),
    ...grupo('fp32-int32', 'fp32-int32', mitad, '16 de FP32 o INT32', 'estaño'),
    varias('carga', 'carga', [-18.6, ALTO, FILA.unidades], [1.2, 0.9, 1.4], 4, 1.5, 'laca', {
      ...SALE,
      luz: luzDe(estado, 'carga'),
    }),
    nombre('carga/nombre', 'carga', [-16.4, ALTO, FILA.nombres], [6, 1.2], 'carga', 0.95),
    // Cuatro por cuatro: una matriz pequeña de una vez.
    caja('tensor', 'tensor-core', [15.2, ALTO, FILA.unidades - 0.35], [3.4, 0.5, 2.1], 'oro', SALE),
    {
      ...varias(
        'tensor/celdas',
        'tensor-core',
        [14, ALTO + 0.5, FILA.unidades - 1],
        [0.62, 0.35, 0.34],
        4,
        0.8,
        'cobre',
        SALE,
      ),
      copias: { cuantas: [4, 1, 4], paso: [0.8, 1, 0.45] },
    },
    nombre('tensor/nombre', 'tensor-core', [15.2, ALTO, FILA.nombres], [4, 1.2], 'Tensor', 0.95),
    {
      id: 'sfu',
      pieza: 'sfu',
      forma: 'cilindro',
      en: [18.9, ALTO, FILA.unidades - 0.35],
      mide: [2, 1, 2],
      material: 'vidrio',
      ...SALE,
    },
    nombre('sfu/nombre', 'sfu', [18.9, ALTO, FILA.nombres], [2.6, 1.2], 'SFU', 0.95),
  ];
}

const DELANTE = BANDEJA.z + BANDEJA.fondo / 2 + 2.7;

/** Lo que es de las cuatro: la losa de abajo, que asoma por delante. */
function deTodas(estado: Estado): readonly Solido[] {
  const { viaje } = estado;
  const sale: V3 = [0, SUELO + 0.8, DELANTE + 1.3];
  const fuera: V3 = [0, 0.1, DELANTE + 4];
  return [
    caja('sm', null, [0, 0, 0.5], [BANDEJA.ancho + 1.4, SUELO, 19.1], 'silicio', { tono: -0.2 }),
    caja('l1', 'l1', [-8.2, SUELO, DELANTE], [24, 0.8, 3.2], 'laca', {
      luz: luzDe(estado, 'l1'),
      impresos: [letra('L1 y compartida · 128 KB', 1.25, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
    }),
    varias('texturas', 'texturas', [6.3, SUELO, DELANTE], [1.5, 0.8, 3], 4, 1.75, 'aluminio'),
    caja('rt', 'rt-core', [17.4, SUELO, DELANTE], [6, 0.8, 3.2], 'tungsteno', {
      impresos: [letra('RT Core', 1.15, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
    }),
    ...flecha(
      'viaje/pide',
      'carga',
      // Cae por el borde, donde no hay letra.
      [-18.9, ALTO + 0.95, FILA.unidades + 0.4],
      [-19.7, SUELO + 0.9, DELANTE - 0.6],
      {
        arco: 4.2,
        radio: 0.13,
        tendida: viaje === 'sale',
      },
    ),
    ...flecha('viaje/sale', 'l1', sale, fuera, { arco: 0.8, radio: 0.16, tendida: viaje === 'sale' }),
    ...flecha('viaje/vuelve', 'registros', fuera, [0, ALTO + 0.4, FILA.leidos + 0.35], {
      arco: 4.2,
      radio: 0.16,
      tendida: viaje === 'vuelve',
    }),
    // Los resultados vuelven a la fila de la que salieron los datos.
    ...[0, 1, 2, 3].flatMap((cual) =>
      flecha(
        `vuelta/${String(cual)}`,
        'registro-de-un-warp',
        [xDelCarril(8 * cual + 3.5), ALTO + 0.95, FILA.unidades],
        [xDelCarril(8 * cual + 3.5), ALTO + 0.35, FILA.leidos],
        { arco: 1, radio: 0.12, tendida: estado.luces.includes('registro-de-un-warp') },
        SALE,
      ),
    ),
    ...(viaje === 'pide' ? direcciones() : []),
  ];
}

/** Salen de `R5` por delante de su letrero, ocho para cada una de las cuatro unidades de carga. */
function direcciones(): readonly Solido[] {
  const [y, z] = [ALTO + 0.02, FILA.leidos + 1] as const;
  const [primera, ultima] = [-18.6, xDelCarril(27.5)] as const;
  const mas: Mas = { ...SALE, luz: 1 };
  return [
    caja(
      'direcciones/pasan',
      'carga',
      [(primera + ultima) / 2, y, z],
      [ultima - primera + 0.3, 0.2, 0.3],
      'cobre',
      mas,
    ),
    varias(
      'direcciones/salen',
      'carga',
      [xDelCarril(3.5), y, z - 0.42],
      [0.3, 0.2, 0.55],
      4,
      8 * CARRIL,
      'cobre',
      mas,
    ),
    varias('direcciones/entran', 'carga', [primera, y, z + 0.32], [0.3, 0.2, 0.4], 4, 1.5, 'cobre', mas),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...deTodas(estado),
  ...cerrada(3, 0),
  ...cerrada(2, 1),
  ...cerrada(0, 2),
  ...bandejaDe(1, altoDe(3), 3),
  ...cacheL0(estado),
  ...planificador(estado),
  ...despacho(estado),
  ...registros(estado),
  ...unidades(estado),
];

const MIRAR = { grados: -16, altura: 46, metros: 1e-4 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
