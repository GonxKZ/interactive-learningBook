/**
 * Un `&dyn Forma` que lleva a `Cuadrado(3)`, con las casillas que escribe `ejemplos/rasgos-en-rust/tabla`. La llamada
 * da la vuelta a la lámina: del puntero, delante, a la tabla, que crece hacia el fondo; de su última casilla a la
 * función, y de la función al dato. Debajo de cada palabra están sus ocho bytes, que se ven al levantarla.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Palabra = 'a-los-datos' | 'a-la-tabla';

export interface Estado {
  /** Las direcciones que ya se han seguido. */
  readonly seguidas: readonly Palabra[];
  readonly enCurso?: Palabra | 'las-dos';
  /** Se ha leído la casilla de `area`, y con ella se sabe adónde saltar. */
  readonly leida: boolean;
  /** La función tiene la dirección del dato: `self`. */
  readonly llamada: boolean;
  /** La función ha leído el lado y ha multiplicado. */
  readonly hecha: boolean;
}

const RECIEN: Estado = { seguidas: [], leida: false, llamada: false, hecha: false };
export const REPOSO: Estado = {
  seguidas: ['a-los-datos', 'a-la-tabla'],
  leida: true,
  llamada: false,
  hecha: false,
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-llamada': [
    { ...RECIEN, enCurso: 'las-dos' },
    { ...RECIEN, enCurso: 'a-la-tabla', seguidas: ['a-la-tabla'] },
    { ...RECIEN, seguidas: ['a-la-tabla'], leida: true },
    { ...REPOSO, enCurso: 'a-los-datos', llamada: true },
    { ...REPOSO, llamada: true, hecha: true },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Un byte, a lo ancho. Una palabra son ocho. */
const BYTE = 0.82;
const PALABRA = 8 * BYTE;
const FONDO = 3;
const LADO = 3;

/** Ocho bytes con una tapa encima: al despiezar, la tapa sube y se cuentan. */
function palabra(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  dice: string,
  { luz, cuerpo = 1.5 }: { readonly luz: number; readonly cuerpo?: number },
): readonly Solido[] {
  return [
    {
      ...caja(
        `${id}-bytes`,
        pieza,
        [x - PALABRA / 2 + BYTE / 2, y, z],
        [BYTE - 0.1, 0.45, FONDO - 0.3],
        'aluminio',
      ),
      copias: { cuantas: [8, 1, 1], paso: [BYTE, 0, 0] },
    },
    tarjeta(
      `${id}-tapa`,
      pieza,
      [x, y + 0.45, z],
      { renglones: [dice], cuerpo, ancho: PALABRA - 0.1, fondo: FONDO, grosor: 0.45 },
      { luz, aparte: [0, 1.5, 0], turno: 0.2 },
    ),
  ];
}

const EL_PUNTERO: V3 = [-1.6, SUELO, 5.2];
const EL_DATO: V3 = [-11.8, SUELO, -3.6];
const LA_FUNCION: V3 = [-1.6, SUELO, -4.2];
/** Delante de la función: es lo que ella da. */
const LAS_BALDOSAS: V3 = [-1.6, SUELO, -0.1];
const LA_TABLA: V3 = [12.2, SUELO, -1.9];

const PALABRAS = [
  { id: 'a-los-datos', dice: 'dato', registro: 'rdi', x: EL_PUNTERO[0] - PALABRA / 2 - 0.2 },
  { id: 'a-la-tabla', dice: 'tabla', registro: 'rsi', x: EL_PUNTERO[0] + PALABRA / 2 + 0.2 },
] as const;

function puntero({ enCurso, seguidas }: Estado): readonly Solido[] {
  const [enMedio, y, z] = EL_PUNTERO;
  const suyas = PALABRAS.flatMap(({ id, dice, registro, x }) => {
    const viva = enCurso === id || enCurso === 'las-dos';
    return [
      ...palabra(id, id, [x, y, z], dice, { luz: viva ? 1 : seguidas.includes(id) ? 0.25 : 0 }),
      tarjeta(
        `${id}-registro`,
        id,
        [x, y, z + FONDO / 2 + 0.95],
        { renglones: [registro], cuerpo: 1.1, ancho: 3.2, fondo: 1.5, grosor: 0.12, material: 'cobre' },
        { luz: viva ? 0.8 : 0 },
      ),
    ];
  });
  const nombre = tarjeta('puntero-nombre', 'puntero', [enMedio, y, z + FONDO / 2 + 0.95], {
    renglones: ['16 bytes'],
    cuerpo: 1.1,
    ancho: 5.6,
    fondo: 1.5,
    grosor: 0.1,
    letra: 'interfaz',
  });
  return [
    bandeja('puntero-bandeja', 'puntero', [...suyas, nombre], { margen: 0.5, grosor: SUELO }),
    ...suyas,
    nombre,
  ];
}

function dato({ hecha, llamada }: Estado): readonly Solido[] {
  const suyos = palabra('el-lado', 'dato', EL_DATO, String(LADO), {
    luz: hecha ? 1 : llamada ? 0.25 : 0,
    cuerpo: 2.1,
  });
  const [x, y, z] = EL_DATO;
  const nombre = tarjeta('dato-nombre', 'dato', [x, y, z + FONDO / 2 + 0.95], {
    renglones: ['Cuadrado'],
    cuerpo: 1.1,
    ancho: 6,
    fondo: 1.5,
    grosor: 0.1,
  });
  return [
    bandeja('dato-bandeja', 'dato', [...suyos, nombre], { margen: 0.5, grosor: SUELO }),
    ...suyos,
    nombre,
  ];
}

/** Las cuatro primeras casillas, de ocho en ocho bytes. La primera es la más cercana, como el principio de la tabla. */
const CASILLAS = [
  { id: 'borrar', pieza: 'borrar', dice: 'borrar', vale: '0' },
  { id: 'tamano', pieza: 'medidas', dice: 'tamaño', vale: '8' },
  { id: 'alineacion', pieza: 'medidas', dice: 'alineación', vale: '8' },
  { id: 'area', pieza: 'area', dice: 'area', vale: '' },
] as const;
const CASILLA = { fondo: 2.2, paso: 2.35, nombre: 7.9, vale: 2.1, pie: 3.45 } as const;
const zDeCasilla = (i: number): number => LA_TABLA[2] + (1.5 - i) * CASILLA.paso;
/** El borde izquierdo de lo que vale cada casilla: por ahí entra una dirección y sale otra. */
const X_DE_LO_QUE_VALE = LA_TABLA[0] - CASILLA.nombre / 2 - CASILLA.vale / 2 - 0.1;

function tabla({ leida, enCurso, seguidas }: Estado): readonly Solido[] {
  const [x, y] = LA_TABLA;
  const abierta = seguidas.includes('a-la-tabla');
  const suyas = CASILLAS.flatMap(({ id, pieza, dice, vale }, i) => {
    const z = zDeCasilla(i);
    const luz = id === 'area' && leida ? 1 : 0;
    const mas = { luz, aparte: [0, 0.9 + i * 0.5, 0], turno: 0.4 } as const;
    return [
      tarjeta(
        `casilla-${id}`,
        pieza,
        [x, y, z],
        { renglones: [dice], cuerpo: 1.1, ancho: CASILLA.nombre, fondo: CASILLA.fondo, grosor: 0.6 },
        mas,
      ),
      tarjeta(
        `casilla-${id}-vale`,
        pieza,
        [X_DE_LO_QUE_VALE, y, z],
        {
          renglones: [vale],
          cuerpo: 1.2,
          ancho: CASILLA.vale,
          fondo: CASILLA.fondo,
          grosor: 0.6,
          material: 'ceramica',
        },
        mas,
      ),
      tarjeta(
        `casilla-${id}-pie`,
        pieza,
        [x + (CASILLA.nombre + CASILLA.pie) / 2 + 0.1, y, z],
        {
          renglones: [`+${String(i * 8)}`],
          cuerpo: 1.12,
          ancho: CASILLA.pie,
          fondo: CASILLA.fondo,
          grosor: 0.12,
        },
        { ...mas, luz: luz * 0.6 },
      ),
    ];
  });
  return [
    bandeja(
      'tabla-bandeja',
      'tabla',
      suyas,
      { margen: 0.5, grosor: SUELO, material: 'laca' },
      { luz: enCurso === 'a-la-tabla' ? 0.8 : abierta ? 0.15 : 0 },
    ),
    ...suyas,
  ];
}

const BALDOSA = 0.95;

/** La función: lo que hace y, cuando acaba, las nueve baldosas que salen de un lado de tres. */
function funcion({ leida, llamada, hecha }: Estado): readonly Solido[] {
  const [x, y, z] = LA_FUNCION;
  const cuerpo = tarjeta(
    'funcion',
    'area',
    [x, y, z],
    {
      renglones: ['area(self)', 'lado * lado'],
      cuerpo: 1.1,
      ancho: 8.8,
      fondo: 3.6,
      grosor: 0.7,
      material: 'resina',
      tinta: 'claro',
    },
    { luz: hecha ? 0.9 : llamada ? 0.6 : leida ? 0.35 : 0, aparte: [0, 1.2, 0], turno: 0.6 },
  );
  const suelo = caja(
    'resultado-suelo',
    'area',
    LAS_BALDOSAS,
    [LADO * BALDOSA + 0.5, 0.15, LADO * BALDOSA + 0.5],
    'carton',
  );
  const baldosas = Array.from({ length: LADO * LADO }, (_, i) =>
    caja(
      `baldosa-${String(i)}`,
      'area',
      [
        LAS_BALDOSAS[0] + ((i % LADO) - 1) * BALDOSA,
        LAS_BALDOSAS[1] + 0.15,
        LAS_BALDOSAS[2] + (Math.floor(i / LADO) - 1) * BALDOSA,
      ],
      hecha ? [BALDOSA - 0.1, 0.5, BALDOSA - 0.1] : [BALDOSA - 0.1, 0.02, BALDOSA - 0.1],
      'papel',
      { luz: hecha ? 1 : 0 },
    ),
  );
  return [cuerpo, suelo, ...baldosas];
}

/** Las direcciones, tendidas. La de la función sale de su casilla, y la que ella usa para leer es la del dato. */
function hilos({ seguidas, enCurso, leida, llamada, hecha }: Estado): readonly Solido[] {
  const arriba = SUELO + 0.9;
  const [aDatos, aTabla] = PALABRAS;
  const fuerte = (id: Palabra): number => (enCurso === id ? 1 : 0.25);
  return [
    ...flecha(
      'hilo-dato',
      'a-los-datos',
      [aDatos.x - 2.4, arriba, EL_PUNTERO[2] - 1],
      [EL_DATO[0] + 2.6, arriba, EL_DATO[2] + 1],
      { tendida: seguidas.includes('a-los-datos'), arco: 1.6, radio: 0.11 },
      { luz: fuerte('a-los-datos') },
    ),
    ...flecha(
      'hilo-tabla',
      'a-la-tabla',
      [aTabla.x + 2.6, arriba, EL_PUNTERO[2] - 1],
      [X_DE_LO_QUE_VALE - 0.8, SUELO + 0.6, zDeCasilla(0) + 0.7],
      { tendida: seguidas.includes('a-la-tabla'), arco: 1.1, radio: 0.11 },
      { luz: fuerte('a-la-tabla') },
    ),
    ...flecha(
      'hilo-funcion',
      'area',
      [X_DE_LO_QUE_VALE, SUELO + 0.6, zDeCasilla(3)],
      [LA_FUNCION[0] + 4, SUELO + 0.7, LA_FUNCION[2] - 1.2],
      { tendida: leida, arco: 1.6, radio: 0.11 },
      { luz: leida && enCurso === undefined && !hecha ? 1 : 0.25 },
    ),
    ...flecha(
      'hilo-self',
      'area',
      [LA_FUNCION[0] - 4, SUELO + 0.7, LA_FUNCION[2] - 0.6],
      [EL_DATO[0] + 1.8, arriba, EL_DATO[2] - 0.9],
      { tendida: hecha, arco: 1.4, radio: 0.11 },
    ),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...puntero(estado),
  ...dato(estado),
  ...tabla(estado),
  ...funcion(estado),
  ...hilos(estado),
];

/** La misma en todos los pasos, para que la lámina no dé saltos. */
const { pose: POSE } = conCamara(todo(REPOSO), { grados: -10, altura: 56 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
