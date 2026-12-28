/**
 * Seis puestos en dos filas. La de atrás va de izquierda a derecha, con el texto, las piezas y el árbol, y la de delante
 * vuelve, con la secuencia, el grafo y el bytecode. En cada uno, el `2 * 3` es de oro, y un hilo dorado lo lleva de un
 * puesto al siguiente. En el grafo ya es un 6.
 *
 * Las instrucciones son tiras. Hay diecisiete en la secuencia, catorce en el grafo y doce en el bytecode, que ocupan 19
 * huecos de dos bytes.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PUESTOS = ['texto', 'piezas', 'arbol', 'secuencia', 'grafo', 'bytecode'] as const;
type Puesto = (typeof PUESTOS)[number];
const RECORRIDOS = {
  todas: PUESTOS,
  'dos-por-tres': ['cuenta-escrita', 'multiplicacion-en-el-arbol', 'multiplicacion-en-la-secuencia', 'seis'],
} as const;
type Recorrido = keyof typeof RECORRIDOS;
type Tocada = (typeof RECORRIDOS)[Recorrido][number];
/** Hasta qué puesto se ha seguido el hilo cuando se habla de cada trozo de la cuenta. */
const LLEGA: Readonly<Record<(typeof RECORRIDOS)['dos-por-tres'][number], Puesto>> = {
  'cuenta-escrita': 'texto',
  'multiplicacion-en-el-arbol': 'arbol',
  'multiplicacion-en-la-secuencia': 'secuencia',
  seis: 'bytecode',
};

export interface Estado {
  /** El último puesto por el que se ha pasado. En «todas» los demás no están todavía. */
  readonly hasta: Puesto;
  readonly recorrido: Recorrido | null;
  readonly toca: Tocada | null;
}
export const REPOSO: Estado = { hasta: 'bytecode', recorrido: null, toca: null };
export const estadoDelPaso = ((nombre, paso) => {
  const recorrido = suRecorrido(RECORRIDOS, nombre);
  if (recorrido === 'todas') {
    const toca = suPaso(RECORRIDOS.todas, paso);
    return { hasta: toca, recorrido, toca };
  }
  const toca = suPaso(RECORRIDOS['dos-por-tres'], paso);
  return { hasta: LLEGA[toca], recorrido, toca };
}) satisfies EstadoDelPaso<Estado>;

const esta = (puesto: Puesto, { hasta, recorrido }: Estado): boolean =>
  recorrido !== 'todas' || PUESTOS.indexOf(puesto) <= PUESTOS.indexOf(hasta);
/** Lo que se enciende de un puesto: entero si se habla de él, y solo su cuenta si se sigue el hilo. */
const luzDelPuesto = (puesto: Puesto, { toca }: Estado): number => (toca === puesto ? 1 : 0);
const luzDeLaCuenta = (puesto: Puesto, estado: Estado): number => {
  const { hasta, recorrido } = estado;
  if (recorrido !== 'dos-por-tres') return luzDelPuesto(puesto, estado);
  const [suyo, ultimo] = [PUESTOS.indexOf(puesto), PUESTOS.indexOf(hasta)];
  return suyo === ultimo ? 1 : suyo < ultimo ? 0.35 : 0;
};

/* ---- La mesa ---- */

const SUELO = 0.5;
/** El centro de cada fila, y el de cada puesto en ella. */
const FILA = { detras: -6.4, delante: 6.2 } as const;
const EN_X: Readonly<Record<Puesto, number>> = {
  texto: -14.6,
  piezas: 2.2,
  arbol: 16.6,
  secuencia: 17.2,
  grafo: 2.6,
  bytecode: -14.8,
};
const CUERPO = 1.6;
const aparte = (puesto: Puesto): Mas => ({
  aparte: [EN_X[puesto] * 0.1, 0, PUESTOS.indexOf(puesto) < 3 ? -1.5 : 1.5],
});

/* ---- El texto ---- */

const PROGRAMA = ['def mitad(x):', '    if x > 2 * 3:', '        return x / 2', '    return 0'] as const;
const CUENTA = '2 * 3';
const DEL_TEXTO = { cuerpo: 1.35, renglon: 2.15, ancho: 17.6, hondo: 9.8 } as const;
/** Lo que avanza cada letra de código. */
const AVANZA = 0.6 * DEL_TEXTO.cuerpo;
const IZQUIERDA = -DEL_TEXTO.ancho / 2 + 0.8;

function texto(estado: Estado): readonly Solido[] {
  const [x, z] = [EN_X.texto, FILA.detras];
  const mas = aparte('texto');
  /** El centro de un trozo de renglón, contando las letras que tiene delante. */
  const enRenglon = (renglon: number, columna: number, letras: number): readonly [number, number] => [
    IZQUIERDA + (columna + letras / 2) * AVANZA,
    (renglon - (PROGRAMA.length - 1) / 2) * DEL_TEXTO.renglon,
  ];
  const trozos = PROGRAMA.flatMap((linea, renglon) => {
    const donde = linea.indexOf(CUENTA);
    const partes = donde < 0 ? [linea] : [linea.slice(0, donde), linea.slice(donde + CUENTA.length)];
    let columna = 0;
    return partes.map((parte, i) => {
      if (i > 0) columna = donde + CUENTA.length;
      const suyo = parte.trim();
      const empieza = columna + parte.length - parte.trimStart().length;
      return letra(suyo, DEL_TEXTO.cuerpo, enRenglon(renglon, empieza, suyo.length));
    });
  });
  const renglon = PROGRAMA.findIndex((linea) => linea.includes(CUENTA));
  const [cx, cz] = enRenglon(renglon, PROGRAMA[renglon]?.indexOf(CUENTA) ?? 0, CUENTA.length);
  return [
    caja('texto', 'texto', [x, 0, z], [DEL_TEXTO.ancho, SUELO, DEL_TEXTO.hondo], 'papel', {
      ...mas,
      luz: luzDelPuesto('texto', estado),
      impresos: trozos,
    }),
    caja(
      'cuenta-escrita',
      'cuenta-escrita',
      [x + cx, SUELO, z + cz],
      [CUENTA.length * AVANZA, 0.25, 1.9],
      'oro',
      {
        ...mas,
        luz: luzDeLaCuenta('texto', estado),
        impresos: [letra(CUENTA, DEL_TEXTO.cuerpo)],
      },
    ),
  ];
}

/* ---- Las piezas ---- */

/** Las de la línea del `if`, en dos filas para que quepan. */
const FICHAS = [
  ['if', 'x', '>'],
  ['2', '*', '3', ':'],
] as const;
const FICHA = { lado: 2.4, paso: 2.7, entreFilas: 3.4 } as const;
const deLaCuenta = (ficha: string): boolean => CUENTA.split(' ').includes(ficha);
/** Las dos filas empiezan a la misma altura, como dos renglones. */
const enFichas = (fila: number, i: number): V3 => [
  EN_X.piezas + (i - 1.5) * FICHA.paso,
  0,
  FILA.detras + (fila - 0.5) * FICHA.entreFilas,
];

function piezas(estado: Estado): readonly Solido[] {
  if (!esta('piezas', estado)) return [];
  return FICHAS.flatMap((fila, j) =>
    fila.map((ficha, i) => {
      const suya = deLaCuenta(ficha);
      return caja(
        `piezas/${ficha}`,
        'piezas',
        enFichas(j, i),
        [FICHA.lado, 0.9, FICHA.lado],
        suya ? 'oro' : 'papel',
        {
          ...aparte('piezas'),
          luz: suya ? luzDeLaCuenta('piezas', estado) : luzDelPuesto('piezas', estado),
          impresos: [letra(ficha, CUERPO)],
        },
      );
    }),
  );
}

/* ---- El árbol ---- */

interface Nudo {
  readonly texto: string;
  readonly x: number;
  readonly nivel: number;
  readonly padre: string | null;
  readonly esCuenta: boolean;
}
const ARBOL: Readonly<Record<string, Nudo>> = {
  compara: { texto: '>', x: -1.2, nivel: 0, padre: null, esCuenta: false },
  x: { texto: 'x', x: -4, nivel: 1, padre: 'compara', esCuenta: false },
  por: { texto: '*', x: 1.6, nivel: 1, padre: 'compara', esCuenta: true },
  dos: { texto: '2', x: -0.8, nivel: 2, padre: 'por', esCuenta: true },
  tres: { texto: '3', x: 4, nivel: 2, padre: 'por', esCuenta: true },
};
const enElArbol = ({ x, nivel }: Nudo): V3 => [EN_X.arbol + x, 0, FILA.detras + (nivel - 1) * 3.6];

function arbol(estado: Estado): readonly Solido[] {
  if (!esta('arbol', estado)) return [];
  return Object.entries(ARBOL).flatMap(([id, nudo]) => {
    const { texto: suyo, padre, esCuenta } = nudo;
    const pieza = esCuenta ? 'multiplicacion-en-el-arbol' : 'arbol';
    const luz = esCuenta ? luzDeLaCuenta('arbol', estado) : luzDelPuesto('arbol', estado);
    const en = enElArbol(nudo);
    const arriba = padre === null ? undefined : ARBOL[padre];
    // Lo de más arriba, más alto: cada operación está encima de lo que necesita.
    const alto = 0.9 + (2 - nudo.nivel) * 0.7;
    return [
      caja(`arbol/${id}`, pieza, en, [2.5, alto, 2.4], esCuenta ? 'oro' : 'papel', {
        ...aparte('arbol'),
        luz,
        impresos: [letra(suyo, CUERPO)],
      }),
      ...(arriba === undefined
        ? []
        : [
            {
              id: `arbol/${id}/rama`,
              pieza,
              forma: 'hilo',
              en: [enElArbol(arriba)[0], 0.5, enElArbol(arriba)[2] + 1],
              hasta: [en[0], 0.5, en[2] - 1],
              radio: 0.16,
              material: esCuenta && padre !== 'compara' ? 'oro' : 'aluminio',
              luz,
              ...aparte('arbol'),
            } satisfies Solido,
          ]),
    ];
  });
}

/* ---- Las instrucciones ---- */

interface Tira {
  /** Lo que se lee, si es de la cuenta. Las demás van sin rotular. */
  readonly texto?: string;
  readonly largo: number;
}
const [FINA, GRUESA, ENTRE] = [0.42, 1.35, 0.12] as const;
const hondoDe = ({ texto: suyo }: Tira): number => (suyo === undefined ? FINA : GRUESA) + ENTRE;

/** Una columna de tiras, de atrás adelante. Cada una mide lo que su nombre. */
function tiras(
  id: string,
  pieza: string,
  suyas: readonly Tira[],
  { x, y, z, ancho }: { readonly x: number; readonly y: number; readonly z: number; readonly ancho: number },
  { deCuenta, luz, luzDeCuenta, ...mas }: Mas & { readonly deCuenta: string; readonly luzDeCuenta: number },
): readonly Solido[] {
  const total = suyas.reduce((van, una) => van + hondoDe(una), 0);
  let van = z - total / 2;
  return suyas.map((una, i) => {
    const hondo = hondoDe(una) - ENTRE;
    const en: V3 = [x - ancho / 2 + (una.largo * ancho) / 2, y, van + hondo / 2];
    van += hondo + ENTRE;
    const esCuenta = una.texto !== undefined;
    return caja(
      `${id}/${String(i)}`,
      esCuenta ? deCuenta : pieza,
      en,
      [una.largo * ancho, esCuenta ? 0.8 : 0.4, hondo],
      esCuenta ? 'oro' : 'aluminio',
      {
        ...mas,
        luz: esCuenta ? luzDeCuenta : (luz ?? 0),
        ...(esCuenta && { impresos: [letra(una.texto, 1.25)] }),
      },
    );
  });
}
/** Una tira tan larga como el nombre de su instrucción. */
const deNombre = (nombre: string): Tira => ({ largo: Math.min(1, 0.35 + nombre.length * 0.038) });
const conTexto = (suyo: string): Tira => ({ texto: suyo, largo: 1 });

const SECUENCIA: readonly Tira[] = [
  deNombre('RESUME'),
  deNombre('LOAD_FAST'),
  conTexto('2'),
  conTexto('3'),
  conTexto('*'),
  deNombre('COMPARE_OP'),
  deNombre('TO_BOOL'),
  deNombre('POP_JUMP_IF_FALSE'),
  deNombre('LOAD_FAST'),
  deNombre('LOAD_CONST'),
  deNombre('BINARY_OP'),
  deNombre('RETURN_VALUE'),
  deNombre('NOP'),
  deNombre('LOAD_CONST'),
  deNombre('RETURN_VALUE'),
  deNombre('LOAD_CONST'),
  deNombre('RETURN_VALUE'),
];

function secuencia(estado: Estado): readonly Solido[] {
  if (!esta('secuencia', estado)) return [];
  const [x, z] = [EN_X.secuencia, FILA.delante];
  return [
    caja('secuencia', 'secuencia', [x, 0, z], [7.6, 0.3, 12.2], 'carton', {
      ...aparte('secuencia'),
      luz: luzDelPuesto('secuencia', estado),
    }),
    ...tiras(
      'secuencia',
      'secuencia',
      SECUENCIA,
      { x, y: 0.3, z, ancho: 6.6 },
      {
        ...aparte('secuencia'),
        deCuenta: 'multiplicacion-en-la-secuencia',
        luz: luzDelPuesto('secuencia', estado),
        luzDeCuenta: luzDeLaCuenta('secuencia', estado),
      },
    ),
  ];
}

const SEIS = String(2 * 3);
const BLOQUES = [
  {
    pieza: 'bloque-condicion',
    x: 1.2,
    z: -3.4,
    hondo: 4.4,
    tiras: ['RESUME', 'LOAD_FAST_BORROW', SEIS, 'COMPARE_OP', 'POP_JUMP_IF_FALSE', 'NOT_TAKEN'],
  },
  {
    pieza: 'bloque-mitad',
    x: -3.1,
    z: 3.4,
    hondo: 3,
    tiras: ['LOAD_FAST_BORROW', 'LOAD_SMALL_INT', 'BINARY_OP', 'RETURN_VALUE'],
  },
  { pieza: 'bloque-cero', x: 4.4, z: 3.4, hondo: 2, tiras: ['LOAD_SMALL_INT', 'RETURN_VALUE'] },
  { pieza: 'bloque-muerto', x: 4.8, z: 6.4, hondo: 2, tiras: ['LOAD_CONST', 'RETURN_VALUE'] },
] as const;
const DEL_BLOQUE = 6.2;

function grafo(estado: Estado): readonly Solido[] {
  if (!esta('grafo', estado)) return [];
  const luz = luzDelPuesto('grafo', estado);
  const [gx, gz] = [EN_X.grafo, FILA.delante];
  const mas = aparte('grafo');
  const salto = (id: string, a: V3): readonly Solido[] =>
    flecha(`grafo/${id}`, 'grafo', [gx + 1.2, 0.6, gz - 1.4], a, { radio: 0.16, arco: 0.8 }, { luz, ...mas });
  return [
    ...BLOQUES.flatMap(({ pieza, x, z, hondo, tiras: suyas }) => {
      const muerto = pieza === 'bloque-muerto';
      return [
        caja(
          pieza,
          pieza,
          [gx + x, 0, gz + z],
          [DEL_BLOQUE + 0.8, 0.3, hondo],
          muerto ? 'plastico' : 'carton',
          {
            ...mas,
            luz: muerto ? 0 : luz,
          },
        ),
        ...tiras(
          pieza,
          pieza,
          suyas.map((nombre) => (nombre === SEIS ? conTexto(SEIS) : deNombre(nombre))),
          { x: gx + x, y: 0.3, z: gz + z, ancho: DEL_BLOQUE },
          {
            ...mas,
            deCuenta: 'bloque-condicion',
            luz: muerto ? 0 : luz,
            luzDeCuenta: luzDeLaCuenta('grafo', estado),
          },
        ),
      ];
    }),
    ...salto('sigue', [gx - 3.1, 0.75, gz + 2.1]),
    ...salto('salta', [gx + 4.4, 0.75, gz + 2.6]),
  ];
}

/* ---- El objeto de código ---- */

/** Cada instrucción y los huecos de dos bytes que ocupa, con lo que lleva detrás para apuntarse cosas. */
const INSTRUCCIONES = [1, 1, 1, 2, 2, 1, 1, 1, 6, 1, 1, 1] as const;
/** Cuál es la que pone el 6. */
const LA_DEL_SEIS = 2;
const HUECO = 1.24;
/** De un hueco al siguiente. */
const PASO = HUECO * 1.12;
const POR_FILA = 10;

function objeto(estado: Estado): readonly Solido[] {
  if (!esta('bytecode', estado)) return [];
  const luz = luzDelPuesto('bytecode', estado);
  const [x, z] = [EN_X.bytecode, FILA.delante];
  const mas = aparte('bytecode');
  const [ancho, hondo, borde, alto] = [15.4, 11.6, 0.35, 1.2];
  const pared = (id: string, dx: number, dz: number, mide: V3): Solido =>
    caja(`objeto/${id}`, 'objeto', [x + dx, 0, z + dz], mide, 'cobre', mas);
  /** Los huecos, en fila. Una instrucción que no cabe entera sigue en la de debajo. */
  const huecos = INSTRUCCIONES.flatMap((cuantos, cual) =>
    Array.from({ length: cuantos }, (_, i) => ({ cual, i })),
  );
  const material = (cual: number): Material =>
    cual === LA_DEL_SEIS ? 'oro' : cual % 2 === 0 ? 'papel' : 'aluminio';
  return [
    pared('fondo', 0, 0, [ancho, 0.3, hondo]),
    pared('detras', 0, -hondo / 2 + borde / 2, [ancho, alto, borde]),
    pared('delante', 0, hondo / 2 - borde / 2, [ancho, 0.8, borde]),
    pared('izquierda', -ancho / 2 + borde / 2, 0, [borde, alto, hondo]),
    pared('derecha', ancho / 2 - borde / 2, 0, [borde, alto, hondo]),
    ...huecos.map(({ cual, i }, sitio) => {
      const seis = cual === LA_DEL_SEIS;
      const fila = Math.floor(sitio / POR_FILA);
      return caja(
        `bytecode/${String(cual)}/${String(i)}`,
        seis ? 'seis' : 'bytecode',
        [x + ((sitio % POR_FILA) - (POR_FILA - 1) / 2) * PASO, 0.3, z - 3.1 + fila * 3],
        [HUECO, i === 0 ? 0.9 : 0.45, 2.6],
        material(cual),
        {
          ...mas,
          aparte: [EN_X.bytecode * 0.1, 1.4, 1.5],
          luz: seis ? luzDeLaCuenta('bytecode', estado) : luz,
          impresos: seis ? [letra(SEIS, CUERPO)] : [],
        },
      );
    }),
    // De qué renglón salió cada instrucción.
    caja('lineas', 'lineas', [x - 2.7, 0.3, z + 3.5], [8.4, 0.5, 2.6], 'papel', {
      ...mas,
      aparte: [EN_X.bytecode * 0.1, 2.4, 1.5],
      impresos: [letra('líneas', CUERPO, [0, 0], { letra: 'interfaz' })],
    }),
    caja('tamano-de-pila', 'tamano-de-pila', [x + 4.5, 0.3, z + 3.5], [5.2, 0.5, 2.6], 'papel', {
      ...mas,
      aparte: [EN_X.bytecode * 0.1, 2.4, 1.5],
      impresos: [letra('pila 2', 1.4, [0, 0], { letra: 'interfaz' })],
    }),
    // Con esa tabla se vuelve del bytecode al texto.
    ...flecha(
      'lineas/al-texto',
      'lineas',
      [x - 6.2, 0.8, z + 3],
      [x - 6.6, 0.8, FILA.detras + DEL_TEXTO.hondo / 2 - 0.6],
      { radio: 0.16, arco: 3, material: 'estaño' },
      { luz: 0, ...mas },
    ),
  ];
}

/* ---- El hilo de la cuenta ---- */

interface Tramo {
  readonly hacia: Puesto;
  readonly pieza: string;
  readonly de: V3;
  readonly a: V3;
  readonly arco: number;
}
const POR = EN_X.arbol + 1.6;
/** Por dónde va el `2 * 3` de cada puesto al siguiente. Sale y llega por los bordes, para no pisar las letras. */
const TRAMOS: readonly Tramo[] = [
  {
    hacia: 'piezas',
    pieza: 'cuenta-escrita',
    de: [EN_X.texto + 4.8, 0.75, FILA.detras - 1.85],
    a: [enFichas(1, 0)[0] - 1.05, 1.1, enFichas(1, 0)[2] - 0.6],
    arco: 1.4,
  },
  {
    hacia: 'arbol',
    pieza: 'multiplicacion-en-el-arbol',
    de: [enFichas(1, 2)[0] + 1.05, 0.9, enFichas(1, 2)[2] - 1],
    a: [POR - 1.05, 1.85, FILA.detras - 0.5],
    arco: 3.6,
  },
  {
    hacia: 'secuencia',
    pieza: 'multiplicacion-en-la-secuencia',
    de: [POR + 0.1, 1.6, FILA.detras + 1.05],
    a: [POR + 0.1, 1.4, FILA.delante - 4.3],
    arco: 1,
  },
  {
    hacia: 'grafo',
    pieza: 'bloque-condicion',
    de: [EN_X.secuencia - 3, 1.1, FILA.delante - 2.9],
    a: [EN_X.grafo + 1.2 + 2.6, 1.4, FILA.delante - 3.4],
    arco: 1.4,
  },
  {
    hacia: 'bytecode',
    pieza: 'seis',
    de: [EN_X.grafo + 1.2 - 2.8, 1.1, FILA.delante - 3.4],
    a: [EN_X.bytecode + (LA_DEL_SEIS - (POR_FILA - 1) / 2) * PASO, 1.3, FILA.delante - 4.45],
    arco: 2.2,
  },
];
/** Al despiezarla, un tramo se aparta lo que hay entre lo de un puesto y lo del otro. */
function entreMedias(hacia: Puesto): V3 {
  const [antes = [0, 0, 0], ahora = [0, 0, 0]] = [PUESTOS[PUESTOS.indexOf(hacia) - 1] ?? hacia, hacia].map(
    (puesto) => aparte(puesto).aparte,
  );
  return [(antes[0] + ahora[0]) / 2, (antes[1] + ahora[1]) / 2, (antes[2] + ahora[2]) / 2];
}
/** Un tramo que todavía no ha salido espera dentro de la hoja del texto. */
const DENTRO_DE_LA_HOJA: V3 = [EN_X.texto, 0.2, FILA.detras];
const hilo = (estado: Estado): readonly Solido[] =>
  TRAMOS.flatMap(({ hacia, pieza, de, a, arco }) => {
    const tendida = esta(hacia, estado);
    return flecha(
      `hilo/${hacia}`,
      pieza,
      tendida ? de : DENTRO_DE_LA_HOJA,
      a,
      { radio: 0.17, arco, tendida, material: 'oro' },
      { luz: tendida ? luzDeLaCuenta(hacia, estado) : 0, aparte: entreMedias(hacia) },
    );
  });

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...texto(estado),
  ...piezas(estado),
  ...arbol(estado),
  ...secuencia(estado),
  ...grafo(estado),
  ...objeto(estado),
  ...hilo(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 50 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
