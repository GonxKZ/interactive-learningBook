/**
 * Las treinta y dos partículas, archivadas de cuatro maneras. Cada ficha es una línea de caché, y en los cuatro ficheros
 * hay las mismas: cambia lo que va escrito en cada una. El cobre son las posiciones, el oro, las velocidades, y lo gris, lo
 * de pintar. Las fichas que hay que sacar para tener la partícula 21 están levantadas.
 *
 * Delante de todo está ella sola, con sus dieciséis números.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, enCuesta, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Placa } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que se enciende, por el `id` del sólido o por el del grupo en el que está. */
export interface Estado {
  readonly luces: readonly string[];
}

export const REPOSO: Estado = { luces: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'de-una-a-otra': [
    { luces: ['suyos'] },
    { luces: ['juntas/21'] },
    { luces: ['calientes/21'] },
    { luces: ['columnas/21'] },
    { luces: ['bloques/21'] },
  ],
  'mover-todas': [
    { luces: ['juntas'] },
    { luces: ['juntas/pintar'] },
    { luces: ['calientes/mover'] },
    { luces: ['columnas/mover'] },
    { luces: ['columnas/posicion'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

/** Lo que ocupa a lo ancho un número de cuatro bytes. En una ficha caben dieciséis. */
const NUMERO = 0.55;
const FICHA = { ancho: 16 * NUMERO, alto: 2.3, grueso: 0.16 } as const;
const ECHADA = 28;
/** Lo que hay de una ficha a la siguiente, y lo que se deja de más entre dos arrays. */
const ENTRE = 0.4;
const HUECO = 0.7;
const ENTRE_FICHEROS = 11.1;
const MATERIAL = { posicion: 'cobre', velocidad: 'oro', pintar: 'aluminio' } as const satisfies Record<
  string,
  Material
>;
type Que = keyof typeof MATERIAL;

/** Un trozo de una ficha: qué lleva, desde qué número y cuántos. */
interface Trozo {
  readonly que: Que;
  readonly desde: number;
  readonly cuantos: number;
  /** Se repite tantas veces a lo ancho, cada cuatro números. */
  readonly veces?: number;
}

/** Unas cuantas fichas iguales, una detrás de otra. */
interface Fichas {
  readonly id: string;
  readonly pieza: string | ((trozo: Trozo) => string);
  readonly trozos: readonly Trozo[];
  readonly cuantas: number;
  /** Dónde está la primera, contando desde la de delante. */
  readonly z: number;
  /** Lo que sube, si hay que sacarla. */
  readonly sube?: number;
  readonly grupos: readonly string[];
  readonly mas?: Placa;
}

const angulo = (ECHADA * Math.PI) / 180;
/** Lo que se mueve algo al subir por su ficha. */
const subir = (cuanto: number): V3 => [0, cuanto * Math.cos(angulo), -cuanto * Math.sin(angulo)];

function lasFichas(estado: Estado, x: number, fichas: Fichas): readonly Solido[] {
  const { id, pieza, trozos, cuantas, z, sube = 0, grupos, mas = {} } = fichas;
  const [, arriba, atras] = subir(sube);
  return trozos.map((trozo): Solido => {
    const { que, desde, cuantos, veces = 1 } = trozo;
    const ancho = cuantos * NUMERO;
    const suyos = [...grupos, ...grupos.map((grupo) => `${grupo.split('/')[0] ?? ''}/${que}`)];
    const encendido = suyos.some((grupo) => estado.luces.includes(grupo));
    return {
      ...dePie(
        `${id}/${que}-${String(desde)}`,
        typeof pieza === 'string' ? pieza : pieza(trozo),
        [x - FICHA.ancho / 2 + desde * NUMERO + ancho / 2, arriba, z + atras],
        [ancho - 0.05, FICHA.alto, FICHA.grueso],
        MATERIAL[que],
        { echada: ECHADA, luz: encendido ? 1 : 0, ...mas },
      ),
      ...(cuantas * veces > 1 && {
        copias: { cuantas: [veces, 1, cuantas] as const, paso: [4 * NUMERO, 0, -ENTRE] as const },
      }),
    };
  });
}

/* ---- Los cuatro ficheros ---- */

const xDe = (cual: number): number => (cual - 1.5) * ENTRE_FICHEROS;
const LA_21 = { sube: 2, aparte: subir(1.2) } as const;

const DE_UNA: readonly Trozo[] = [
  { que: 'posicion', desde: 0, cuantos: 2 },
  { que: 'velocidad', desde: 2, cuantos: 2 },
  { que: 'pintar', desde: 4, cuantos: 12 },
];
const SOLO = (que: Que): readonly Trozo[] => [{ que, desde: 0, cuantos: 16 }];

/** Un rótulo en la cara de una ficha, por encima de lo que tapa la de delante. */
function rotulo(
  id: string,
  pieza: string,
  dice: string,
  [x, z, sube]: readonly [number, number, number],
  luz: number,
  ancho: number,
): Solido {
  const [, y, atras] = subir(sube + FICHA.alto - 1.35);
  // Un pelo por delante de la cara.
  const delante: V3 = [0, Math.sin(angulo) * 0.02, Math.cos(angulo) * 0.02];
  return dePie(
    id,
    pieza,
    [x, y + delante[1], z + atras + FICHA.grueso + delante[2]],
    [ancho, 1.25, 0.06],
    'papel',
    { renglones: [dice], cuerpo: 1.15, echada: ECHADA, luz, aparte: LA_21.aparte },
  );
}

/** Las veinticuatro de lo de pintar, cuando va aparte. Van al fondo. */
const lasDePintar = (estado: Estado, cual: string, x: number, z: number): readonly Solido[] =>
  lasFichas(estado, x, {
    ...{ id: `${cual}-pintar`, pieza: cual, trozos: SOLO('pintar'), cuantas: 24, z },
    ...{ grupos: [cual], mas: { aparte: [0, 0, -1.8] } },
  });

function lasJuntas(estado: Estado): readonly Solido[] {
  const x = xDe(0);
  const pieza = ({ que }: Trozo): string => (que === 'pintar' ? 'juntas/frio' : 'juntas/caliente');
  const luz = estado.luces.some((una) => una === 'juntas' || una === 'juntas/21') ? 1 : 0;
  const z = -21 * ENTRE;
  return [
    ...lasFichas(estado, x, {
      ...{ id: 'juntas-0', pieza, trozos: DE_UNA, cuantas: 21, z: 0, grupos: ['juntas'] },
    }),
    ...lasFichas(estado, x, {
      ...{ id: 'juntas-21', pieza, trozos: DE_UNA, cuantas: 1, z, sube: LA_21.sube },
      ...{ grupos: ['juntas', 'juntas/21'], mas: { aparte: LA_21.aparte } },
    }),
    ...lasFichas(estado, x, {
      ...{ id: 'juntas-22', pieza, trozos: DE_UNA, cuantas: 10, z: -22 * ENTRE, grupos: ['juntas'] },
    }),
    rotulo('rotulo-juntas', 'juntas/caliente', '21', [x - 6 * NUMERO, z, LA_21.sube], luz, 1.9),
  ];
}

/** Cuatro partículas por ficha: la 21 es la segunda de la sexta. */
function lasCalientes(estado: Estado): readonly Solido[] {
  const x = xDe(1);
  const pieza = 'calientes';
  const trozos: readonly Trozo[] = [
    { que: 'posicion', desde: 0, cuantos: 2, veces: 4 },
    { que: 'velocidad', desde: 2, cuantos: 2, veces: 4 },
  ];
  const grupos = ['calientes', 'calientes/mover'];
  const luz = estado.luces.some((una) => una.startsWith('calientes')) ? 1 : 0;
  const z = -5 * ENTRE;
  return [
    ...lasFichas(estado, x, { ...{ id: 'calientes-0', pieza, trozos, cuantas: 5, z: 0, grupos } }),
    ...lasFichas(estado, x, {
      ...{ id: 'calientes-5', pieza, trozos, cuantas: 1, z, sube: LA_21.sube },
      ...{ grupos: [...grupos, 'calientes/21'], mas: { aparte: LA_21.aparte } },
    }),
    ...lasFichas(estado, x, { ...{ id: 'calientes-6', pieza, trozos, cuantas: 2, z: -6 * ENTRE, grupos } }),
    ...[20, 21, 22, 23].map((una, lugar) =>
      rotulo(
        `rotulo-calientes-${String(una)}`,
        pieza,
        String(una),
        [x + (4 * lugar - 6) * NUMERO, z, LA_21.sube],
        una === 21 ? luz : 0,
        1.9,
      ),
    ),
    ...lasDePintar(estado, 'calientes', x, -8 * ENTRE - HUECO),
  ];
}

const CAMPOS = [
  { campo: 'x', que: 'posicion' },
  { campo: 'y', que: 'posicion' },
  { campo: 'vx', que: 'velocidad' },
  { campo: 'vy', que: 'velocidad' },
] as const;
/** La 21 es la sexta de su ficha. */
const LUGAR = 21 % 16;

/** Una ficha con dieciséis veces el mismo campo, levantada, con una marca en la de la 21. */
function deUnCampo(
  estado: Estado,
  fichero: 'columnas' | 'bloques',
  x: number,
  { pieza, cual, z }: { readonly pieza: string; readonly cual: number; readonly z: number },
): readonly Solido[] {
  const { campo, que } = CAMPOS[cual] ?? CAMPOS[0];
  // Las de atrás suben más, para que se vean todas.
  const sube = LA_21.sube - 0.6 + cual * 1.15;
  const grupos = [fichero, `${fichero}/mover`, `${fichero}/21`];
  const [ficha] = lasFichas(estado, x, {
    ...{ id: `${fichero}-${campo}-21`, pieza, trozos: SOLO(que), cuantas: 1, z, sube, grupos },
    mas: { aparte: LA_21.aparte },
  });
  const luz = ficha?.luz ?? 0;
  return [
    ...(ficha === undefined ? [] : [ficha]),
    rotulo(
      `marca-${fichero}-${campo}`,
      pieza,
      '',
      [x - FICHA.ancho / 2 + (LUGAR + 0.5) * NUMERO, z, sube],
      luz,
      NUMERO,
    ),
    rotulo(`rotulo-${fichero}-${campo}`, pieza, campo, [x + 4.4 * NUMERO, z, sube], luz, 1.9),
  ];
}

/** Un array por campo, de dos fichas. La 21 está siempre en la segunda. */
function lasColumnas(estado: Estado): readonly Solido[] {
  const x = xDe(2);
  const piezaDe = (campo: string): string =>
    campo === 'x' || campo === 'vx' ? `columnas/${campo}` : 'columnas';
  // Cada campo está en su array, y entre uno y otro puede haber cualquier cosa.
  const zDe = (cual: number): number => -cual * (2 * ENTRE + 1.1);
  return [
    ...CAMPOS.flatMap(({ campo, que }, cual) => [
      ...lasFichas(estado, x, {
        ...{ id: `columnas-${campo}-0`, pieza: piezaDe(campo), trozos: SOLO(que), cuantas: 1, z: zDe(cual) },
        grupos: ['columnas', 'columnas/mover'],
      }),
      ...deUnCampo(estado, 'columnas', x, { pieza: piezaDe(campo), cual, z: zDe(cual) - ENTRE }),
    ]),
    ...lasDePintar(estado, 'columnas', x, zDe(4)),
  ];
}

/** Dos bloques de cuatro fichas, una por campo. */
function losBloques(estado: Estado): readonly Solido[] {
  const x = xDe(3);
  const delSegundo = -4 * ENTRE - HUECO;
  return [
    ...CAMPOS.flatMap(({ campo, que }, cual) =>
      lasFichas(estado, x, {
        ...{ id: `bloques-${campo}-0`, pieza: 'bloques', trozos: SOLO(que), cuantas: 1, z: -cual * ENTRE },
        grupos: ['bloques', 'bloques/mover'],
      }),
    ),
    ...CAMPOS.flatMap((_, cual) =>
      deUnCampo(estado, 'bloques', x, { pieza: 'bloques/segundo', cual, z: delSegundo - cual * ENTRE }),
    ),
    ...lasDePintar(estado, 'bloques', x, delSegundo - 4 * ENTRE - HUECO),
  ];
}

/* ---- Lo de delante ---- */

const NOMBRES = [
  { pieza: 'juntas', renglones: ['enteras', 'AoS'], fondo: 14.6 },
  { pieza: 'calientes', renglones: ['lo de mover,', 'aparte'], fondo: 15.3 },
  { pieza: 'columnas', renglones: ['por campos', 'SoA'], fondo: 19 },
  { pieza: 'bloques', renglones: ['por bloques', 'AoSoA'], fondo: 16 },
] as const;

/** El cajón de cada fichero, con su nombre delante. */
const losCajones = (): readonly Solido[] =>
  NOMBRES.flatMap(({ pieza, renglones, fondo }, cual) => [
    caja(
      `cajon-${pieza}`,
      pieza,
      [xDe(cual), -0.25, 0.6 - fondo / 2],
      [FICHA.ancho + 0.6, 0.24, fondo],
      'carton',
      { tono: -0.1 },
    ),
    dePie(`nombre-${pieza}`, pieza, [xDe(cual), 0, 2.6], [FICHA.ancho + 0.6, 3.6, 0.3], 'papel', {
      ...{ renglones, cuerpo: 1.4, letra: 'interfaz', echada: 40 },
    }),
  ]);

/** La partícula 21, a lo grande: cuatro números para moverla y doce para pintarla. */
function laParticula(estado: Estado): readonly Solido[] {
  const [ancho, z] = [2.1, 7];
  const luz = estado.luces.includes('suyos') ? 1 : 0;
  const izquierda = -14.4;
  const trozo = (id: string, desde: number, mide: number, dice: string, material: Material): Solido =>
    enCuesta(
      caja(id, 'particula', [izquierda + desde + mide / 2, 0, z], [mide - 0.08, 0.4, 2.2], material, {
        luz: material === 'aluminio' ? 0 : luz,
        impresos: [letra(dice, 1.4, [0, 0], { letra: dice.length > 2 ? 'interfaz' : 'codigo' })],
      }),
    );
  return [
    trozo('nombre-de-la-21', 0, 9.4, 'partícula 21', 'papel'),
    ...CAMPOS.map(({ campo, que }, cual) =>
      trozo(`la-21-${campo}`, 9.7 + cual * ancho, ancho, campo, MATERIAL[que]),
    ),
    trozo('la-21-pintar', 9.7 + 4 * ancho, 11, 'y 12 de pintar', 'aluminio'),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...lasJuntas(estado),
  ...lasCalientes(estado),
  ...lasColumnas(estado),
  ...losBloques(estado),
  ...losCajones(),
  ...laParticula(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 38 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
