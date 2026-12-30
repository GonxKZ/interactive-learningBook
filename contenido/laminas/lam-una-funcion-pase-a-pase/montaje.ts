/**
 * La función después de cada pase, una hoja por pase y todas con los mismos renglones. La línea que se quita deja su hueco,
 * así que en cada hoja se ve lo que falta y lo que queda. Delante de cada hoja está lo que ha quitado su pase, y detrás,
 * un montón de fichas con lo que cuesta ejecutarla.
 *
 * Solo se lee lo que cambia. Lo demás es una raya con el largo de su línea.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { BLOQUES, cuantas, EJECUTADAS, EN_EL_BUCLE, lasQueQuita, loQuePone, MOMENTOS } from './lineas.ts';
import type { Fila, Momento } from './lineas.ts';

export interface Estado {
  /** Los pases que ya se han hecho. Las hojas de los demás están en blanco. */
  readonly hechos: number;
  /** Lo que se enciende, por su `id`. */
  readonly luces: readonly string[];
}

export const REPOSO: Estado = { hechos: MOMENTOS.length - 1, luces: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'el-si-que-sobra': [
    { hechos: 0, luces: ['antes/compara'] },
    { hechos: 1, luces: ['quita/compara', 'quita/diez', 'quita/salta-diez'] },
    { hechos: 1, luces: ['constantes/mas-extra'] },
    { hechos: 2, luces: ['quita/mas-extra'] },
  ],
  'la-division-repetida': [
    { hechos: 0, luces: ['antes/mitad', 'antes/otra-mitad'] },
    { hechos: 2, luces: ['quita/otra-mitad'] },
    { hechos: 3, luces: ['bucles/mitad-fuera', 'sale-del-bucle'] },
    { hechos: 3, luces: ['bucles/producto'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Las líneas que se leen en cada hoja, y de qué pieza son. */
const SE_LEEN: Readonly<Partial<Record<Momento, Readonly<Record<string, string>>>>> = {
  antes: {
    compara: 'antes/si',
    mitad: 'antes/mitades',
    'otra-mitad': 'antes/mitades',
    resto: 'antes/critico',
    critico: 'antes/critico',
  },
  constantes: { 'mas-extra': 'constantes/cero' },
  bucles: { 'mitad-fuera': 'bucles/mitad', producto: 'bucles/producto' },
};
const CON_LETRA = new Set(Object.values(SE_LEEN).flatMap((suyas) => Object.keys(suyas)));

/** De una hoja a la siguiente, y lo que mide cada una. */
const PASO = 11.2;
const ANCHO = 10.3;
const HOJA = 0.25;
const CUERPO = 0.55;
/** Lo que ocupa una línea que se lee, una que no, y lo que se deja entre dos bloques. */
const RENGLON = { letra: 0.92, raya: 0.36, bloque: 0.3, margen: 0.35 } as const;
const DETRAS = -11.4;

/** Dónde va cada línea. Es el mismo sitio en las seis hojas. */
const { SITIOS, DELANTE } = (() => {
  const sitios = new Map<string, number>();
  let z = DETRAS + RENGLON.margen;
  for (const bloque of BLOQUES) {
    for (const { id } of bloque) {
      const alto = CON_LETRA.has(id) ? RENGLON.letra : RENGLON.raya;
      sitios.set(id, z + alto / 2);
      z += alto;
    }
    z += RENGLON.bloque;
  }
  return { SITIOS: sitios, DELANTE: z - RENGLON.bloque + RENGLON.margen };
})();
const zDe = (id: string): number => SITIOS.get(id) ?? 0;
const xDe = (momento: number): number => (momento - (MOMENTOS.length - 1) / 2) * PASO;
/** Donde empiezan las bandejas de lo que se quita. */
const BANDEJAS = DELANTE + 1.7;

const SUBE: Mas = { aparte: [0, 0.9, 0.7], turno: 0.3 };

/** Lo que se escribe de una línea: sin lo que recoge una φ y sin la línea de L a la que apunta un fallo. */
const enCorto = (texto: string): string => texto.replace(/phi .*$/u, 'phi …').replace(/ @\d+$/u, '');

interface Contexto {
  readonly hechos: number;
  readonly luz: (id: string) => number;
}

/** Una línea que se lee: una tira de papel con su texto. */
const tira = (id: string, pieza: string, texto: string, en: V3, luz: number): Solido =>
  caja(id, pieza, en, [ANCHO - 0.4, 0.25, RENGLON.letra - 0.14], 'papel', {
    ...SUBE,
    luz,
    impresos: [letra(enCorto(texto), CUERPO)],
  });

function hoja(momento: number, cual: Momento, { hechos, luz }: Contexto): readonly Solido[] {
  const x = xDe(momento);
  const papel = caja(
    `hoja-${cual}`,
    cual,
    [x, 0, (DETRAS + DELANTE) / 2],
    [ANCHO, HOJA, DELANTE - DETRAS],
    'papel',
  );
  if (momento > hechos) return [papel];
  const encima = HOJA;
  const delBucle = EN_EL_BUCLE.flatMap((bloque) => BLOQUES[bloque] ?? []).map(({ id }) => zDe(id));
  const [primera, ultima] = [Math.min(...delBucle) - 0.35, Math.max(...delBucle) + 0.35];
  const linea = (fila: Fila): readonly Solido[] => {
    const texto = loQuePone(fila, momento);
    if (texto === null) return [];
    const z = zDe(fila.id);
    const pieza = SE_LEEN[cual]?.[fila.id];
    const id = `${cual}/${fila.id}`;
    if (pieza !== undefined) return [tira(id, pieza, texto, [x, encima, z], luz(id))];
    const largo = texto.length * 0.138;
    return [
      caja(id, cual, [x - ANCHO / 2 + 0.55 + largo / 2, encima, z], [largo, 0.12, 0.2], 'carton', {
        tono: -0.45,
      }),
    ];
  };
  return [
    papel,
    caja(
      `bucle-${cual}`,
      cual,
      [x, encima, (primera + ultima) / 2],
      [ANCHO - 0.3, 0.04, ultima - primera],
      'carton',
      { tono: 0.45 },
    ),
    // A la derecha de las dos líneas que dan la vuelta. No es de la pieza, porque la cámara se iría a leerlo.
    caja(
      `en-cada-${cual}`,
      null,
      [x + 2.55, encima + 0.04, (zDe('menor') + zDe('sigue')) / 2],
      [4.9, 0.01, 0.7],
      'carton',
      { tono: 0.45, impresos: [letra('en cada golpe', 0.7)] },
    ),
    ...BLOQUES.flat().flatMap(linea),
  ];
}

/** Lo que cuesta ejecutarla: una ficha por cada mil instrucciones. El número va aparte, encima del montón. */
function monton(momento: number, cual: Momento, { hechos }: Contexto): readonly Solido[] {
  if (momento > hechos) return [];
  const miles = Math.round(EJECUTADAS[cual] / 1000);
  const [x, z, alto] = [xDe(momento), DETRAS - 3.8, 0.3];
  return [
    {
      id: `monton-${cual}`,
      pieza: cual,
      forma: 'cilindro',
      en: [x, 0, z],
      mide: [2.8, alto - 0.06, 2.8],
      material: 'carton',
      tono: -0.1,
      copias: { cuantas: [1, miles, 1], paso: [0, alto, 0] },
    },
    {
      id: `miles-${cual}`,
      forma: 'cilindro',
      en: [x, miles * alto, z],
      mide: [2.8, 0.1, 2.8],
      material: 'papel',
      impresos: [letra(String(miles), 2.1)],
    },
  ];
}

/** Lo que ha hecho un pase, con las líneas que se ha llevado. */
function bandeja(momento: number, cual: Momento, { hechos, luz }: Contexto): readonly Solido[] {
  const x = xDe(momento);
  const quitadas = momento === 0 || cual === 'bucles' ? [] : lasQueQuita(momento);
  const cabeza = 2.75;
  const fondo = cabeza + quitadas.length * RENGLON.letra + (quitadas.length > 0 ? 0.25 : 0);
  const nombre = momento === 0 ? 'golpes' : cual;
  const hecho = momento <= hechos;
  const renglon =
    momento === 0
      ? `${String(cuantas(0))} líneas`
      : `${cual === 'bucles' ? 'mueve 1' : `quita ${String(quitadas.length)}`}, quedan ${String(cuantas(momento))}`;
  const arriba = BANDEJAS - (BANDEJAS + fondo / 2);
  return [
    caja(`bandeja-${cual}`, cual, [x, 0, BANDEJAS + fondo / 2], [ANCHO, 0.3, fondo], 'carton', {
      tono: 0.15,
      impresos: [
        letra(nombre, 1.5, [0, arriba + 1]),
        ...(hecho ? [letra(renglon, 0.72, [0, arriba + 2.15])] : []),
      ],
    }),
    ...(hecho
      ? quitadas.map((fila, i) =>
          tira(
            `quita/${fila.id}`,
            cual,
            loQuePone(fila, momento - 1) ?? '',
            [x, 0.3, BANDEJAS + cabeza + (i + 0.5) * RENGLON.letra],
            luz(`quita/${fila.id}`),
          ),
        )
      : []),
  ];
}

/** De cada hoja sale hacia el pase siguiente, y de él, a la suya. */
function hilos({ hechos, luz }: Contexto): readonly Solido[] {
  const y = HOJA + 0.1;
  const deUnaAOtra = MOMENTOS.slice(1, hechos + 1).flatMap((cual, i) => {
    const [antes, x] = [xDe(i), xDe(i + 1)];
    const comun = { radio: 0.09, material: 'cobre' as const };
    return [
      ...flecha(
        `a-${cual}`,
        MOMENTOS[i] ?? null,
        [antes + ANCHO / 2 - 1.4, y, DELANTE - 0.1],
        [x - ANCHO / 2 + 1.4, y, BANDEJAS + 0.1],
        { ...comun, arco: 0.5 },
        { luz: 0 },
      ),
      ...flecha(
        `de-${cual}`,
        cual,
        [x + ANCHO / 2 - 1.4, y, BANDEJAS + 0.1],
        [x + ANCHO / 2 - 1.4, y, DELANTE - 0.1],
        { ...comun, arco: 0.4 },
        { luz: 0 },
      ),
    ];
  });
  if (hechos < 3) return deUnaAOtra;
  /** Por el borde de la hoja, de donde estaba la división a donde está ahora. */
  const [x, encendida] = [xDe(3) + ANCHO / 2 - 0.15, luz('sale-del-bucle')];
  return [
    ...deUnaAOtra,
    ...flecha(
      'sale-del-bucle',
      'bucles/mitad',
      [x, y + 0.1, zDe('mitad')],
      [x, y + 0.2, zDe('mitad-fuera') + 0.2],
      { radio: encendida > 0 ? 0.14 : 0.09, arco: 0.9 },
      { luz: encendida },
    ),
  ];
}

const ROTULO = 'miles de instrucciones ejecutadas';

function todos({ hechos, luces }: Estado): readonly Solido[] {
  const contexto: Contexto = { hechos, luz: (id) => (luces.includes(id) ? 1 : 0) };
  const cuerpo = 2;
  const ancho = anchoDeLetra(ROTULO, cuerpo);
  return [
    // Una balda detrás de las hojas, con los seis montones encima.
    caja('balda', null, [0, -0.12, DETRAS - 2.95], [5 * PASO + ANCHO, 0.12, 5.3], 'carton', {
      impresos: [letra(ROTULO, cuerpo, [(ancho - 5 * PASO - ANCHO) / 2, 1.6])],
    }),
    ...MOMENTOS.flatMap((cual, momento) => [
      ...hoja(momento, cual, contexto),
      ...monton(momento, cual, contexto),
      ...bandeja(momento, cual, contexto),
    ]),
    ...hilos(contexto),
  ];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -4, altura: 52 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
