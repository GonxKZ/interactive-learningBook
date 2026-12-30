/**
 * Todo está ordenado por la clave, de izquierda a derecha, y el cursor cruza la mesa por donde va la mezcla. A su derecha
 * está lo viejo, y a su izquierda, lo que ya se ha escrito de nuevo. Al fondo, la memoria: C₀, y en la mesa la hoja que
 * se lee y la que se escribe, cada una con su bloque. Delante, el disco.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { apoyado, cartel, enElCuadro, plancha } from '#dominio/montaje/cuadro.ts';
import type { Cuadro } from '#dominio/montaje/cuadro.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { HOJAS, loQueEspera, MEZCLADAS, POR_HOJA, salenDe, sorteo, TRAMO } from './mezcla.ts';

const PASO = ['cursor', 'vieja', 'tramo', 'nueva', 'quitadas'] as const;
const BLOQUE = ['espera', 'se-vacia', 'se-llena', 'escrito', 'libre'] as const;
type Momento = (typeof PASO)[number] | (typeof BLOQUE)[number] | 'todo';
export interface Estado {
  readonly va: Momento;
}
export const REPOSO: Estado = { va: 'todo' };
export const estadoDelPaso = pasosDe<Estado>({
  'un-paso': PASO.map((va) => ({ va })),
  'un-bloque': BLOQUE.map((va) => ({ va })),
}) satisfies EstadoDelPaso<Estado>;

/** Lo de C₁ es de papel, y lo que llega de C₀, de cobre. También cuando ya están en la misma hoja. */
const VIEJO = ['ceramica', 0.35] as const satisfies readonly [Material, number];
const NUEVO = ['cobre', 0.1] as const satisfies readonly [Material, number];

/* — C₀ ———————————————————————————————————————————————————————————————————————————————— */

export const TROZOS = 92;
const ANCHO = 46;
const CURSOR = 0.5;
/** Las filas que hay esperando en cada trozo de las claves. Justo delante del cursor, las diez del tramo. */
export const ESPERAN: readonly number[] = (() => {
  const dado = sorteo(25);
  return Array.from({ length: TROZOS }, (_, i) => {
    const donde = (i + 0.5) / TROZOS;
    if (i === TROZOS * CURSOR) return TRAMO.length;
    return Math.min(10, Math.max(0, Math.round(loQueEspera(donde, CURSOR) * 10 + (dado() - 0.5) * 2.2)));
  });
})();
const GRANO = 0.42;
const xDelTrozo = (i: number): number => -ANCHO / 2 + ((i + 0.5) * ANCHO) / TROZOS;
const Z_DE_C0 = -5.4;

function c0(sinTramo: boolean, luzDelTramo: number, luz: number): readonly Solido[] {
  const granos = (
    id: string,
    pieza: string,
    cuales: (i: number) => boolean,
    suya: number,
    mas: Mas = {},
  ): Solido => ({
    id,
    pieza,
    forma: 'nube',
    en: [0, 0, 0],
    diametro: GRANO,
    material: NUEVO[0],
    tono: NUEVO[1],
    luz: suya,
    puntos: Float32Array.from(
      ESPERAN.flatMap((cuantas, i) =>
        cuales(i)
          ? Array.from({ length: cuantas }, (_, j) => [
              xDelTrozo(i),
              0.45 + GRANO / 2,
              Z_DE_C0 - j * GRANO * 1.05,
              1,
            ]).flat()
          : [],
      ),
    ),
    ...mas,
  });
  const elDelCursor = TROZOS * CURSOR;
  return [
    caja('c0', 'memoria/c0', [0, 0, Z_DE_C0 - 2], [ANCHO + 0.8, 0.45, 5.2], 'resina', { tono: 0.3 }),
    granos('c0/filas', 'memoria/c0', (i) => i !== elDelCursor, luz),
    ...(sinTramo ? [] : [granos('c0/tramo', 'memoria/c0/tramo', (i) => i === elDelCursor, luzDelTramo)]),
    cartel('c0/rotulo', 'memoria/c0', [20.6, 0.45, -8.4], { renglones: ['C₀'], cuerpo: 1.9 }),
  ];
}

/* — La mesa ——————————————————————————————————————————————————————————————————————————— */

const COLUMNAS = 25;
const CELDA = 0.36;
const HOJA = {
  ancho: COLUMNAS * CELDA + 0.7,
  alto: (POR_HOJA / COLUMNAS) * CELDA + 1.9,
  grados: 34,
} as const;
const LA_VIEJA: Cuadro = apoyado([6.6, 0, 2.6], HOJA);
const LA_NUEVA: Cuadro = apoyado([-6.6, 0, 2.6], HOJA);

/** Una hoja con sus 250 entradas. `cuales` dice qué hay en cada casilla, y `null` es que todavía está vacía. */
function hoja(
  id: string,
  pieza: string,
  cuadro: Cuadro,
  titulo: string,
  cuales: readonly (boolean | null)[],
  luz: number,
): readonly Solido[] {
  const sitio = (i: number): V3 =>
    enElCuadro(
      cuadro,
      (-(COLUMNAS - 1) / 2 + (i % COLUMNAS)) * CELDA,
      -HOJA.alto / 2 + 1.55 + CELDA / 2 + Math.floor(i / COLUMNAS) * CELDA,
      0.2,
    );
  const giro: V3 = [cuadro.grados, 0, 0];
  const hechas = cuales.some((esta) => esta !== null);
  const casilla = (
    cual: string,
    en: V3,
    [material, tono]: readonly [Material, number],
    abulta: number,
    suya: number,
  ) =>
    caja(`${id}/${cual}`, pieza, en, [CELDA * 0.86, abulta, CELDA * 0.86], material, {
      giro,
      tono,
      canto: 0,
      luz: suya,
    });
  /** Las viejas llenan la hoja. Las nuevas abultan más, y cada una tapa la casilla en la que ha caído. */
  const rejilla: readonly Solido[] = hechas
    ? Array.from({ length: POR_HOJA / COLUMNAS }, (_, fila) => ({
        ...casilla(`viejas/${String(fila)}`, sitio(fila * COLUMNAS), VIEJO, 0.08, luz * 0.4),
        copias: { cuantas: [COLUMNAS, 1, 1] as const, paso: [CELDA, 0, 0] as const },
      }))
    : [];
  return [
    plancha(id, pieza, cuadro, 0.2, 'papel', { tono: 0.35, luz: luz * 0.3 }),
    caja(
      `${id}/titulo`,
      pieza,
      enElCuadro(cuadro, 0, -HOJA.alto / 2 + 0.72, 0.2),
      [HOJA.ancho, 0.1, 1.25],
      'carton',
      {
        giro,
        tono: 0.15,
        impresos: [letra(titulo, 0.96)],
      },
    ),
    ...rejilla,
    ...cuales.flatMap((esta, i) =>
      esta === true ? [casilla(`nuevas/${String(i)}`, sitio(i), NUEVO, 0.26, luz)] : [],
    ),
  ];
}

/** Un bloque en la memoria: un cajón de 64 fichas, con las que quedan o las que lleva. */
function cajon(
  id: string,
  pieza: string,
  x: number,
  fichas: number,
  lado: 'izquierda' | 'derecha',
  luz: number,
): readonly Solido[] {
  const [largo, hondo] = [10.6, 4.4];
  const paso = (largo - 1) / HOJAS;
  const primera = lado === 'derecha' ? largo / 2 - 0.5 - (fichas - 0.5) * paso : -largo / 2 + 0.5 + paso / 2;
  const pared = (cual: string, en: V3, mide: V3): Solido =>
    caja(`${id}/${cual}`, pieza, en, mide, 'carton', { tono: -0.25 });
  return [
    caja(id, pieza, [x, 0, 0], [largo, 0.3, hondo], 'carton', { tono: -0.25 }),
    pared('fondo', [x, 0, -hondo / 2], [largo, 1.9, 0.25]),
    pared('izquierda', [x - largo / 2, 0, 0], [0.25, 1.9, hondo]),
    pared('derecha', [x + largo / 2, 0, 0], [0.25, 1.9, hondo]),
    caja(`${id}/frente`, pieza, [x, 0, hondo / 2 + 0.1], [largo + 0.25, 1.5, 0.3], 'carton', { tono: -0.1 }),
    cartel(`${id}/rotulo`, pieza, [x, 0, hondo / 2 + 2.1], {
      renglones: ['64 hojas'],
      cuerpo: 0.95,
      grados: 40,
    }),
    ...(fichas === 0
      ? []
      : [
          {
            ...caja(
              `${id}/fichas`,
              pieza,
              [x + primera, 0.3, -0.1],
              [paso * 0.55, 2.7, hondo - 0.7],
              'papel',
              {
                tono: 0.3,
                canto: 0,
                luz,
              },
            ),
            copias: { cuantas: [fichas, 1, 1] as const, paso: [paso, 0, 0] as const },
          },
        ]),
  ];
}

/** Las diez que tocan ahora, en la ventana del cursor, con las tres últimas cifras de su cuenta. */
function tramo(fuera: boolean, luz: number): readonly Solido[] {
  if (!fuera) return [];
  return TRAMO.map((cuenta, i) =>
    caja(`tramo/${String(i)}`, 'memoria/c0/tramo', [0, 1.05, -3.6 + i * 0.72], [1.5, 0.35, 0.62], NUEVO[0], {
      tono: 0.35,
      luz,
      impresos: [letra(String(cuenta % 1000).padStart(3, '0'), 0.5)],
    }),
  );
}

/* — El disco —————————————————————————————————————————————————————————————————————————— */

const BLOQUES = 12;
const LARGO = 1.86;
const PISTA = { vieja: 6.2, nueva: 9, registro: 11.4 } as const;
/** El centro de un bloque, contando desde el cursor hacia uno de los dos lados. */
const xDelBloque = (cual: number, lado: 1 | -1): number => lado * (1.3 + LARGO / 2 + cual * LARGO);

function disco(va: Momento, ha: (cual: Momento) => boolean): readonly Solido[] {
  const mide: V3 = [LARGO - 0.22, 0.9, 2.1];
  const luz = (cual: Momento): number => (va === cual ? 0.6 : 0);
  /** El que se está vaciando en la memoria ya no hace falta leerlo, pero su sitio sigue ocupado. */
  const porMezclar = Array.from({ length: BLOQUES }, (_, i) =>
    caja(
      `por-mezclar/${String(i)}`,
      'disco/por-mezclar',
      [xDelBloque(i, 1), 0, PISTA.vieja],
      mide,
      VIEJO[0],
      {
        tono: VIEJO[1],
        luz: i === 0 ? luz('espera') : 0,
      },
    ),
  );
  const viejos = Array.from({ length: BLOQUES }, (_, i) =>
    caja(
      `viejo/${String(i)}`,
      'disco/viejos',
      [xDelBloque(i, -1), 0, PISTA.vieja],
      [mide[0], 0.3, mide[2]],
      'ceramica',
      {
        tono: -0.6,
        luz: i === 0 ? luz('libre') : 0,
      },
    ),
  );
  const nuevos = Array.from({ length: BLOQUES }, (_, i) => {
    const [x, z] = [xDelBloque(i, -1), PISTA.nueva];
    // El último es el que acaba de llenarse. Hasta que se escribe, su sitio está vacío.
    if (i === 0 && BLOQUE.some((uno) => uno === va) && !ha('escrito')) return [];
    const encendido = i === 0 ? luz('escrito') : 0;
    return [
      caja(`nuevo/${String(i)}`, 'disco/recien-escritos', [x, 0, z], mide, VIEJO[0], {
        tono: VIEJO[1],
        luz: encendido,
      }),
      {
        ...caja(
          `nuevo/${String(i)}/lo-nuevo`,
          'disco/recien-escritos',
          [x - 0.5, 0.9, z],
          [0.1, 0.07, mide[2]],
          NUEVO[0],
          {
            tono: NUEVO[1],
            luz: encendido,
          },
        ),
        copias: { cuantas: [4, 1, 1] as const, paso: [0.33, 0, 0] as const },
      },
    ];
  }).flat();
  // Lo que todavía no se ha escrito tiene su sitio esperando.
  const libres = Array.from({ length: BLOQUES }, (_, i) =>
    caja(
      `sitio/${String(i)}`,
      'disco',
      [xDelBloque(i, 1), 0, PISTA.nueva],
      [mide[0], 0.06, mide[2]],
      'resina',
      {
        tono: 0.45,
      },
    ),
  );
  return [
    ...porMezclar,
    ...viejos,
    ...nuevos,
    ...libres,
    cartel('c1/rotulo', 'disco', [21.6, 0, PISTA.registro + 3], { renglones: ['C₁'], cuerpo: 1.9 }),
    cartel('registro/rotulo', 'disco/registro', [14.8, 0, PISTA.registro + 2.2], {
      renglones: ['registro'],
      cuerpo: 1.2,
    }),
    // El registro no está ordenado por la clave. Va creciendo por el final.
    caja('registro', 'disco/registro', [-6, 0, PISTA.registro], [34, 0.35, 1.3], 'papel', { tono: 0.1 }),
    {
      ...caja('registro/filas', 'disco/registro', [-22.7, 0.35, PISTA.registro], [0.24, 0.1, 1], NUEVO[0], {
        tono: NUEVO[1],
        canto: 0,
      }),
      copias: { cuantas: [92, 1, 1], paso: [0.36, 0, 0] },
    },
  ];
}

/* — El cursor ————————————————————————————————————————————————————————————————————————— */

/** Como el de una regla de cálculo: un marco que se desliza por encima, con la línea en medio. */
function cursor(luz: number): readonly Solido[] {
  const [atras, delante] = [-10.6, 10.3];
  const [z, largo] = [(atras + delante) / 2, delante - atras];
  const lado = (id: string, x: number): Solido =>
    caja(`cursor/${id}`, 'cursor', [x, 1.45, z], [0.2, 0.3, largo], 'aluminio', { tono: 0.2, luz });
  const travesano = (id: string, donde: number): Solido =>
    caja(`cursor/${id}`, 'cursor', [0, 0, donde], [2.5, 1.9, 0.6], 'aluminio', { tono: 0.2, luz });
  return [
    lado('izquierda', -1),
    lado('derecha', 1),
    travesano('atras', atras),
    travesano('delante', delante),
    caja('cursor/linea/atras', 'cursor', [0, 1.5, -7.4], [0.09, 0.12, 5.8], 'dato', {
      luz: Math.max(0.6, luz),
    }),
    caja('cursor/linea/delante', 'cursor', [0, 1.5, 6.9], [0.09, 0.12, 6.2], 'dato', {
      luz: Math.max(0.6, luz),
    }),
  ];
}

/* — Todo junto ————————————————————————————————————————————————————————————————————————— */

export function montaje({ va }: Estado): Montaje {
  const historia: readonly Momento[] = PASO.some((uno) => uno === va) ? PASO : BLOQUE;
  const ha = (cual: Momento): boolean =>
    va === 'todo' || (historia.includes(cual) && historia.indexOf(va) >= historia.indexOf(cual));
  const luz = (cual: Momento, cuanta = 0.6): number => (va === cual ? cuanta : 0);
  const enElBloque = historia === BLOQUE && va !== 'todo';
  const mezclada = enElBloque || ha('nueva');
  const lasNuevas = MEZCLADAS.slice(0, POR_HOJA).map(({ nueva }) => (mezclada ? nueva : null));
  /** Las fichas que tiene cada cajón. La mezcla va por la mitad, y en la vida de un bloque se vacía uno y se llena otro. */
  const [quedan, lleva] = ((): readonly [number, number] => {
    if (va === 'espera') return [0, HOJAS - 1];
    if (va === 'se-vacia') return [HOJAS - 1, 1];
    if (va === 'se-llena') return [4, HOJAS - 2];
    if (va === 'escrito') return [2, 0];
    if (va === 'libre') return [0, 2];
    return [HOJAS / 2 - 1, salenDe(HOJAS / 2)];
  })();
  const solidos: readonly Solido[] = [
    caja('memoria', 'memoria', [0, -0.35, -5.5], [48, 0.35, 18.6], 'laca', {
      tono: -0.15,
      impresos: [letra('memoria', 3, [-23.4 + anchoDeLetra('memoria', 3) / 2, -7.5], { tinta: 'claro' })],
    }),
    caja('disco', 'disco', [0, -0.35, 9.9], [48, 0.35, 10.6], 'resina', {
      tono: 0.1,
      impresos: [letra('disco', 2.7, [-23.4 + anchoDeLetra('disco', 2.7) / 2, 3.7], { tinta: 'claro' })],
    }),
    ...c0(va === 'quitadas', luz('tramo'), luz('quitadas', 0.25)),
    ...cajon('se-vacia', 'memoria/se-vacia', 17.8, quedan, 'derecha', luz('se-vacia', 0.45)),
    ...cajon('se-llena', 'memoria/se-llena', -17.8, lleva, 'izquierda', luz('se-llena', 0.45)),
    ...hoja(
      'vieja',
      'memoria/se-vacia/hoja',
      LA_VIEJA,
      'la vieja',
      Array.from({ length: POR_HOJA }, () => (enElBloque || ha('vieja') ? false : null)),
      luz('vieja'),
    ),
    ...hoja('nueva', 'memoria/se-llena/hoja', LA_NUEVA, 'la nueva', lasNuevas, luz('nueva', 0.8)),
    ...tramo(enElBloque || ha('tramo'), luz('tramo')),
    ...disco(va, ha),
    ...cursor(luz('cursor')),
    ...flecha(
      'se-lee',
      'disco/por-mezclar',
      [xDelBloque(0, 1), 1, PISTA.vieja - 0.9],
      [12.9, 1, 2.6],
      { radio: 0.14, arco: 0.5 },
      {
        luz: luz('se-vacia', 0.8),
      },
    ),
    ...flecha(
      'se-escribe',
      'memoria/se-llena',
      [-12.9, 1, 2.6],
      [xDelBloque(0, -1), 1, PISTA.nueva - 0.7],
      { radio: 0.14, arco: 1.2 },
      {
        luz: luz('escrito', 0.8),
      },
    ),
  ];
  return conCamara(solidos, { grados: 0, altura: 46 });
}
