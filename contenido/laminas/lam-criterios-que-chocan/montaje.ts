/**
 * Una columna por criterio. Detrás van los cinco de Hoare, y delante, los que echaron en falta otros. Cada una lleva
 * encima una tarjeta con lo que pide y, al contar un caso, con lo que ha ganado o perdido. Los que chocan están unidos
 * por una barra, así que se ve cuál baja cuando sube el otro. La altura solo dice si se eligió o se perdió. Cuánto pesa
 * cada uno no se puede dibujar.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enFila, flecha, flechaConCodos, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { estadoDelPaso as delCaso, LO_QUE_PIDE, REPOSO } from './casos.ts';
import type { Ayuda, Choque, Criterio, Estado } from './casos.ts';

export { REPOSO };
export const estadoDelPaso = delCaso satisfies EstadoDelPaso<Estado>;

interface Columna {
  readonly id: Criterio;
  readonly dice: readonly string[];
}
/** En este orden no se cruza ninguna barra, y dos que chocan nunca están a más de columna y media. */
const HOARE: readonly Columna[] = [
  { id: 'hoare/sencillez', dice: ['sencillez'] },
  { id: 'hoare/traduccion', dice: ['traducción', 'rápida'] },
  { id: 'hoare/codigo', dice: ['código', 'eficiente'] },
  { id: 'hoare/seguridad', dice: ['seguridad'] },
  { id: 'hoare/legibilidad', dice: ['legibilidad'] },
];
const DESPUES: readonly Columna[] = [
  { id: 'despues/ortogonalidad', dice: ['ortogonalidad'] },
  { id: 'despues/por-dentro', dice: ['sencillez', 'por dentro'] },
  { id: 'despues/crecer', dice: ['que pueda', 'crecer'] },
  { id: 'despues/salida', dice: ['que tenga', 'una salida'] },
  { id: 'despues/comodidad', dice: ['comodidad'] },
];

const CLARO = 0.35;
const SUELO = 0.4;
/** La letra más grande que cabe en una columna, con un tope para que no baile de una a otra. */
const CUERPO = 2;

/* — Las columnas —————————————————————————————————————————————————————————————————— */

const ANCHO = 9.8;
const FONDO = 10;
const PASO = ANCHO + 1.3;
const DETRAS = -7.8;
const DELANTE = 8.1;
const ALTO = { sube: 3.4, igual: 1.7, baja: 0.35 } as const;

/** Las dos filas van corridas media columna: así, dos que chocan están cerca y caben juntas en la pantalla de un teléfono. */
const CORRE = { detras: PASO / 4, delante: -PASO / 4 } as const;
const EQUIS = enFila(HOARE.length, PASO).map(([x]) => x);
const enSuFila = (
  fila: readonly Columna[],
  corre: number,
  z: number,
): readonly (readonly [string, readonly [number, number]])[] =>
  fila.map(({ id }, i) => [id, [(EQUIS[i] ?? 0) + corre, z]]);
const SITIO = new Map([
  ...enSuFila(HOARE, CORRE.detras, DETRAS),
  ...enSuFila(DESPUES, CORRE.delante, DELANTE),
]);
const sitioDe = (cual: Criterio): readonly [x: number, z: number] => SITIO.get(cual) ?? [0, 0];

const altoDe = (cual: Criterio, { sube = {}, baja = {} }: Estado): number => {
  if (cual in sube) return ALTO.sube;
  return cual in baja ? ALTO.baja : ALTO.igual;
};

/** Las barras se apartan con las columnas en las que se apoyan. */
const JUNTAS: Mas = { aparte: [0, 1.4, 0], turno: 0.2 };

/** El nombre arriba y la tarjeta debajo, cada uno siempre en su sitio. */
const EL_NOMBRE = -2.5;
const LA_TARJETA = 2.3;
/** Lo que ocupa cada letra de ancho, en cuerpos. */
const AVANCE = 0.42;

const enRenglones = (dice: readonly string[], z: number): readonly Impreso[] => {
  const cuerpo = Math.min(CUERPO, (ANCHO - 1) / (AVANCE * Math.max(...dice.map((uno) => uno.length))));
  return dice.map((texto, i) => letra(texto, cuerpo, [0, z + (i - (dice.length - 1) / 2) * 2.15]));
};

const columnas = (estado: Estado): readonly Solido[] =>
  [...HOARE, ...DESPUES].flatMap(({ id, dice }) => {
    const [x, z] = sitioDe(id);
    const alto = altoDe(id, estado);
    const suya = estado.sube?.[id] ?? estado.baja?.[id] ?? estado.igual?.[id];
    return [
      caja(id, id, [x, SUELO, z], [ANCHO, alto, FONDO], 'papel', {
        ...JUNTAS,
        luz: estado.mira === id ? 1 : 0,
        impresos: enRenglones(dice, EL_NOMBRE),
      }),
      caja(`${id}/tarjeta`, id, [x, SUELO + alto, z + LA_TARJETA], [ANCHO - 0.5, 0.12, 4.7], 'papel', {
        ...JUNTAS,
        turno: 0.3,
        // Las de un caso se distinguen de las que solo dicen qué pide cada uno.
        luz: suya === undefined ? 0 : 0.45,
        tono: suya === undefined ? CLARO : 0,
        impresos: enRenglones(suya ?? LO_QUE_PIDE[id], 0),
      }),
    ];
  });

/** El otro con el que se compara está encima de un tapete, que es del criterio del paso: así caben los dos en el marco. */
function tapete({ mira, con }: Estado): readonly Solido[] {
  if (mira === null || con === undefined) return [];
  const [x, z] = sitioDe(con);
  return [
    caja('tapete', mira, [x, SUELO, z], [ANCHO + 0.9, 0.08, FONDO + 0.9], 'papel', { ...JUNTAS, luz: 0.45 }),
  ];
}

/* — Las dos mesas ————————————————————————————————————————————————————————————————— */

const LARGO = PASO * (HOARE.length - 1) + ANCHO + 1;
const ROTULO = 2.2;
const DEL_ROTULO = 1.9;
const deAncho = (rotulo: string): number => rotulo.length * DEL_ROTULO * 0.45 + 1;
const mesa = (
  id: string,
  rotulo: string,
  [x, z]: readonly [number, number],
  [rotuloX, rotuloZ]: readonly [number, number],
): readonly Solido[] => {
  const desde = Math.min(z - FONDO / 2, rotuloZ - ROTULO / 2) - 0.5;
  const hasta = Math.max(z + FONDO / 2, rotuloZ + ROTULO / 2) + 0.5;
  return [
    caja(`mesa-${id}`, id, [x, 0, (desde + hasta) / 2], [LARGO, SUELO, hasta - desde], 'carton'),
    caja(`rotulo-${id}`, id, [rotuloX, SUELO, rotuloZ], [deAncho(rotulo), 0.1, ROTULO], 'carton', {
      tono: CLARO,
      impresos: [letra(rotulo, DEL_ROTULO)],
    }),
  ];
};
const mesas: readonly Solido[] = [
  // Tan atrás que no lo tapen la columna de delante cuando sube ni la flecha que pasa por detrás de ella.
  ...mesa(
    'hoare',
    'los de Hoare',
    [CORRE.detras, DETRAS],
    [CORRE.detras, DETRAS - FONDO / 2 - 4.8 - ROTULO / 2],
  ),
  ...mesa(
    'despues',
    'los que pidieron otros',
    [CORRE.delante, DELANTE],
    [CORRE.delante, DELANTE + FONDO / 2 + 0.4 + ROTULO / 2],
  ),
];

/* — Las barras y las flechas —————————————————————————————————————————————————————— */

interface Barra {
  readonly id: Choque;
  readonly entre: readonly [Criterio, Criterio];
  /** Dónde se apoya en cada una, desde el centro de la columna. */
  readonly dx: readonly [number, number];
  readonly alLado?: boolean;
}
const BARRAS: readonly Barra[] = [
  { id: 'sencillez-ortogonalidad', entre: ['hoare/sencillez', 'despues/ortogonalidad'], dx: [-2.4, -2.4] },
  { id: 'sencillez-por-dentro', entre: ['hoare/sencillez', 'despues/por-dentro'], dx: [0.4, 0] },
  { id: 'sencillez-crecer', entre: ['hoare/sencillez', 'despues/crecer'], dx: [3.2, -2.8] },
  { id: 'seguridad-crecer', entre: ['hoare/seguridad', 'despues/crecer'], dx: [-2.4, 0.4] },
  { id: 'seguridad-salida', entre: ['hoare/seguridad', 'despues/salida'], dx: [0.4, 0] },
  { id: 'seguridad-comodidad', entre: ['hoare/seguridad', 'despues/comodidad'], dx: [3.2, -2.8] },
  { id: 'legibilidad-comodidad', entre: ['hoare/legibilidad', 'despues/comodidad'], dx: [1, 1] },
  {
    id: 'seguridad-codigo',
    entre: ['hoare/seguridad', 'hoare/codigo'],
    dx: [-ANCHO / 2, ANCHO / 2],
    alLado: true,
  },
  {
    id: 'traduccion-codigo',
    entre: ['hoare/traduccion', 'hoare/codigo'],
    dx: [ANCHO / 2, -ANCHO / 2],
    alLado: true,
  },
];

function barras(estado: Estado): readonly Solido[] {
  return BARRAS.flatMap(({ id, entre: [una, otra], dx, alLado = false }) => {
    const punta = (cual: Criterio, corre: number, haciaDelante: boolean): V3 => {
      const [x, z] = sitioDe(cual);
      const borde = haciaDelante ? FONDO / 2 : -FONDO / 2;
      return [x + corre, SUELO + altoDe(cual, estado) - 0.18, alLado ? z + 0.9 : z + borde];
    };
    const de = punta(una, dx[0], true);
    const a = punta(otra, dx[1], false);
    const seCuenta = estado.choque === id;
    const comun = {
      // La del choque que se cuenta es del criterio del paso, para que se vean los dos.
      ...(seCuenta && estado.mira !== null && { pieza: estado.mira }),
      material: 'cobre',
      luz: seCuenta ? 1 : 0,
      ...JUNTAS,
    } as const;
    return [
      { ...comun, id, forma: 'hilo', en: de, hasta: a, radio: 0.13 },
      ...[de, a].map(([x, y, z], i): Solido => ({
        ...comun,
        id: `${id}/${String(i)}`,
        forma: 'esfera',
        en: [x, y - 0.27, z],
        mide: [0.54, 0.54, 0.54],
      })),
    ];
  });
}

/** Quién ayuda a quién. Solo se tienden al contarlo, y salen de la columna que ayuda. */
const AYUDAS: readonly (readonly [Ayuda, de: Criterio, a: Criterio])[] = [
  ['sencillez-traduccion', 'hoare/sencillez', 'hoare/traduccion'],
  ['traduccion-seguridad', 'hoare/traduccion', 'hoare/seguridad'],
  ['codigo-seguridad', 'hoare/codigo', 'hoare/seguridad'],
];
const flechas = (estado: Estado): readonly Solido[] =>
  AYUDAS.flatMap(([id, de, a]) => {
    if (estado.ayudas?.includes(id) !== true) return [];
    const [deX, fila] = sitioDe(de);
    const [aX] = sitioDe(a);
    const alBorde = Math.sign(aX - deX) * (ANCHO / 2 - 0.5);
    const z = fila - FONDO / 2 + 0.7;
    const sale: V3 = [deX + alBorde, SUELO + altoDe(de, estado), z];
    const alto = SUELO + altoDe(a, estado) + 0.1;
    const mas = { luz: 1, ...JUNTAS };
    const alLado = Math.abs(aX - deX) < 1.5 * PASO;
    if (alLado)
      return flecha(`ayuda-${id}`, null, sale, [aX - alBorde, alto, z], { arco: 1, radio: 0.13 }, mas);
    // La que salta una columna la rodea por detrás, y así ni ella ni su sombra le pisan el nombre.
    const llega = aX - 0.6 * alBorde;
    const porDetras = z - 1.4;
    return flechaConCodos(
      `ayuda-${id}`,
      null,
      [sale, [sale[0], alto, porDetras], [llega, alto, porDetras], [llega, alto, z]],
      { radio: 0.13 },
      mas,
    );
  });

const solidos = (estado: Estado): readonly Solido[] => [
  ...mesas,
  ...tapete(estado),
  ...columnas(estado),
  ...barras(estado),
  ...flechas(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 54 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
