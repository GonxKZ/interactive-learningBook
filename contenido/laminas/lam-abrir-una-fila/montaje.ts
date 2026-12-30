/**
 * El banco 3 del quinto chip, con cinco de sus 32 768 filas y los 16 primeros bits de cada una. Detrás, los ocho bancos;
 * delante, lo que se lee y una regla con lo que tarda cada orden. La fila 7935 lleva lo suyo, una H y una «n»; lo que hay
 * escrito en las demás no es de nadie. Los tiempos son los de DDR3-1600 de once ciclos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Orden = 'cierra' | 'abre' | 'lee' | 'espera' | 'datos';

/** Un trozo de la regla: qué se hace, y de qué nanosegundo a cuál. */
interface Tramo {
  readonly que: Orden;
  readonly de: number;
  readonly a: number;
  /** En el carril de quién. */
  readonly banco?: 3 | 5;
}

type Mirada =
  | 'numero'
  | 'descodificador'
  | 'fila'
  | 'cables'
  | 'amplificadores'
  | 'columna'
  | 'bancos'
  | 'regla'
  | 'vecinas';

export interface Estado {
  /** Lo que está ocurriendo, que es lo que se enciende. */
  readonly ocurre: Mirada;
  /** Cuántos cables del número ha mirado ya el descodificador. */
  readonly cables: 0 | 7 | 15;
  /** La fila que tiene la línea levantada. */
  readonly arriba: number | null;
  /** Lo que ha salido de sus celdas aún no se ha vuelto a escribir. */
  readonly aMedias?: boolean;
  /** De qué fila es lo que hay en los amplificadores. */
  readonly tienen: number | null;
  /** Lo que se lee de ellos. */
  readonly lee?: 'la-H' | 'la-siguiente';
  readonly regla: readonly Tramo[];
  /** El banco 5 también trabaja. */
  readonly otro?: boolean;
  /** Cuántas veces se ha abierto la 7935 sin que nadie refresque. */
  readonly veces?: number;
  /** Cuánta carga les queda a las vecinas, de 0 a 1. */
  readonly queda?: number;
  /** El bit de la 7936 que se ha perdido: por debajo de la mitad, o ya escrito como un cero. */
  readonly perdido?: 'bajo' | 'escrito';
}

const NUESTRA = 7935;
/** Los 16 primeros bits que guarda el quinto chip en cada una. */
const FILAS: ReadonlyMap<number, string> = new Map([
  [7933, '1101001000101101'],
  [7934, '1011001011001011'],
  [NUESTRA, '0100100001101110'],
  [7936, '0110110110100110'],
  [7937, '0011010101011010'],
]);
const VECINAS: readonly number[] = [7934, 7936];
/** El bit que pierde la 7936, que era un uno. */
const PERDIDO = { fila: 7936, bit: 5 } as const;
const BITS = 16;
const NUMERO = NUESTRA.toString(2).padStart(BITS - 1, '0');
const enteros = new Intl.NumberFormat('es', { useGrouping: 'min2' });
const conEspacios = (n: number): string => enteros.format(n).replaceAll('.', '\u202f');

const PLACA = 0.3;
const PASO = 1.42;
const xDelBit = (bit: number): number => -6.2 + bit * PASO;
const ENTRE_FILAS = 2.95;
const zDeFila = (fila: number): number => -0.6 + (fila - NUESTRA) * ENTRE_FILAS;
/** Lo que se levanta la que está abierta. Con más, taparía el número de la de detrás. */
const LEVANTADA = 0.7;
const BANDEJA = { desde: -12.1, hasta: 22, alta: 0.35, fondo: 2.1 } as const;
const LARGO = BANDEJA.hasta - BANDEJA.desde;
const MEDIO = (BANDEJA.hasta + BANDEJA.desde) / 2;
const ROTULO = -9.45 - MEDIO;
const RESTO = 19 - MEDIO;
const Z_AMPLIFICADORES = 8.4;
const CUERPO = 1.75;
/** El de lo que está más al fondo: con el de lo demás, en la página no se leería. */
const CUERPO_DEL_FONDO = 2.23;
/** El de los números de fila. Mengua hacia delante, y así en la página se ven todos del mismo tamaño. */
const CUERPO_DE_FILA = 1.9;
const DE_CADA_FILA: ReadonlyMap<number, number> = new Map([
  [7933, 2.1],
  [7934, 2],
  [7936, 1.82],
  [7937, 1.76],
]);

/** Si el descodificador todavía no la ha descartado con los cables que lleva mirados. */
const sigue = (fila: number, cables: number): boolean =>
  fila
    .toString(2)
    .padStart(BITS - 1, '0')
    .startsWith(NUMERO.slice(0, cables));

/** Lo alta que se dibuja la carga de una celda. */
function altaDe(fila: number, bit: number, estado: Estado): number {
  const { arriba, aMedias = false, queda = 1, perdido } = estado;
  const uno = FILAS.get(fila)?.[bit] === '1';
  if (fila === arriba && aMedias) return uno ? 0.68 : 0.56;
  if (!uno) return 0.2;
  if (fila === PERDIDO.fila && bit === PERDIDO.bit && perdido !== undefined)
    return perdido === 'escrito' ? 0.2 : 0.42;
  return VECINAS.includes(fila) ? 0.2 + queda : 1.2;
}

const suPieza = (fila: number): string =>
  fila === NUESTRA ? 'fila' : VECINAS.includes(fila) ? 'vecinas' : 'banco';

function unaFila(fila: number, estado: Estado): readonly Solido[] {
  const { arriba, cables, ocurre } = estado;
  const levantada = fila === arriba;
  const candidata = arriba === null && sigue(fila, cables);
  const pieza = suPieza(fila);
  const y = PLACA + (levantada ? LEVANTADA : 0);
  const luz = levantada && (ocurre === 'fila' || ocurre === 'cables') ? 1 : 0;
  const z = zDeFila(fila);
  const cobre = levantada || candidata;
  const texto = FILAS.get(fila) ?? '';
  return [
    caja(
      `fila/${String(fila)}`,
      pieza,
      [MEDIO, y, z],
      [LARGO, BANDEJA.alta, BANDEJA.fondo],
      cobre ? 'cobre' : 'resina',
      {
        luz,
        impresos: [
          letra(String(fila), DE_CADA_FILA.get(fila) ?? CUERPO_DE_FILA, [ROTULO, 0], {
            tinta: cobre ? 'tinta' : 'claro',
          }),
        ],
      },
    ),
    ...Array.from(texto, (cifra, bit) => {
      const perdida = fila === PERDIDO.fila && bit === PERDIDO.bit && estado.perdido !== undefined;
      return caja(
        `celda/${String(fila)}/${String(bit)}`,
        pieza,
        [xDelBit(bit), y + BANDEJA.alta, z],
        [1.24, altaDe(fila, bit, estado), 1.45],
        cifra === '1' ? 'papel' : 'carton',
        { luz: perdida ? 1 : luz * 0.5 },
      );
    }),
  ];
}

function numero({ cables, ocurre }: Estado): readonly Solido[] {
  const entre = 1.8;
  const [z, medio] = [-9.7, -18.7 + ((BITS - 2) / 2) * entre];
  return [
    // La bandeja en la que van. Con ella, al mirar esta pieza se ven los quince.
    caja('numero', 'numero-de-fila', [medio, PLACA, z], [(BITS - 1) * entre + 0.2, 0.1, 2.3], 'resina'),
    ...Array.from(NUMERO, (cifra, i) => {
      const mirado = i < cables;
      return caja(
        `cable/${String(i)}`,
        'numero-de-fila',
        [-18.7 + i * entre, PLACA + 0.1, z],
        [1.6, 0.4, 2.1],
        mirado ? 'papel' : 'carton',
        {
          luz: ocurre === 'numero' || (ocurre === 'descodificador' && mirado) ? 1 : 0,
          impresos: [letra(cifra, CUERPO_DEL_FONDO)],
        },
      );
    }),
  ];
}

/** Cuántas filas quedan: cada cable descarta la mitad. */
const quedan = (cables: number): string => conEspacios(2 ** (BITS - 1 - cables));

const descodificador = ({ cables, ocurre }: Estado): Solido =>
  caja('descodificador', 'descodificador', [-16, PLACA, -0.6], [7.6, 1, 13.6], 'plastico', {
    luz: ocurre === 'descodificador' ? 1 : 0,
    impresos: [
      letra('quedan', 1.92, [0, -1.3], { tinta: 'claro' }),
      letra(quedan(cables), 1.92, [0, 1.3], { tinta: 'claro' }),
    ],
  });

const cablesDeBit = ({ ocurre }: Estado): Solido => ({
  ...caja('cables', 'lineas-de-bit', [xDelBit(0), PLACA, -0.15], [0.22, 0.14, 14.7], 'cobre', {
    luz: ocurre === 'cables' || ocurre === 'amplificadores' ? 1 : 0,
  }),
  copias: { cuantas: [BITS, 1, 1], paso: [PASO, 0, 0] },
});

function amplificadores(estado: Estado): readonly Solido[] {
  const { tienen, ocurre, lee, perdido } = estado;
  const texto = tienen === null ? '' : (FILAS.get(tienen) ?? '');
  const deLaH = (bit: number): boolean => lee === 'la-H' && bit < 8;
  return [
    caja(
      'amplificadores',
      'amplificadores',
      [MEDIO, PLACA, Z_AMPLIFICADORES],
      [LARGO, BANDEJA.alta, 2.4],
      'resina',
      {
        impresos: [
          ...(tienen === null
            ? []
            : [letra(String(tienen), CUERPO_DE_FILA, [ROTULO, 0], { tinta: 'claro' })]),
          letra('+8176', CUERPO, [RESTO, 0], { tinta: 'claro' }),
        ],
      },
    ),
    ...Array.from({ length: BITS }, (_, bit) => {
      const cambiado = tienen === PERDIDO.fila && bit === PERDIDO.bit && perdido === 'escrito';
      const cifra = cambiado ? '0' : (texto[bit] ?? '');
      return caja(
        `amplificador/${String(bit)}`,
        'amplificadores',
        [xDelBit(bit), PLACA + BANDEJA.alta, Z_AMPLIFICADORES],
        [1.24, 0.4, 1.9],
        cifra === '' ? 'carton' : 'papel',
        {
          luz: cambiado || deLaH(bit) ? 1 : ocurre === 'amplificadores' && cifra !== '' ? 0.45 : 0,
          impresos: cifra === '' ? [] : [letra(cifra, CUERPO)],
        },
      );
    }),
  ];
}

/** Lo que se lee, delante de los bits de donde sale. Sin lectura espera dentro de la placa. */
function columna({ lee }: Estado): Solido {
  if (lee === undefined) return caja('columna', 'columna', [0, 0.1, 5], [9, 0.05, 1], 'papel');
  const [texto, x] = lee === 'la-H' ? ['columna 0: H', -1.2] : ['columna 8', 16.6];
  return enCuesta(
    tarjeta(
      'columna',
      'columna',
      [x, 0, 13.6],
      { renglones: [texto], cuerpo: CUERPO, fondo: 2.9, grosor: 0.3 },
      { luz: 1 },
    ),
    30,
  );
}

/** Cuántas veces se ha abierto la fila. Cuando nadie las cuenta, espera dentro de la placa. */
function golpes({ veces }: Estado): Solido {
  if (veces === undefined) return caja('golpes', 'vecinas', [0, 0.15, 4], [9, 0.05, 1], 'papel');
  const dice = veces === 1 ? 'abierta 1 vez' : `abierta ${conEspacios(veces)} veces`;
  return enCuesta(
    tarjeta(
      'golpes',
      'vecinas',
      [4.4, 0, 13.6],
      { renglones: [dice], cuerpo: CUERPO, fondo: 2.9, grosor: 0.3 },
      { luz: 1 },
    ),
    30,
  );
}

const BANCOS = 8;
const DE_LA_PELICULA = 3;
const EL_OTRO = 5;

function bancos({ ocurre, otro = false }: Estado): readonly Solido[] {
  return Array.from({ length: BANCOS }, (_, i) => {
    const trabaja = i === DE_LA_PELICULA || (otro && i === EL_OTRO);
    return caja(
      `banco/${String(i)}`,
      'bancos',
      [-17.5 + i * 5.3, 0, -13.5],
      [4.9, 0.8, 3.1],
      trabaja ? 'papel' : 'resina',
      {
        luz: ocurre === 'bancos' && trabaja ? 1 : 0,
        impresos: [letra(String(i), 2.5, [0, 0], { tinta: trabaja ? 'tinta' : 'claro' })],
      },
    );
  });
}

const CERO = -14.4;
const POR_NANO = 0.72;
const xDe = (nanos: number): number => CERO + nanos * POR_NANO;
const Z_REGLA = 18.5;
const MARCAS = [0, 13.75, 27.5, 41.25] as const;
const HASTA = 50;
const decimales = new Intl.NumberFormat('es', { maximumFractionDigits: 2 });
const DE_QUE: Readonly<Record<Orden, Material>> = {
  cierra: 'carton',
  abre: 'cobre',
  lee: 'estaño',
  espera: 'carton',
  datos: 'papel',
};
/** Los trozos que hay como mucho en la regla. Los que no hacen falta esperan dentro de ella. */
const TRAMOS = 6;

function regla({ regla: tramos, ocurre, otro = false }: Estado): readonly Solido[] {
  const fondo = 7.4;
  const [z3, z5] = [Z_REGLA - 2.3, Z_REGLA + 0.2];
  return [
    caja('regla', 'regla', [1.1, 0, Z_REGLA], [41.8, 0.3, fondo], 'papel', {
      impresos: [
        ...MARCAS.map((marca) => letra(decimales.format(marca), 1.78, [xDe(marca) - 1.1, 2.6])),
        ...(otro
          ? [letra('3', CUERPO, [-17.6, z3 - Z_REGLA]), letra('5', CUERPO, [-17.6, z5 - Z_REGLA])]
          : []),
      ],
    }),
    ...MARCAS.map((marca, i) =>
      caja(`marca/${String(i)}`, 'regla', [xDe(marca), 0.3, Z_REGLA - 0.95], [0.12, 0.05, 5.2], 'resina'),
    ),
    ...Array.from({ length: TRAMOS }, (_, i) => {
      const tramo = tramos[i];
      if (tramo === undefined)
        return caja(`tramo/${String(i)}`, 'regla', [0, 0.1, Z_REGLA], [2, 0.05, 1], 'papel');
      const { que, de, a, banco = DE_LA_PELICULA } = tramo;
      const [desde, hasta] = [xDe(de), xDe(Math.min(a, HASTA))];
      const datos = que === 'datos';
      return caja(
        `tramo/${String(i)}`,
        'regla',
        [(desde + hasta) / 2, 0.35, banco === EL_OTRO ? z5 : z3],
        [hasta - desde - 0.15, 0.6, 2.2],
        DE_QUE[que],
        {
          luz: datos || ocurre === 'regla' ? (datos ? 1 : 0.35) : 0,
          impresos: datos ? [] : [letra(que, CUERPO_DE_FILA)],
        },
      );
    }),
  ];
}

function solidos(estado: Estado): readonly Solido[] {
  return [
    ...bancos(estado),
    caja('placa', 'banco', [1.1, 0, -0.7], [43.4, PLACA, 21.2], 'oxido', {
      impresos: [letra('banco 3', 2.3, [13.6, -9.4])],
    }),
    ...numero(estado),
    descodificador(estado),
    cablesDeBit(estado),
    ...[...FILAS.keys()].flatMap((fila) => unaFila(fila, estado)),
    ...amplificadores(estado),
    columna(estado),
    golpes(estado),
    ...regla(estado),
  ];
}

const ABRE: Tramo = { que: 'abre', de: 0, a: 13.75 };
const LEE: Tramo = { que: 'lee', de: 13.75, a: 27.5 };
const DATOS: Tramo = { que: 'datos', de: 27.5, a: 32.5 };
const LEIDA: Estado = {
  ocurre: 'columna',
  cables: 15,
  arriba: NUESTRA,
  tienen: NUESTRA,
  lee: 'la-H',
  regla: [ABRE, LEE, DATOS],
};
export const REPOSO: Estado = LEIDA;
/** La cámara no se mueve en ningún caso. */
const POSE = conCamara(solidos(REPOSO), { grados: -8, altura: 47 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 3e-7, pose: POSE, solidos: solidos(estado) });

const CERRADO = { cables: 0, arriba: null, tienen: null, regla: [] } as const satisfies Omit<
  Estado,
  'ocurre'
>;
/** Lo mismo que leer, 13,75 nanosegundos más tarde: antes hay que cerrar. */
const CIERRA: Tramo = { que: 'cierra', de: 0, a: 13.75 };
const luego = ({ que, de, a }: Tramo, espera: number): Tramo => ({ que, de: de + espera, a: a + espera });
const EN_EL_5 = [ABRE, LEE, DATOS].map((tramo): Tramo => ({ ...luego(tramo, 6.25), banco: EL_OTRO }));
const ABIERTA = {
  ocurre: 'vecinas',
  cables: 15,
  arriba: NUESTRA,
  tienen: NUESTRA,
  regla: [],
} as const satisfies Estado;

const PASOS = {
  abrir: [
    { ...CERRADO, ocurre: 'numero' },
    { ...CERRADO, ocurre: 'descodificador', cables: 7 },
    { ...CERRADO, ocurre: 'fila', cables: 15, arriba: NUESTRA, aMedias: true },
    { ocurre: 'amplificadores', cables: 15, arriba: NUESTRA, tienen: NUESTRA, regla: [ABRE] },
    LEIDA,
  ],
  'ya-abierta': [
    { ocurre: 'amplificadores', cables: 15, arriba: NUESTRA, tienen: NUESTRA, regla: [] },
    {
      ocurre: 'columna',
      cables: 15,
      arriba: NUESTRA,
      tienen: NUESTRA,
      lee: 'la-siguiente',
      regla: [luego(LEE, -13.75), luego(DATOS, -13.75)],
    },
  ],
  'otra-abierta': [
    { ocurre: 'fila', cables: 0, arriba: 7937, tienen: 7937, regla: [] },
    { ...CERRADO, ocurre: 'regla', regla: [CIERRA] },
    { ocurre: 'fila', cables: 15, arriba: NUESTRA, tienen: NUESTRA, regla: [CIERRA, luego(ABRE, 13.75)] },
    { ...LEIDA, regla: [CIERRA, luego(ABRE, 13.75), luego(LEE, 13.75), luego(DATOS, 13.75)] },
  ],
  'otro-banco': [
    {
      ocurre: 'bancos',
      cables: 15,
      arriba: NUESTRA,
      aMedias: true,
      tienen: null,
      otro: true,
      regla: [ABRE, luego({ ...ABRE }, 6.25)].map((tramo, i): Tramo =>
        i === 1 ? { ...tramo, banco: EL_OTRO } : tramo,
      ),
    },
    { ...LEIDA, ocurre: 'regla', otro: true, regla: [ABRE, LEE, DATOS, ...EN_EL_5] },
    {
      ...LEIDA,
      ocurre: 'regla',
      regla: [ABRE, LEE, DATOS, { que: 'espera', de: 6.25, a: HASTA, banco: EL_OTRO }],
    },
  ],
  martillear: [
    { ...ABIERTA, veces: 1 },
    { ...ABIERTA, veces: 100_000, queda: 0.7 },
    { ...ABIERTA, veces: 139_000, queda: 0.6, perdido: 'bajo' },
    { ...ABIERTA, ocurre: 'amplificadores', arriba: 7936, tienen: 7936, veces: 139_000, perdido: 'escrito' },
  ],
  'con-remedio': [
    { ...ABIERTA, veces: 1000, queda: 0.98 },
    { ...ABIERTA, veces: 139_000 },
  ],
} satisfies Record<string, readonly Estado[]>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
