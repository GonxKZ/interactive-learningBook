/**
 * Tres maneras de poner un programa sobre la misma máquina, una al lado de otra y en el mismo suelo: el núcleo de Linux.
 *
 * Las tres empiezan por lo mismo, una bandeja negra que pone «proceso», porque para ese núcleo las tres lo son. La
 * primera está al aire. La segunda va dentro de una caja con paredes, un tope y una reja en la salida. La tercera lleva
 * encima una máquina de cartón igual que la de abajo, con su propio núcleo, y el programa va encima de todo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Por dónde va el `open`, o hasta dónde ha llegado quien quiere salir. */
type Donde = 'proceso' | 'programa' | 'filtro' | 'vista' | 'nucleo' | 'invitado' | 'hipervisor';

export interface Estado {
  /** La llamada que se sigue. */
  readonly open: Donde | null;
  /** Lo que ya no es de fiar. */
  readonly tomado: Donde | null;
}

export const REPOSO: Estado = { open: null, tomado: null };

const siguiendo = (...pasos: readonly Donde[]): readonly Estado[] =>
  pasos.map((open) => ({ ...REPOSO, open }));
const tomando = (...pasos: readonly Donde[]): readonly Estado[] =>
  pasos.map((tomado) => ({ ...REPOSO, tomado }));
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'abrir-un-archivo': siguiendo('proceso', 'filtro', 'vista', 'invitado', 'hipervisor'),
  salir: tomando('programa', 'filtro', 'nucleo', 'invitado', 'hipervisor'),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas ---- */

const PLACA = 0.5;
const NUCLEO = 1.3;
/** El suelo de las tres. */
const SUELO = PLACA + NUCLEO;
const BANDEJA = 0.4;
const ANCHO = 32.6;
const Z = { atras: -6, frenteDelNucleo: 3.1, frente: 6.1, chips: 4.95, entradas: 2 } as const;
/** El centro y el ancho de cada una. */
const X = { proceso: -13.6, contenedor: -4.2, virtual: 9.3 } as const;
const MIDE = { proceso: 5, contenedor: 12.2, virtual: 13.2 } as const;

const SUBE = {
  virtual: [
    { aparte: [0, 4.2, 0], turno: 0 },
    { aparte: [0, 3, 0], turno: 0.2 },
    { aparte: [0, 1.7, 0], turno: 0.4 },
    { aparte: [0, 0.7, 0], turno: 0.6 },
  ],
  dentro: { aparte: [0, 2.4, 0], turno: 0.4 },
  paredes: { aparte: [0, 0.8, 0], turno: 0.7 },
  entradas: { aparte: [0, 0.6, 0], turno: 1 },
} as const;

const enInterfaz = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): Impreso =>
  letra(texto, cuerpo, en, { letra: 'interfaz' });

/** Un rótulo de un renglón, inclinado hacia quien lee. Con más grados se apoya en una pared. */
function rotulo(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  ancho: number,
  texto: string,
  { grados = 36, ...mas }: Mas & { readonly grados?: number } = {},
): Solido {
  const fondo = 1.4;
  const media = Math.sin((grados * Math.PI) / 180) * (fondo / 2);
  return caja(id, pieza, [x, y + media, z], [ancho, 0.12, fondo], 'papel', {
    giro: [grados, 0, 0],
    impresos: [enInterfaz(texto, 1)],
    ...mas,
  });
}

interface Bandeja {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly ancho: number;
  readonly fondo: number;
  /** Dónde pone «proceso», desde el centro. */
  readonly pone?: number;
}
/** Lo que las tres tienen en común: para el núcleo de la máquina son procesos. */
const proceso = (
  id: string,
  pieza: string,
  { x, y, z, ancho, fondo, pone = 0 }: Bandeja,
  mas: Mas = {},
): Solido =>
  caja(id, pieza, [x, y, z], [ancho, BANDEJA, fondo], 'resina', {
    impresos: [enInterfaz('proceso', 1.02, [pone, fondo / 2 - 0.68])],
    ...mas,
  });

/** Un taco con lo que se ejecuta. */
const programa = (id: string, pieza: string, texto: string, en: V3, ancho: number, mas: Mas): Solido =>
  caja(id, pieza, en, [ancho, 1.1, 1.9], 'papel', { impresos: [enInterfaz(texto, 1.15)], ...mas });

/** Por donde se entra en un núcleo: un aro, y el cable que baja hasta él. */
function llamada(
  id: string,
  pieza: string,
  de: V3,
  a: V3,
  luz: number,
  arco: number,
  mas: Mas = {},
): readonly Solido[] {
  return [
    {
      id: `${id}/aro`,
      pieza,
      forma: 'vaso',
      en: a,
      mide: [0.95, 0.22, 0.95],
      pared: 0.16,
      material: 'cobre',
      luz,
      ...mas,
    },
    ...flecha(id, pieza, de, [a[0], a[1] + 0.15, a[2]], { radio: 0.12, arco }, { luz, ...mas }),
  ];
}

/* ---- La máquina y su núcleo ---- */

const CHIPS = [
  { nombre: 'procesador', x: -2.7, ancho: 5.8 },
  { nombre: 'memoria', x: 5, ancho: 4.8 },
  { nombre: 'disco', x: 12.6, ancho: 3.8 },
] as const;

function maquina({ tomado }: Estado): readonly Solido[] {
  const mandaEnElNucleo = tomado === 'nucleo' ? 1 : 0;
  return [
    caja('maquina', 'maquina', [0, 0, (Z.atras + Z.frente) / 2], [ANCHO, PLACA, Z.frente - Z.atras], 'laca'),
    ...CHIPS.map(({ nombre, x, ancho }) =>
      caja(`maquina/${nombre}`, 'maquina', [x, PLACA, Z.chips], [ancho, 0.45, 1.7], 'resina', {
        impresos: [enInterfaz(nombre, 1.05)],
      }),
    ),
    caja(
      'nucleo',
      'nucleo',
      [0, PLACA, (Z.atras + Z.frenteDelNucleo) / 2],
      [ANCHO - 0.4, NUCLEO, Z.frenteDelNucleo - Z.atras],
      'aluminio',
      { luz: mandaEnElNucleo },
    ),
    // En el canto, donde nada le pasa por delante.
    rotulo(
      'nucleo/nombre',
      'nucleo',
      [-10.7, PLACA + 0.05, Z.frenteDelNucleo + 0.42],
      9.2,
      'núcleo de Linux',
      {
        grados: 62,
        luz: mandaEnElNucleo,
      },
    ),
    caja('nucleo/kvm', 'nucleo/kvm', [X.virtual + 4, SUELO, Z.entradas], [4.6, 0.35, 1.7], 'oro', {
      impresos: [enInterfaz('KVM', 1.12, [-0.75, 0])],
      ...SUBE.entradas,
    }),
  ];
}

/* ---- El proceso ---- */

function elProceso({ open }: Estado): readonly Solido[] {
  const luz = open === 'proceso' ? 1 : 0;
  const pieza = 'proceso';
  return [
    proceso('proceso', pieza, {
      x: X.proceso,
      y: SUELO,
      z: -2.6,
      ancho: MIDE.proceso,
      fondo: 5.2,
      pone: -0.5,
    }),
    programa('proceso/programa', pieza, 'programa', [X.proceso - 0.1, SUELO + BANDEJA, -3.4], 4.7, {
      luz,
      ...SUBE.dentro,
    }),
    ...llamada(
      'proceso/llama',
      pieza,
      [X.proceso + 2.25, SUELO + BANDEJA + 0.6, -3],
      [X.proceso + 2.3, SUELO, 1.1],
      luz,
      1,
      SUBE.entradas,
    ),
  ];
}

/* ---- El contenedor ---- */

/** Por delante y a los lados es baja, para que se vea lo de dentro. */
const PARED = { detras: 2.1, baja: 0.7, grosor: 0.22 } as const;

/** Chapa ondulada: una pared y sus nervios. */
function chapa(
  id: string,
  [x, y, z]: V3,
  largo: number,
  alto: number,
  eje: 'x' | 'z',
  luz: number,
): readonly Solido[] {
  const paso = 0.62;
  const cuantos = Math.floor((largo - 0.3) / paso);
  const primero = -((cuantos - 1) * paso) / 2;
  const enX = eje === 'x';
  const comun = { pieza: 'contenedor/vista', material: 'cobre', luz, ...SUBE.paredes } as const;
  return [
    {
      ...comun,
      id,
      forma: 'caja',
      en: [x, y, z],
      mide: enX ? [largo, alto, PARED.grosor] : [PARED.grosor, alto, largo],
    },
    {
      ...comun,
      id: `${id}/nervios`,
      forma: 'caja',
      en: enX ? [x + primero, y + 0.12, z] : [x, y + 0.12, z + primero],
      mide: enX ? [0.3, alto - 0.24, PARED.grosor + 0.26] : [PARED.grosor + 0.26, alto - 0.24, 0.3],
      copias: { cuantas: enX ? [cuantos, 1, 1] : [1, 1, cuantos], paso: [paso, 1, paso] },
    },
  ];
}

function contenedor({ open, tomado }: Estado): readonly Solido[] {
  const [x0, x1] = [X.contenedor - MIDE.contenedor / 2, X.contenedor + MIDE.contenedor / 2];
  const [atras, delante] = [Z.atras + 0.4, 0.1];
  const medio = (atras + delante) / 2;
  const fondo = delante - atras;
  const suelo = SUELO + 0.2;
  const luzDe = (...cuando: readonly Donde[]): number =>
    (open !== null && cuando.includes(open)) || (tomado !== null && cuando.includes(tomado)) ? 1 : 0;
  const vista = open === 'vista' ? 1 : 0;
  const servicio = tomado === 'programa' || tomado === 'filtro' ? 1 : 0;
  const filtro = luzDe('filtro');
  const bandeja = x0 + 2.9;
  const archivos: V3 = [x0 + 7.85, suelo, -3.2];
  const tope: V3 = [x1 - 1.45, suelo, -3.9];
  return [
    caja('contenedor', 'contenedor', [X.contenedor, SUELO, medio], [MIDE.contenedor, 0.2, fondo], 'carton'),
    ...chapa('pared-de-atras', [X.contenedor, suelo, atras], MIDE.contenedor, PARED.detras, 'x', vista),
    ...chapa('pared-izquierda', [x0, suelo, medio], fondo, PARED.baja, 'z', vista),
    ...chapa('pared-derecha', [x1, suelo, medio], fondo, PARED.baja, 'z', vista),
    ...chapa('pared-de-delante', [X.contenedor, suelo, delante], MIDE.contenedor, PARED.baja, 'x', vista),
    proceso(
      'contenedor/proceso',
      'contenedor/programa',
      { x: bandeja, y: suelo, z: -2.75, ancho: 4.8, fondo: 4.6, pone: -0.35 },
      SUBE.paredes,
    ),
    programa('servicio', 'contenedor/programa', 'servicio', [bandeja + 0.05, suelo + BANDEJA, -3.4], 4.4, {
      luz: servicio,
      ...SUBE.dentro,
    }),
    // Su carpeta raíz: un montón de hojas con una pestaña.
    ...[0, 1, 2].map((i) =>
      caja(
        `archivos-${String(i)}`,
        'contenedor/archivos',
        [archivos[0] + 0.12 * i, archivos[1] + 0.3 * i, archivos[2] - 0.1 * i],
        [3.5, 0.24, 2.9],
        i === 2 ? 'papel' : 'carton',
        {
          ...(i === 2 && {
            impresos: [letra('/', 1.3, [0, -0.6]), enInterfaz('archivos', 1, [0, 0.72])],
          }),
          luz: i === 2 ? vista : 0,
          ...SUBE.dentro,
        },
      ),
    ),
    ...galibo(tope),
    rotulo('tope/nombre', 'contenedor/tope', [x1 - 1.4, suelo, -1.4], 2.3, 'tope', SUBE.dentro),
    rotulo('contenedor/nombre', 'contenedor', [X.contenedor + 3, SUELO, 1.25], 5.4, 'contenedor'),
    ...reja([bandeja, SUELO, Z.entradas], filtro),
    ...llamada(
      'contenedor/llama',
      'contenedor/programa',
      [bandeja + 2.25, suelo + BANDEJA + 0.55, -2.9],
      [bandeja + 1.7, SUELO + 0.3, Z.entradas - 0.1],
      filtro,
      0.7,
      SUBE.entradas,
    ),
  ];
}

/** El tope: un arco que no deja pasar de una altura, y lo que lleva gastado debajo. */
function galibo([x, y, z]: V3): readonly Solido[] {
  const pieza = 'contenedor/tope';
  const mas = { ...SUBE.dentro } as const;
  return [
    ...[-0.95, 0.95].map((lado) =>
      caja(
        `tope/pie${lado < 0 ? '-izquierdo' : '-derecho'}`,
        pieza,
        [x + lado, y, z],
        [0.2, 2.3, 0.3],
        'electrodo',
        mas,
      ),
    ),
    caja('tope/travesano', pieza, [x, y + 2.05, z], [2.1, 0.25, 0.36], 'electrodo', mas),
    ...[0, 1, 2].map((i) =>
      caja(`tope/gastado-${String(i)}`, pieza, [x, y + 0.56 * i, z], [1.4, 0.5, 1.1], 'aluminio', mas),
    ),
  ];
}

/** El filtro: una reja en el suelo del núcleo, por donde pasan sus llamadas. */
function reja([x, y, z]: V3, luz: number): readonly Solido[] {
  const mas = { luz, ...SUBE.entradas } as const;
  const [barras, paso] = [12, 0.4];
  return [
    caja('filtro', 'contenedor/filtro', [x, y, z], [4.8, 0.14, 1.9], 'resina', mas),
    {
      id: 'filtro/barras',
      pieza: 'contenedor/filtro',
      forma: 'caja',
      en: [x - ((barras - 1) * paso) / 2, y + 0.14, z],
      mide: [0.2, 0.16, 1.9],
      copias: { cuantas: [barras, 1, 1], paso: [paso, 1, 1] },
      material: 'aluminio',
      ...mas,
    },
    rotulo('filtro/nombre', 'contenedor/filtro', [x - 0.75, y + 0.3, z + 0.1], 2.8, 'filtro', mas),
  ];
}

/* ---- La máquina virtual ---- */

function maquinaVirtual({ open, tomado }: Estado): readonly Solido[] {
  const en = (donde: Donde): number => (open === donde || tomado === donde ? 1 : 0);
  const x = X.virtual;
  const hipervisor = 'maquina-virtual/hipervisor';
  const [arriba, invitado, carton, abajo] = SUBE.virtual;
  const [atras, delante] = [Z.atras + 0.3, 0.75];
  const y = SUELO + BANDEJA;
  const [yNucleo, yPrograma] = [y + 0.35, y + 0.35 + 0.95];
  const fondoDelNucleo = 3.6;
  return [
    proceso(
      'hipervisor',
      hipervisor,
      { x, y: SUELO, z: (atras + delante) / 2, ancho: MIDE.virtual, fondo: delante - atras, pone: -2 },
      {
        luz: en('hipervisor'),
        ...abajo,
      },
    ),
    // La misma máquina de abajo, en cartón.
    caja(
      'fingida',
      hipervisor,
      [x, y, (atras + delante - 1.3) / 2],
      [MIDE.virtual - 0.4, 0.35, delante - 1.3 - atras],
      'carton',
      carton,
    ),
    ...(
      [
        ['procesador', -3.4, 5.6],
        ['memoria', 1.7, 4.2],
        ['disco', 5.2, 2.7],
      ] as const
    ).map(([nombre, corre, ancho]) =>
      caja(`fingida/${nombre}`, hipervisor, [x + corre, y + 0.35, -1.3], [ancho, 0.25, 1.2], 'carton', {
        tono: 0.35,
        impresos: [enInterfaz(nombre, 1.04)],
        luz: nombre === 'disco' ? en('hipervisor') : 0,
        ...carton,
      }),
    ),
    caja(
      'invitado',
      'maquina-virtual/nucleo-invitado',
      [x, yNucleo, atras + 0.2 + fondoDelNucleo / 2],
      [MIDE.virtual - 1, 0.95, fondoDelNucleo],
      'aluminio',
      {
        luz: en('invitado'),
        impresos: [enInterfaz('núcleo invitado', 1.1, [-1.2, fondoDelNucleo / 2 - 0.75])],
        ...invitado,
      },
    ),
    programa(
      'programa-invitado',
      'maquina-virtual/programa',
      'programa',
      [x - 2.8, yPrograma, atras + 1.25],
      5,
      arriba,
    ),
    ...llamada(
      'invitado/llama',
      'maquina-virtual/programa',
      [x - 0.35, yPrograma + 0.7, atras + 1.25],
      [x + 2.7, yPrograma, atras + 1.5],
      en('invitado'),
      0.8,
      invitado,
    ),
    ...llamada(
      'hipervisor/llama',
      hipervisor,
      [x + 5.4, SUELO + 0.3, delante - 0.5],
      [x + 5.4, SUELO + 0.35, Z.entradas],
      en('hipervisor'),
      0.9,
      SUBE.entradas,
    ),
    rotulo('virtual/nombre', 'maquina-virtual', [x - 2.95, SUELO, Z.entradas - 0.1], 7.6, 'máquina virtual'),
  ];
}

/* ---- El `open` ---- */

const EL_OPEN: Readonly<Partial<Record<Donde, V3>>> = {
  proceso: [X.proceso - 0.1, SUELO, 1.1],
  filtro: [X.contenedor - 1.2, SUELO + 0.3, Z.entradas],
  vista: [X.contenedor + 1.5, SUELO + 0.2, -1],
  invitado: [X.virtual + 4.6, SUELO + 1.7, Z.atras + 1.9],
  hipervisor: [X.virtual + 2.6, SUELO + BANDEJA, 0.05],
};

/** La llamada, en un papelito que va de un sitio a otro. */
function elOpen({ open }: Estado): readonly Solido[] {
  const en = open === null ? undefined : EL_OPEN[open];
  return en === undefined
    ? []
    : [caja('open', null, en, [2.8, 0.4, 1.2], 'papel', { luz: 1, impresos: [letra('open', 1.05)] })];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...maquina(estado),
  ...elProceso(estado),
  ...contenedor(estado),
  ...maquinaVirtual(estado),
  ...elOpen(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -14, altura: 40 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
