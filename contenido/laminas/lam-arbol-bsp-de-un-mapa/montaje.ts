/**
 * A la izquierda, el mapa visto desde arriba, y debajo la imagen que se está pintando. A la derecha, el árbol, y debajo la
 * cuenta que se acaba de hacer. En la última tira van cayendo las paredes en el orden en que salen.
 *
 * Una pared lleva el mismo color en los cuatro sitios. En el mapa se levanta cuando sale, y si da la espalda al ojo se queda
 * a media altura. La recta del nodo que se mira parte el suelo que le toca: lo de delante es claro y lo de detrás, oscuro,
 * igual que las ramas del árbol. Un nodo que espera a que se acabe su primera rama sobresale, y al salir se hunde.
 *
 * Quién sale, qué columnas pinta y por dónde pasa cada recta lo calcula `casos.ts`. Una unidad es un centímetro de papel.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  BORDES,
  CASOS,
  COLUMNAS,
  columnasDe,
  golpesDe,
  lado,
  letraDe,
  MEDIA_IMAGEN,
  QUIENES,
  recortar,
  regionDe,
  REPOSO,
  sitiosDe,
} from './casos.ts';
import type { Estado, Lado, Mancha, Pared, Pieza, Punto, Quien, Sitio } from './casos.ts';
import {
  AL_PIE,
  ALFILER,
  ALTA,
  ALTURA,
  cabe,
  corrido,
  CUESTA,
  DONDE_SE_PARTE,
  LETRA,
  letrerosDe,
  medidaDelRotulo,
  mirada,
  OJO,
  POR_ENCIMA,
  puntoDe,
  rotuloDe,
  rumbo,
  UNO,
} from './letreros.ts';
import type { Letreros } from './letreros.ts';

export type { Estado } from './casos.ts';
export { REPOSO } from './casos.ts';
export const estadoDelPaso = pasosDe<Estado>(CASOS) satisfies EstadoDelPaso<Estado>;

/** Un punto de la mesa visto desde arriba, en centímetros. */
type Planta = readonly [x: number, z: number];
type Pintura = readonly [Material, number];

const LADOS = ['delante', 'detras'] as const satisfies readonly Lado[];
/** El grueso de las mesas, que es la altura a la que se apoya todo. */
const MESA = 0.35;

/* — De qué color es cada pared, y de quién es ———————————————————————————————————————————————————————————————— */

const COLOR: Readonly<Record<Quien, Pintura>> = {
  A: ['ceramica', 0.35],
  B: ['ceramica', -0.45],
  C: ['ceramica', 0.05],
  D: ['ceramica', -0.2],
  E: ['laca', 0.75],
  E2: ['laca', 0.75],
  F: ['laca', 0.4],
  F2: ['laca', 0.4],
  G: ['laca', 0],
  H: ['laca', 1],
};
const tintaDe = (quien: Quien): Pick<Impreso, 'tinta'> => ({
  tinta: COLOR[quien][0] === 'laca' ? 'claro' : 'tinta',
});

/** La pieza que se señala al tocar una pared, y la que se señala al tocar su nodo. */
const deQueColumna = (quien: Quien): Pieza => {
  const suya = letraDe(quien);
  if (suya === 'E') return 'pared-e';
  return suya === 'A' || suya === 'B' || suya === 'C' || suya === 'D' ? 'cuadrado' : 'rombo';
};
const deQueNodo = (quien: Quien): Pieza => (quien === 'A' ? 'raiz' : quien === 'B' ? 'nodo-b' : 'arbol');

const luzDe = ({ luces }: Estado, ...cuales: Estado['luces']): number =>
  cuales.some((uno) => luces.includes(uno)) ? 1 : 0;
/** En lo grande y en lo que tiene un color que mirar, la luz es poca. */
const POCA = 0.12;

/** Lo que en este momento no está se guarda dentro de la mesa. */
const guardada = (id: string, pieza: Pieza, [x, z]: Planta, material: Material = 'papel'): Solido =>
  caja(id, pieza, [x, 0.08, z], [0.2, 0.1, 0.2], material);
const hilo = (
  id: string,
  pieza: Pieza,
  en: V3,
  hasta: V3,
  radio: number,
  [material, tono]: Pintura,
  mas: Mas = {},
): Solido => ({ id, pieza, forma: 'hilo', en, hasta, radio, material, tono, ...mas });
const hiloGuardado = (id: string, pieza: Pieza, [x, z]: Planta, pintura: Pintura = ['cobre', 0]): Solido =>
  hilo(id, pieza, [x, 0.12, z], [x + 0.05, 0.12, z], 0.02, pintura);

/** Recorrido en el sentido de las agujas del reloj, que es como se escribe el contorno de una hoja. */
function comoElReloj(puntos: readonly Planta[]): readonly Planta[] {
  const suma = puntos.reduce((total, [x, z], i) => {
    const [bx, bz] = puntos[(i + 1) % puntos.length] ?? [x, z];
    return total + x * bz - bx * z;
  }, 0);
  return suma > 0 ? puntos : puntos.toReversed();
}
const NADA: readonly Planta[] = [
  [-0.05, -0.05],
  [0.05, -0.05],
  [0.05, 0.05],
  [-0.05, 0.05],
];

/* — El mapa ——————————————————————————————————————————————————————————————————————————————————————————————————— */

const MAPA = {
  x: -25.5,
  z: -11,
  ancho: (BORDES.derecha - BORDES.izquierda) * UNO,
  fondo: (BORDES.arriba - BORDES.abajo) * UNO,
} as const;
const CENTRO_DEL_MAPA: Planta = [MAPA.x + MAPA.ancho / 2, MAPA.z + MAPA.fondo / 2];
const enMapa = ([x, y]: Punto): Planta => [
  MAPA.x + (x - BORDES.izquierda) * UNO,
  MAPA.z + (BORDES.arriba - y) * UNO,
];

const DE_ESPALDAS = 0.7;
const TUMBADA = 0.26;

function altoDe({ salida, levantadas, espaldas, ojo }: Estado, suya: Pared): number {
  if (!levantadas.includes(suya.id)) return TUMBADA;
  return !espaldas && salida.includes(suya.id) && lado(suya, ojo) <= 0 ? DE_ESPALDAS : ALTA;
}

/** La pared, el palito que dice cuál es su cara de delante, y su letra, que también está delante. */
function pared(quien: Quien, estado: Estado, { letras }: Letreros): readonly Solido[] {
  const pieza = deQueColumna(quien);
  const suya = estado.paredes.find(({ id }) => id === quien);
  const [material, tono] = COLOR[quien];
  if (suya === undefined)
    return [
      guardada(`pared-${quien}`, pieza, CENTRO_DEL_MAPA, material),
      hiloGuardado(`cara-${quien}`, 'cara', CENTRO_DEL_MAPA),
      guardada(`letra-${quien}`, pieza, CENTRO_DEL_MAPA),
    ];
  const { de, a } = suya;
  // Mientras no se parte, sus dos trozos se tocan y son una sola pared, con una letra entre los dos.
  const enDos = estado.paredes.filter(({ id }) => letraDe(id) === letraDe(quien)).length > 1;
  const entera = enDos && !estado.partidas.includes(letraDe(quien));
  const cruza = (p: Punto): boolean => entera && p[1] === 6;
  const largo = Math.hypot(a[0] - de[0], a[1] - de[1]);
  const [desde, hasta] = [cruza(de) ? 0 : 0.14, largo - (cruza(a) ? 0 : 0.14)];
  const medio = (desde + hasta) / 2 / largo;
  const [x, z] = enMapa(puntoDe(suya, medio));
  const luz = luzDe(estado, quien, pieza);
  const letrero = letras.get(quien);
  const [px, pz] = letrero === undefined ? [x, z] : enMapa(letrero.pie);
  const [lx, lz] = letrero === undefined ? [x, z] : enMapa(letrero.en);
  return [
    caja(
      `pared-${quien}`,
      pieza,
      [x, MESA, z],
      [(hasta - desde) * UNO, altoDe(estado, suya), 0.42],
      material,
      {
        tono,
        giro: [0, (Math.atan2(a[1] - de[1], a[0] - de[0]) * 180) / Math.PI, 0],
        luz: POCA * luz,
        aparte: [0, 2.2, 0],
        turno: 0.1,
      },
    ),
    letrero !== undefined
      ? hilo(`cara-${quien}`, 'cara', [px, MESA + 0.2, pz], [lx, MESA + 0.2, lz], 0.1, ['cobre', 0], {
          luz: luzDe(estado, 'cara'),
          aparte: [0, 2.2, 0],
          turno: 0.2,
        })
      : hiloGuardado(`cara-${quien}`, 'cara', [lx, lz]),
    letrero !== undefined
      ? caja(`letra-${quien}`, pieza, [lx, MESA + 0.06, lz], [LETRA[0], 0.24, LETRA[1]], 'papel', {
          luz,
          impresos: [letra(letraDe(quien), 1.54)],
          aparte: [0, 2.2, 0],
          turno: 0.2,
        })
      : guardada(`letra-${quien}`, pieza, [lx, lz]),
  ];
}

/** Las dos mitades del trozo de suelo que le toca al nodo que corta, y su recta. */
function suelo(estado: Estado): readonly Solido[] {
  const { corte, arbol } = estado;
  const suya = sitiosDe(arbol).find(({ nodo }) => nodo.pared.id === corte)?.nodo.pared;
  const region = suya === undefined ? [] : regionDe(arbol, suya.id);
  const [cx, cz] = CENTRO_DEL_MAPA;
  const mitad = (que: Lado): Solido => {
    const puntos = suya === undefined ? [] : recortar(region, suya, que);
    const hay = puntos.length > 2;
    const [material, tono]: Pintura = que === 'delante' ? ['papel', -0.2] : ['carton', -0.45];
    return {
      id: `suelo-${que}`,
      pieza: que,
      forma: 'hoja',
      en: [cx, hay ? MESA : 0.1, cz],
      grosor: 0.06,
      material,
      tono,
      luz: POCA * luzDe(estado, que) + (estado.hueco?.lado === que ? 0.25 : 0),
      hoja: {
        contorno: hay
          ? comoElReloj(
              puntos.map((punto): Planta => {
                const [x, z] = enMapa(punto);
                return [x - cx, z - cz];
              }),
            )
          : NADA,
      },
      aparte: [0, 0.4, 0],
      turno: 0,
    };
  };
  // Los dos puntos en los que la recta sale de ese trozo de suelo.
  const enLaRecta =
    suya === undefined ? [] : recortar(region, suya, 'delante').filter((p) => lado(suya, p) === 0);
  const [uno, otro] = [enLaRecta.at(0), enLaRecta.at(-1)];
  const luz = luzDe(estado, 'corte');
  const recta = (): Solido => {
    if (uno === undefined || otro === undefined) return hiloGuardado('recta', 'corte', CENTRO_DEL_MAPA);
    const [[x0, z0], [x1, z1]] = [enMapa(uno), enMapa(otro)];
    return hilo('recta', 'corte', [x0, MESA + 0.14, z0], [x1, MESA + 0.14, z1], 0.13, ['cobre', 0], {
      luz,
      aparte: [0, 1.1, 0],
      turno: 0.2,
    });
  };
  return [...LADOS.map(mitad), recta()];
}

/** El ojo, mirando hacia donde mira, con las dos rayas entre las que cae la imagen y, si lo hay, un rayo. */
function ojo(estado: Estado, { rotulo }: Letreros): readonly Solido[] {
  const pieza = 'ojo';
  const { ojo: aqui, hacia, rayo } = estado;
  const [x, z] = enMapa(aqui);
  const luz = luzDe(estado, pieza);
  const donde = rotuloDe(estado);
  const [ancho, fondo] = medidaDelRotulo(donde);
  const [rx, rz] = enMapa(rotulo);
  const [ux, uy] = rumbo(hacia);
  const junto: Mas = { aparte: [0, 2.2, 0], turno: 0.2 };
  const [porLaIzquierda, porLaDerecha] = mirada(estado);
  const vista = (id: string, punta: Punto): Solido => {
    const [fx, fz] = enMapa(punta);
    return hilo(id, pieza, [x, MESA + 0.6, z], [fx, MESA + 0.16, fz], 0.06, ['resina', 0], junto);
  };
  const golpes =
    rayo === null ? [] : golpesDe(estado.paredes, aqui, rayo.hacia).filter(({ a }) => a <= rayo.llega);
  const elRayo = (): Solido => {
    if (rayo === null) return hiloGuardado('rayo', pieza, [x, z], ['oro', 0]);
    const largo = Math.hypot(rayo.hacia[0] - aqui[0], rayo.hacia[1] - aqui[1]);
    const d: Punto = [(rayo.hacia[0] - aqui[0]) / largo, (rayo.hacia[1] - aqui[1]) / largo];
    const [fx, fz] = enMapa(corrido(aqui, d, Math.min(rayo.llega, cabe(aqui, d))));
    return hilo('rayo', pieza, [x, MESA + POR_ENCIMA, z], [fx, MESA + POR_ENCIMA, fz], 0.12, ['oro', 0], {
      luz: 0.6,
    });
  };
  return [
    {
      id: 'ojo',
      pieza,
      forma: 'esfera',
      en: [x, MESA, z],
      mide: [OJO, OJO, OJO],
      material: 'papel',
      tono: 0.3,
      luz: 0.5 * luz,
      ...junto,
    },
    {
      id: 'pupila',
      pieza,
      forma: 'esfera',
      en: [x + 0.42 * ux, MESA + 0.55, z - 0.42 * uy],
      mide: [0.72, 0.72, 0.72],
      material: 'resina',
      ...junto,
    },
    vista('vista-izquierda', porLaIzquierda),
    vista('vista-derecha', porLaDerecha),
    enCuesta(
      caja('ojo-donde', pieza, [rx, MESA + AL_PIE, rz], [ancho, 0.16, fondo], 'papel', {
        luz,
        impresos: [letra(donde, 1.03)],
        ...junto,
      }),
      CUESTA,
    ),
    elRayo(),
    ...[0, 1, 2, 3].map((i): Solido => {
      const golpe = golpes[i];
      if (golpe === undefined) return guardada(`golpe-${String(i)}`, pieza, [x, z], 'oro');
      const [gx, gz] = enMapa(golpe.en);
      return {
        id: `golpe-${String(i)}`,
        pieza,
        forma: 'caja',
        en: [gx, MESA + POR_ENCIMA - 0.3, gz],
        mide: [0.62, 0.6, 0.62],
        material: 'oro',
        luz: 0.6,
      };
    }),
  ];
}

/** Lo que da la cuenta en las dos puntas de E, y el sitio por el que se parte. */
function puntasDeE(estado: Estado): readonly Solido[] {
  const pieza = 'pared-e';
  const { signos, alfiler } = estado;
  /** Un poste encima de la punta, para que se vea de cuál es el número. */
  const signo = (id: string, sitio: Punto, texto: string): Solido => {
    const [x, z] = enMapa(sitio);
    return signos
      ? caja(id, pieza, [x, MESA, z], [texto.length * 0.7 + 0.5, ALTA + 0.2, 1.35], 'cobre', {
          tono: 0.35,
          luz: luzDe(estado, 'cuenta'),
          impresos: [letra(texto, 1.2)],
        })
      : guardada(id, pieza, [x, z], 'cobre');
  };
  const [x, z] = enMapa(DONDE_SE_PARTE);
  return [
    signo('signo-de-abajo', [9, 4], '−8'),
    signo('signo-de-arriba', [12, 7], '4'),
    alfiler
      ? {
          id: 'alfiler',
          pieza,
          forma: 'cilindro',
          en: [x, MESA, z],
          mide: [0.22, ALFILER - 0.35, 0.22],
          material: 'cobre',
          luz: 0.6,
        }
      : {
          id: 'alfiler',
          pieza,
          forma: 'cilindro',
          en: [x, 0.08, z],
          mide: [0.1, 0.1, 0.1],
          material: 'cobre',
        },
    alfiler
      ? {
          id: 'alfiler-cabeza',
          pieza,
          forma: 'esfera',
          en: [x, MESA + ALFILER - 0.7, z],
          mide: [0.7, 0.7, 0.7],
          material: 'cobre',
          luz: 0.6,
        }
      : {
          id: 'alfiler-cabeza',
          pieza,
          forma: 'esfera',
          en: [x, 0.08, z],
          mide: [0.1, 0.1, 0.1],
          material: 'cobre',
        },
  ];
}

const mapa = (estado: Estado, letreros = letrerosDe(estado)): readonly Solido[] => [
  caja(
    'mesa-del-mapa',
    'mapa',
    [CENTRO_DEL_MAPA[0], 0, CENTRO_DEL_MAPA[1]],
    [MAPA.ancho, MESA, MAPA.fondo],
    'carton',
    { tono: 0.05, luz: POCA * luzDe(estado, 'mapa'), turno: 0 },
  ),
  ...suelo(estado),
  ...QUIENES.flatMap((quien) => pared(quien, estado, letreros)),
  ...ojo(estado, letreros),
  ...puntasDeE(estado),
];

/* — La imagen ————————————————————————————————————————————————————————————————————————————————————————————————— */

const PUNTO = 0.056;
const IMAGEN = {
  x: MAPA.x + 0.35 + (COLUMNAS * PUNTO) / 2,
  z: 6.3,
  ancho: COLUMNAS * PUNTO,
  alto: 2 * MEDIA_IMAGEN * PUNTO,
  /** Lo que mide el marco de atrás adelante. */
  fondo: 8.2,
} as const;

/** El hueco que ocupa una pared en la imagen, recortado por arriba y por abajo donde no cabe. */
function trapecio({ desde, hasta, altos: [uno, otro] }: Mancha): readonly Planta[] {
  const x = (columna: number): number => (columna - COLUMNAS / 2) * PUNTO;
  const corta = (uno - MEDIA_IMAGEN) * (otro - MEDIA_IMAGEN) < 0;
  const columna = desde + ((MEDIA_IMAGEN - uno) / (otro - uno)) * (hasta - desde);
  const enMedio: readonly Planta[] = corta ? [[x(columna), -MEDIA_IMAGEN * PUNTO]] : [];
  const arriba: readonly Planta[] = [
    [x(desde), -Math.min(uno, MEDIA_IMAGEN) * PUNTO],
    ...enMedio,
    [x(hasta), -Math.min(otro, MEDIA_IMAGEN) * PUNTO],
  ];
  return comoElReloj([...arriba, ...arriba.map(([a, z]): Planta => [a, -z]).toReversed()]);
}

/** La columna de la letra: en medio o, si se lo tapa algo pintado después, en medio de lo más ancho que le queda a la vista. */
function dondeVaLaLetra({ desde, hasta }: Mancha, despues: readonly Mancha[]): number | null {
  const [MEDIA_LETRA, CABE] = [9, 24];
  const libres: { desde: number; hasta: number }[] = [];
  for (let columna = desde; columna < hasta; columna += 1) {
    if (despues.some((otra) => otra.desde <= columna && columna < otra.hasta)) continue;
    const ultimo = libres.at(-1);
    if (ultimo?.hasta === columna) ultimo.hasta += 1;
    else libres.push({ desde: columna, hasta: columna + 1 });
  }
  const enMedio = (desde + hasta) / 2;
  if (
    hasta - desde >= CABE &&
    libres.some((l) => l.desde <= enMedio - MEDIA_LETRA && enMedio + MEDIA_LETRA <= l.hasta)
  )
    return enMedio;
  const [ancho] = libres.toSorted((uno, otro) => otro.hasta - otro.desde - (uno.hasta - uno.desde));
  return ancho === undefined || ancho.hasta - ancho.desde < CABE ? null : (ancho.desde + ancho.hasta) / 2;
}

function imagen(estado: Estado): readonly Solido[] {
  const pieza = 'pantalla';
  const { x, z, ancho, alto, fondo } = IMAGEN;
  const { manchas } = estado;
  const luz = luzDe(estado, pieza);
  const mitad = (id: string, corre: number, material: Material, tono: number): Solido =>
    caja(id, pieza, [x, MESA, z + corre], [ancho, 0.05, alto / 2], material, { tono, turno: 0 });
  // Lo que queda a la derecha de la imagen, con el mismo borde por todas partes.
  const cancho = MAPA.ancho - ancho - 3 * 0.35;
  const cx = x + ancho / 2 + 0.35 + cancho / 2;
  const pintada = (id: string, cual: number, [material, tono]: Pintura): Solido => {
    const mancha = manchas[cual];
    const comun = { id, pieza, forma: 'hoja', material, tono } as const;
    if (mancha === undefined)
      return { ...comun, en: [x, 0.1, z], grosor: 0.05, hoja: { contorno: NADA }, turno: 0 };
    const columna = dondeVaLaLetra(mancha, manchas.slice(cual + 1));
    return {
      ...comun,
      en: [x, MESA + 0.06 + 0.04 * cual, z],
      grosor: 0.04,
      luz: POCA * luzDe(estado, mancha.quien),
      hoja: {
        contorno: trapecio(mancha),
        impresos:
          columna === null
            ? []
            : [
                letra(
                  letraDe(mancha.quien),
                  1.4,
                  [(columna - COLUMNAS / 2) * PUNTO, 0],
                  tintaDe(mancha.quien),
                ),
              ],
      },
      aparte: [0, 0.5 + 0.4 * cual, 0],
      turno: 0.1,
    };
  };
  /** La segunda parte de una pared que asoma por los dos lados de otra. */
  const otra = manchas.findIndex(({ quien }, i) => manchas.findIndex((uno) => uno.quien === quien) < i);
  return [
    caja('pantalla', pieza, [CENTRO_DEL_MAPA[0], 0, z], [MAPA.ancho, MESA, fondo], 'plastico', {
      tono: 0.3,
      luz: POCA * luz,
      turno: 0,
    }),
    mitad('imagen-techo', -alto / 4, 'plastico', -0.4),
    mitad('imagen-suelo', alto / 4, 'resina', 0),
    // Cada pared, encima de las que se han pintado antes. Al despiezar se separan en ese mismo orden.
    ...QUIENES.map((quien) =>
      pintada(
        `mancha-${quien}`,
        manchas.findIndex((uno) => uno.quien === quien),
        COLOR[quien],
      ),
    ),
    pintada('mancha-otra', otra, COLOR[manchas[otra]?.quien ?? 'F']),
    caja('columnas', pieza, [cx, MESA, z], [cancho, 0.25, alto], 'papel', {
      luz: 0.5 * luz,
      impresos: [
        letra('columnas', 1.12, [0, -2.05]),
        letra('pintadas', 1.12, [0, -0.55]),
        letra(String(columnasDe(manchas)), 2.1, [0, 1.55]),
      ],
      turno: 0,
    }),
  ];
}

/* — El árbol —————————————————————————————————————————————————————————————————————————————————————————————————— */

/** La mesa llega hasta debajo de la cuenta, para que al mirar el árbol se vea también la que se está haciendo. */
const ARBOL = { x: 11.1, z: -0.3, ancho: 21, fondo: 21.4, primero: -9.55, nivel: 2.3, paso: 2 } as const;

/**
 * Dónde va cada nodo: su nivel, y en qué columna. Las columnas siguen el árbol de izquierda a derecha, con lo de delante de
 * cada nodo a su izquierda y lo de detrás a su derecha.
 */
function enElArbol(sitios: readonly Sitio[]): ReadonlyMap<Quien, Planta> {
  const orden: Quien[] = [];
  const bajar = (nodo: Sitio['nodo'] | null): void => {
    if (nodo === null) return;
    bajar(nodo.delante);
    orden.push(nodo.pared.id);
    bajar(nodo.detras);
  };
  bajar(sitios[0]?.nodo ?? null);
  return new Map(
    sitios.map(({ nodo: { pared: suya }, camino }) => [
      suya.id,
      [
        ARBOL.x + (orden.indexOf(suya.id) - (orden.length - 1) / 2) * ARBOL.paso,
        ARBOL.primero + camino.length * ARBOL.nivel,
      ],
    ]),
  );
}

const NODO = { ancho: 2, fondo: 1.62 } as const;
const [SIN_MIRAR, ESPERA, YA_ESTA] = [0.55, 1.5, 0.24];
/** Las ramas pasan por debajo de la cara de los nodos, también de los que ya están hundidos. */
const RAMA = 0.11;

/** La letra de la pared y, si se ha hecho la cuenta, su signo. */
function nodo(quien: Quien, donde: Planta | undefined, estado: Estado): Solido {
  const pieza = deQueNodo(quien);
  const { cuentas, salida: salen, saltados, puestos } = estado;
  if (donde === undefined || !puestos.includes(quien))
    return guardada(`nodo-${quien}`, pieza, donde ?? [ARBOL.x, ARBOL.z], COLOR[quien][0]);
  const [x, z] = donde;
  const da = cuentas.get(quien);
  const signo = da === undefined ? '' : da > 0 ? '+' : da < 0 ? '−' : '0';
  const alto = salen.includes(quien) ? YA_ESTA : da === undefined ? SIN_MIRAR : ESPERA;
  const seSalta = saltados.includes(quien);
  const [material, tono]: Pintura = seSalta ? ['plastico', 0.2] : COLOR[quien];
  const tinta: Pick<Impreso, 'tinta'> = seSalta ? { tinta: 'claro' } : tintaDe(quien);
  return caja(
    `nodo-${quien}`,
    pieza,
    [x, MESA, z],
    [NODO.ancho, seSalta ? YA_ESTA : alto, NODO.fondo],
    material,
    {
      tono,
      luz: 0.5 * luzDe(estado, quien, pieza),
      impresos:
        signo === ''
          ? [letra(letraDe(quien), 1.54, [0, 0], tinta)]
          : [letra(letraDe(quien), 1.54, [-0.46, 0], tinta), letra(signo, 1.54, [0.48, 0], tinta)],
      aparte: [0, 1.2, 0],
      turno: 0.3,
    },
  );
}

const PINTURA_DE: Readonly<Record<Lado, Pintura>> = { delante: ['papel', 0.4], detras: ['resina', 0] };

/** Las dos ramas de un nodo. La que no lleva a otro acaba en una baldosa, que es un trozo de suelo sin paredes. */
function ramas({ nodo: suyo }: Sitio, donde: ReadonlyMap<Quien, Planta>, estado: Estado): readonly Solido[] {
  const quien = suyo.pared.id;
  const [x, z] = donde.get(quien) ?? [ARBOL.x, ARBOL.z];
  const puesto = estado.puestos.includes(quien);
  return LADOS.flatMap((que): readonly Solido[] => {
    const signo = que === 'delante' ? -1 : 1;
    const hijo = suyo[que];
    const [hx, hz] =
      hijo === null ? [x + 0.72 * signo, z + 1.5] : (donde.get(hijo.pared.id) ?? [x, z + ARBOL.nivel]);
    const suelta = hijo === null && puesto;
    const baldosa = `vacio-${quien}-${que}`;
    const encontrada = estado.hueco?.de === quien && estado.hueco.lado === que;
    return [
      puesto
        ? hilo(
            `rama-${quien}-${que}`,
            que,
            [x + 0.45 * signo, MESA + RAMA, z + NODO.fondo / 2 - 0.1],
            [hx, MESA + RAMA, hz - (hijo === null ? 0 : NODO.fondo / 2 - 0.1)],
            0.1,
            PINTURA_DE[que],
            { luz: luzDe(estado, que), aparte: [0, 0.6, 0], turno: 0.3 },
          )
        : hiloGuardado(`rama-${quien}-${que}`, que, [x, z], PINTURA_DE[que]),
      suelta
        ? caja(baldosa, 'vacio', [hx, MESA, hz], [0.78, encontrada ? 0.7 : 0.26, 0.62], 'papel', {
            tono: 0.1,
            luz: encontrada ? 1 : 0.6 * luzDe(estado, 'vacio'),
            aparte: [0, 0.6, 0],
            turno: 0.3,
          })
        : guardada(baldosa, 'vacio', [x, z]),
    ];
  });
}

/** De qué se hacen los letreros y los montones de cada lado: lo de delante, claro, y lo de detrás, oscuro. */
const FONDO: Readonly<Record<Lado, { readonly material: Material; readonly tinta: 'tinta' | 'claro' }>> = {
  delante: { material: 'papel', tinta: 'tinta' },
  detras: { material: 'resina', tinta: 'claro' },
};

function arbol(estado: Estado): readonly Solido[] {
  const sitios = sitiosDe(estado.arbol);
  const donde = enElArbol(sitios);
  const { x, z, ancho, fondo } = ARBOL;
  const [bx, bz] = donde.get('B') ?? [x, z];
  // Los dos letreros van a los lados de B, y solo en el árbol en el que caben.
  const caben = donde.has('E2') && estado.puestos.includes('B');
  const letrero = (que: Lado, texto: string, [corre, baja]: Planta): Solido => {
    const { material, tinta } = FONDO[que];
    if (!caben) return guardada(`letrero-${que}`, que, [x, z], material);
    const mide: V3 = [texto.length * 0.88 + 0.1, 0.12, 1.4];
    return caja(`letrero-${que}`, que, [bx + corre, MESA, bz + baja], mide, material, {
      luz: 0.5 * luzDe(estado, que),
      impresos: [letra(texto, 1.46, [0, 0], { tinta })],
      aparte: [0, 1.5, 0],
      turno: 0.3,
    });
  };
  /** Las paredes que ya se han repartido a un lado y todavía no tienen nodo. */
  const monton = (que: Lado): Solido => {
    const { material, tinta } = FONDO[que];
    const suyo = estado.montones.find(({ lado: cual }) => cual === que);
    const padre = sitios.find(({ nodo: { pared: suya } }) => suya.id === suyo?.de);
    const hijo = padre?.nodo[que];
    const sitio = hijo === null || hijo === undefined ? undefined : donde.get(hijo.pared.id);
    if (suyo === undefined || sitio === undefined) return guardada(`monton-${que}`, que, [x, z], material);
    const texto = suyo.paredes.map(letraDe).join(' ');
    const mide = Math.max(1.8, texto.length * 0.82 + 0.7);
    // Empieza donde irá su primer nodo, si no se sale por la derecha.
    const desde = Math.min(sitio[0] - NODO.ancho / 2, x + ancho / 2 - 0.3 - mide);
    return caja(`monton-${que}`, que, [desde + mide / 2, MESA, sitio[1]], [mide, 0.5, NODO.fondo], material, {
      luz: 0.5 * luzDe(estado, que),
      impresos: texto === '' ? [] : [letra(texto, 1.36, [0, 0], { tinta })],
    });
  };
  return [
    caja('mesa-del-arbol', 'arbol', [x, 0, z], [ancho, MESA, fondo], 'carton', {
      tono: 0.05,
      luz: POCA * luzDe(estado, 'arbol'),
      turno: 0,
    }),
    letrero('delante', 'delante', [-4.25, 0.25]),
    letrero('detras', 'detrás', [4.5, -0.1]),
    ...LADOS.map(monton),
    ...QUIENES.flatMap((quien): readonly Solido[] => {
      const sitio = sitios.find(({ nodo: { pared: suya } }) => suya.id === quien);
      const suyas =
        sitio === undefined
          ? LADOS.flatMap((que) => [
              hiloGuardado(`rama-${quien}-${que}`, que, [x, z], PINTURA_DE[que]),
              guardada(`vacio-${quien}-${que}`, 'vacio', [x, z]),
            ])
          : ramas(sitio, donde, estado);
      return [...suyas, nodo(quien, donde.get(quien), estado)];
    }),
  ];
}

/* — La cuenta y lo que sale ——————————————————————————————————————————————————————————————————————————————————— */

const cuenta = (estado: Estado): Solido => {
  const { tira } = estado;
  return caja('cuenta', 'cuenta', [ARBOL.x, MESA, 8.45], [ARBOL.ancho - 0.7, 0.14, 3.2], 'papel', {
    luz: 0.35 * luzDe(estado, 'cuenta'),
    impresos: tira.map((texto, i) => letra(texto, 1.05, [0, tira.length === 1 ? 0 : 1.5 * (i - 0.5)])),
    turno: 0,
  });
};

const SALIDA = { x: 24.1, z: -0.3, ancho: 3.8, fondo: 21.4, primero: -8.05, paso: 1.92 } as const;

function salida(estado: Estado): readonly Solido[] {
  const pieza = 'salida';
  const { x, z, ancho, fondo, primero, paso } = SALIDA;
  return [
    caja('mesa-de-salida', pieza, [x, 0, z], [ancho, MESA, fondo], 'plastico', {
      tono: 0.3,
      luz: POCA * luzDe(estado, pieza),
      turno: 0,
    }),
    // Aparte de la mesa, para que al separar las piezas suba con las fichas y no se quede debajo de la primera. Y en
    // negro: sobre el gris de la mesa la letra se leía mal, y según el paso salía clara u oscura.
    caja('titulo-de-salida', pieza, [x, MESA, z - 9.85], [3.64, 0.05, 1.4], 'resina', {
      luz: POCA * luzDe(estado, pieza),
      impresos: [letra('sale', 1.5, [0, 0], { tinta: 'claro' })],
      aparte: [0, 1.1, 0],
      turno: 0.4,
    }),
    {
      ...caja('huecos', pieza, [x, MESA, primero], [3.1, 0.04, 1.68], 'resina', { turno: 0 }),
      copias: { cuantas: [1, 1, QUIENES.length], paso: [0, 0, paso] },
    },
    ...QUIENES.map((_, i): Solido => {
      const quien = estado.salida[i];
      const id = `sale-${String(i)}`;
      const en: Planta = [x, primero + i * paso];
      if (quien === undefined) return guardada(id, pieza, en);
      const suya = estado.paredes.find(({ id: cual }) => cual === quien);
      // Entre paréntesis, como en el programa, las que dan la espalda al ojo.
      const deEspaldas = suya !== undefined && lado(suya, estado.ojo) <= 0;
      const [material, tono] = COLOR[quien];
      return caja(id, pieza, [en[0], MESA + 0.04, en[1]], [2.95, 0.5, 1.55], material, {
        tono,
        luz: 0.5 * luzDe(estado, quien),
        impresos: [letra(deEspaldas ? `(${letraDe(quien)})` : letraDe(quien), 1.45, [0, 0], tintaDe(quien))],
        aparte: [0, 1.1, 0],
        turno: 0.4,
      });
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...mapa(estado),
  ...imagen(estado),
  ...arbol(estado),
  cuenta(estado),
  ...salida(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -6, altura: ALTURA }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
