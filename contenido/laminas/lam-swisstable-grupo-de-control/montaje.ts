/**
 * Los dieciséis bytes de control y, delante, los cajones de las dieciséis casillas. H2 sale del hash, se reparte en
 * dieciséis copias y cada una se pone detrás de un byte. Donde los dos son iguales sube un uno, y solo ese cajón se
 * abre. Los demás siguen cerrados: nadie ha leído las claves que hay dentro.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const CASILLAS = 16;
type Casilla = number | 'vacia' | 'borrada';

/** `mezclar`, de `swisstables/suiza.hpp`: de aquí salen los mismos bytes que escribe `swisstables/un-grupo`. */
function mezclar(clave: number): bigint {
  const producto = BigInt.asUintN(64, BigInt(clave) * 0xb7d35a1e9c46f02bn);
  return producto ^ (producto >> 32n);
}
const h2 = (clave: number): number => Number(mezclar(clave) & 127n);
/** El grupo por el que se empieza, en una tabla de dos. */
const grupoDe = (clave: number): 0 | 1 => (((mezclar(clave) >> 7n) & 1n) === 0n ? 0 : 1);

const conHuecos = (claves: readonly Casilla[]): readonly Casilla[] =>
  Array.from({ length: CASILLAS }, (_, i) => claves[i] ?? 'vacia');

/** El grupo del capítulo, con las claves del 1 al 11. */
const ONCE = conHuecos(Array.from({ length: 11 }, (_, i) => i + 1));

/**
 * Una tabla de dos grupos en la que se han metido 1, 2, 3… hasta que uno se llena, y después se ha quitado una clave de
 * ese. Lo que se busca es la primera clave que empezaría por él y no comparte H2 con ninguna de las que hay.
 */
const DOS = ((): {
  readonly lleno: readonly Casilla[];
  readonly siguiente: readonly Casilla[];
  readonly busca: number;
} => {
  const grupos: Readonly<Record<0 | 1, number[]>> = { 0: [], 1: [] };
  let clave = 1;
  for (; Math.max(grupos[0].length, grupos[1].length) < CASILLAS; clave += 1)
    grupos[grupoDe(clave)].push(clave);
  const [cual, otro] = grupos[0].length === CASILLAS ? ([0, 1] as const) : ([1, 0] as const);
  const usados = new Set([...grupos[0], ...grupos[1]].map(h2));
  while (grupoDe(clave) !== cual || usados.has(h2(clave))) clave += 1;
  const QUITADA = 4;
  return {
    lleno: grupos[cual].map((una, i) => (i === QUITADA ? 'borrada' : una)),
    siguiente: conHuecos(grupos[otro]),
    busca: clave,
  };
})();

const GRUPOS = {
  once: { nombre: 'grupo 0', casillas: ONCE },
  lleno: { nombre: 'grupo 1', casillas: DOS.lleno },
  siguiente: { nombre: 'grupo 0', casillas: DOS.siguiente },
} as const;

type Encendido = 'h1' | 'h2' | 'buscado' | 'mascara' | 'candidata' | 'vacia' | 'borrada';
export interface Estado {
  /** La clave que se busca. */
  readonly clave: number;
  readonly grupo: keyof typeof GRUPOS;
  /** Si H2 ya se ha copiado, si ya se ha comparado y si se ha abierto el cajón que ha salido. */
  readonly copiado: boolean;
  readonly comparado: boolean;
  readonly abre: boolean;
  readonly enciende: Encendido | null;
}

const LA_7: Estado = {
  clave: 7,
  grupo: 'once',
  copiado: false,
  comparado: false,
  abre: false,
  enciende: null,
};
const LA_12: Estado = { ...LA_7, clave: 12 };
const EN_EL_LLENO: Estado = { ...LA_7, clave: DOS.busca, grupo: 'lleno', copiado: true, comparado: true };

export const REPOSO: Estado = { ...LA_7, copiado: true, comparado: true, abre: true };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  acierto: [
    { ...LA_7, enciende: 'h1' },
    { ...LA_7, copiado: true, enciende: 'buscado' },
    { ...LA_7, copiado: true, comparado: true, enciende: 'mascara' },
    { ...REPOSO, enciende: 'candidata' },
  ],
  'coincide-y-no-es': [
    { ...LA_12, enciende: 'h2' },
    { ...LA_12, copiado: true, comparado: true, enciende: 'mascara' },
    { ...LA_12, copiado: true, comparado: true, abre: true, enciende: 'candidata' },
    { ...LA_12, copiado: true, comparado: true, enciende: 'vacia' },
  ],
  'grupo-lleno': [
    { ...EN_EL_LLENO, enciende: 'mascara' },
    { ...EN_EL_LLENO, enciende: 'borrada' },
    { ...EN_EL_LLENO, grupo: 'siguiente', comparado: false, enciende: 'h1' },
    { ...EN_EL_LLENO, grupo: 'siguiente', enciende: 'vacia' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const hex = (byte: number): string => byte.toString(16).padStart(2, '0');
const byteDe = (casilla: Casilla): string =>
  casilla === 'vacia' ? '80' : casilla === 'borrada' ? 'fe' : hex(h2(casilla));

const SUELO = 0.4;
const PASO = 2.2;
const enX = (i: number): number => (i - (CASILLAS - 1) / 2) * PASO;
const ANCHO = CASILLAS * PASO;
/** Los nombres de las filas van en una columna, a la izquierda. */
const NOMBRES = { x: -ANCHO / 2 - 5, ancho: 8.8 } as const;
const Z = { hash: -9.4, buscado: -4.7, control: -1.7, mascara: 1.5, casillas: 7.1 } as const;
const FICHA = 2.06;
/** Los 64 bits del hash, a escala: 57 son H1 y 7 son H2. */
const BIT = ANCHO / 64;
const X_H2 = ANCHO / 2 - 3.5 * BIT;
const CAJON = { alto: 1.6, fondo: 4.4 } as const;

const nombre = (id: string, pieza: string | null, renglones: readonly string[], z: number, mas: Mas = {}) =>
  caja(
    `nombre-${id}`,
    pieza,
    [NOMBRES.x, 0, z],
    [NOMBRES.ancho, 0.3, renglones.length * 1.75 + 0.3],
    'papel',
    {
      impresos: renglones.map((texto, i) =>
        letra(texto, 1.45, [0, (i - (renglones.length - 1) / 2) * 1.7], { letra: 'interfaz' }),
      ),
      ...mas,
    },
  );

function hash({ clave, enciende }: Estado): readonly Solido[] {
  const comun = { aparte: [0, 1.4, -1.6], turno: 0 } as const;
  const [luz1, luz2] = [enciende === 'h1' ? 1 : 0, enciende === 'h2' ? 1 : 0];
  return [
    nombre('clave', 'hash', [`clave ${String(clave)}`], Z.hash, {
      ...comun,
      luz: Math.max(luz1, luz2) * 0.4,
    }),
    caja('h1', 'hash/h1', [-3.5 * BIT, 0, Z.hash], [57 * BIT - 0.1, 1, 3.4], 'cobre', {
      ...comun,
      luz: luz1,
      impresos: [letra('H1, 57 bits', 1.6, [0, 0], { letra: 'interfaz' })],
    }),
    caja('h2', 'hash/h2', [X_H2, 0, Z.hash], [7 * BIT - 0.1, 1, 3.4], 'oro', {
      ...comun,
      luz: luz2,
      impresos: [letra('H2', 1.6, [0, -0.8], { letra: 'interfaz' }), letra(hex(h2(clave)), 1.6, [0, 0.75])],
    }),
    // H1 elige el grupo, y H2 es lo que se copia.
    ...flecha(
      'elige-el-grupo',
      'hash/h1',
      [-ANCHO / 2 + 1.4, 1, Z.hash + 1.2],
      [-ANCHO / 2 - 1.2, 0.35, Z.control - 0.6],
      { arco: 1.1, radio: 0.13 },
      { ...comun, aparte: [0, 0, 0], luz: Math.max(0.1, luz1) },
    ),
  ];
}

/** Las dieciséis copias de H2. Antes de copiarlo están todas debajo de él. */
const buscado = ({ clave, grupo, copiado, comparado, enciende }: Estado): readonly Solido[] =>
  GRUPOS[grupo].casillas.map((casilla, i) => {
    const igual = comparado && byteDe(casilla) === hex(h2(clave));
    return caja(
      `buscado-${String(i)}`,
      'buscado',
      copiado ? [enX(i), SUELO, Z.buscado] : [X_H2, 0.1, Z.hash],
      copiado ? [FICHA, 0.5, FICHA] : [1.6, 0.3, 1.6],
      'oro',
      {
        tono: 0.15,
        luz: enciende === 'buscado' || (igual && enciende === 'mascara') ? 1 : 0,
        impresos: copiado ? [letra(hex(h2(clave)), 1.5)] : [],
        aparte: copiado ? [0, 2, -0.6] : [0, 0, 0],
        turno: 0.2,
      },
    );
  });

function control({ clave, grupo, comparado, enciende }: Estado): readonly Solido[] {
  const { nombre: cual, casillas } = GRUPOS[grupo];
  const bytes = casillas.map((casilla, i) => {
    const clase = casilla === 'vacia' ? 'vacia' : casilla === 'borrada' ? 'borrada' : 'con-clave';
    const igual = comparado && byteDe(casilla) === hex(h2(clave));
    return caja(
      `control-${String(i)}`,
      `control/${clase}`,
      [enX(i), SUELO, Z.control],
      [FICHA, 0.5, FICHA],
      clase === 'con-clave' ? 'papel' : clase === 'vacia' ? 'estaño' : 'laca',
      {
        luz: enciende === clase || (igual && enciende === 'mascara') ? 1 : 0,
        impresos: [letra(byteDe(casilla), 1.5)],
        aparte: [0, 1, 0],
        turno: 0.4,
      },
    );
  });
  return [
    bandeja('suelo-del-control', 'control', bytes, { margen: 0.25, grosor: SUELO }, { tono: -0.3 }),
    ...bytes,
    nombre('control', 'control', ['control', cual], Z.control + 0.4, { luz: enciende === 'h1' ? 0.5 : 0 }),
  ];
}

/** Un bit por casilla. El uno sube, y de él sale el hilo que abre su cajón. Antes de comparar, cada bit está bajo su byte. */
function mascara({ clave, grupo, comparado, abre, enciende }: Estado): readonly Solido[] {
  return GRUPOS[grupo].casillas.flatMap((casilla, i): readonly Solido[] => {
    const uno = comparado && byteDe(casilla) === hex(h2(clave));
    const luz = enciende === 'mascara' ? (uno ? 1 : 0.35) : uno && abre ? 0.4 : 0;
    const mas = { aparte: [0, 0.6, 0.4], turno: 0.6 } as const;
    return [
      caja(
        `bit-${String(i)}`,
        'mascara',
        comparado ? [enX(i), 0, Z.mascara] : [enX(i), 0.05, Z.control],
        comparado ? [FICHA, uno ? 1.5 : 0.5, 1.9] : [1.6, 0.3, 1.6],
        'aluminio',
        { ...mas, luz, impresos: comparado ? [letra(uno ? '1' : '0', 1.6)] : [] },
      ),
      ...(uno
        ? flecha(
            'abre-el-cajon',
            'mascara',
            [enX(i), 1.5, Z.mascara + 0.8],
            [enX(i), SUELO + CAJON.alto + 0.1, Z.casillas - CAJON.fondo / 2 + 0.6],
            { arco: 0.5, radio: 0.14 },
            { ...mas, luz: Math.max(0.15, luz) },
          )
        : []),
    ];
  });
}

/** Un cajón por clave. Las casillas sin clave son un sitio vacío, y el cajón que se abre enseña su clave y su valor. */
function casillas({ clave, grupo, comparado, abre, enciende }: Estado): readonly Solido[] {
  const suyas = GRUPOS[grupo].casillas;
  const luz = enciende === 'candidata' ? 1 : 0;
  const muebles = suyas.map((casilla, i) => {
    const lleno = typeof casilla === 'number';
    const sale = lleno && abre && comparado && h2(casilla) === h2(clave);
    return caja(
      `cajon-${String(i)}`,
      sale ? 'casillas/candidata' : 'casillas',
      [enX(i), SUELO, Z.casillas],
      [FICHA, lleno ? CAJON.alto : 0.15, CAJON.fondo],
      lleno ? 'carton' : 'aluminio',
      { tono: lleno ? (i % 2 === 0 ? 0.1 : -0.05) : -0.4, luz: sale ? luz * 0.6 : 0 },
    );
  });
  return [
    bandeja('suelo-de-las-casillas', 'casillas', muebles, { margen: 0.25, grosor: SUELO }, { tono: -0.3 }),
    ...muebles,
    nombre('casillas', 'casillas', ['casillas'], Z.casillas),
    ...suyas.flatMap((casilla, i): readonly Solido[] => {
      if (typeof casilla !== 'number') return [];
      const sale = abre && comparado && h2(casilla) === h2(clave);
      const enCajon = (z: number): V3 => [
        enX(i),
        SUELO + (sale ? 0.5 : 0.3),
        Z.casillas + (sale ? CAJON.fondo : 0) + z,
      ];
      const mas = {
        luz: sale ? luz : 0,
        aparte: sale ? ([0, 0, 1.4] as const) : ([0, 0, 0] as const),
        turno: 0.8,
      };
      const pieza = sale ? 'casillas/candidata' : 'casillas';
      return [
        caja(
          `fondo-${String(i)}`,
          pieza,
          [enX(i), SUELO, enCajon(0)[2]],
          [FICHA - 0.2, 0.4, CAJON.fondo - 0.2],
          'papel',
          {
            ...mas,
            tono: -0.25,
          },
        ),
        ...(sale
          ? [
              caja(`clave-${String(i)}`, pieza, enCajon(-0.95), [FICHA - 0.4, 0.5, 1.8], 'dato', {
                ...mas,
                impresos: [letra(String(casilla), 1.5)],
              }),
              caja(`valor-${String(i)}`, pieza, enCajon(0.95), [FICHA - 0.4, 0.5, 1.8], 'papel', {
                ...mas,
                impresos: [letra(String(casilla * casilla), 1.4)],
              }),
            ]
          : []),
      ];
    }),
  ];
}

/** Cómo es el byte de una casilla borrada, para cuando en el grupo no hay ninguna. */
function muestra({ grupo }: Estado): readonly Solido[] {
  if (GRUPOS[grupo].casillas.includes('borrada')) return [];
  const z = Z.casillas + CAJON.fondo / 2 + 2.6;
  return [
    caja('muestra-borrada', 'control/borrada', [enX(10), 0, z], [FICHA, 0.5, FICHA], 'laca', {
      impresos: [letra('fe', 1.5)],
    }),
    caja('nombre-borrada', 'control/borrada', [enX(13), 0, z], [10.6, 0.3, 2.1], 'papel', {
      impresos: [letra('una borrada', 1.4, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...hash(estado),
  nombre('buscado', null, ['H2 × 16'], Z.buscado),
  ...buscado(estado),
  ...control(estado),
  nombre('mascara', null, ['máscara'], Z.mascara + 0.6),
  ...mascara(estado),
  ...casillas(estado),
  ...muestra(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 46 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
