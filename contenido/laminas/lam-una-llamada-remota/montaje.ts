/**
 * Dos máquinas de tres pisos y, entre ellas, una vía por la que van los dos paquetes.
 *
 * En cada máquina, el piso de abajo es el que toca la red. Los paquetes son impresos con sus casillas: vacía, cada una
 * dice cómo se llama su campo, y al rellenarla se ponen encima los bytes. En el papel ya ha acabado todo, y los bytes son
 * los que manda `de_verdad.py`.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Paquete = 'ida' | 'vuelta';
type Lado = 'cliente' | 'servidor';
type Sitio = Lado | 'medio';

export interface Estado {
  /** Lo que ha recibido el usuario. Mientras no hay nada, está parado. */
  readonly devuelve: '' | '1' | 'excepción';
  /** Hasta dónde ha llegado lo que se manda: al cabo del cliente, a la red, al cabo del servidor o a la taquilla. */
  readonly bytes: boolean;
  readonly cabecera: boolean;
  readonly sacado: boolean;
  readonly vendida: boolean;
  /** La llamada pide acuse: es una repetición. */
  readonly repetida?: boolean;
  /** Con qué vuelve el servidor, si es que vuelve. */
  readonly respuesta: 'nada' | 'resultado' | 'rechazo';
  readonly donde: Readonly<Record<Paquete, Sitio>>;
  /** Lo que tiene apuntado el servidor de este cliente. */
  readonly apuntada: 'nada' | 'empezada' | 'acabada';
  /** El número con el que arrancó el servidor. */
  readonly reloj: number;
  /** Los hilos que se tienden del paquete a las tablas. */
  readonly mira?: 'quien' | 'identificador' | 'los-dos';
  /** Las piezas de las que se habla en este paso. */
  readonly luces: readonly IdPieza[];
}

/** El número de la fila antes y después del reinicio. El de antes es el del paquete, `03 e8`. */
const RELOJ = 1000;
const OTRO_RELOJ = 1060;

const VACIO: Estado = {
  devuelve: '',
  bytes: false,
  cabecera: false,
  sacado: false,
  vendida: false,
  respuesta: 'nada',
  donde: { ida: 'cliente', vuelta: 'servidor' },
  apuntada: 'nada',
  reloj: RELOJ,
  luces: [],
};
const LLEGADA: Estado = {
  ...VACIO,
  bytes: true,
  cabecera: true,
  donde: { ida: 'servidor', vuelta: 'servidor' },
  apuntada: 'empezada',
};
const HECHA: Estado = { ...LLEGADA, sacado: true, vendida: true, apuntada: 'acabada' };

/** En el papel ha salido todo bien. */
export const REPOSO: Estado = {
  ...HECHA,
  devuelve: '1',
  respuesta: 'resultado',
  donde: { ida: 'servidor', vuelta: 'cliente' },
  mira: 'los-dos',
};

/** Vuelve a llegar la misma, porque el resultado se perdió. */
const REPETIDA: Estado = { ...HECHA, repetida: true };
/** El servidor ha vuelto a arrancar: no se acuerda de nadie, y su fila lleva otro número. */
const REINICIADO: Estado = { ...LLEGADA, repetida: true, apuntada: 'nada', reloj: OTRO_RELOJ };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'ida-y-vuelta': [
    { ...VACIO, luces: ['cliente/usuario'] },
    { ...VACIO, bytes: true, luces: ['cliente/cabo', 'ida/datos'] },
    { ...VACIO, bytes: true, cabecera: true, donde: { ida: 'medio', vuelta: 'servidor' }, luces: ['ida'] },
    {
      ...LLEGADA,
      mira: 'los-dos',
      luces: ['ida/fila', 'ida/identificador', 'servidor/exportado', 'servidor/ultimas'],
    },
    { ...LLEGADA, sacado: true, luces: ['servidor/cabo', 'ida/datos'] },
    { ...LLEGADA, sacado: true, vendida: true, luces: ['servidor/taquilla'] },
    { ...HECHA, respuesta: 'resultado', donde: { ida: 'servidor', vuelta: 'medio' }, luces: ['vuelta'] },
    {
      ...HECHA,
      devuelve: '1',
      respuesta: 'resultado',
      donde: { ida: 'servidor', vuelta: 'cliente' },
      luces: ['cliente/usuario', 'vuelta/butaca'],
    },
  ],
  'llega-dos-veces': [
    { ...REPETIDA, mira: 'quien', luces: ['ida/quien'] },
    { ...REPETIDA, mira: 'quien', luces: ['servidor/ultimas'] },
    { ...REPETIDA, luces: ['ida/numero', 'servidor/ultimas'] },
    {
      ...REPETIDA,
      respuesta: 'resultado',
      donde: { ida: 'servidor', vuelta: 'medio' },
      luces: ['vuelta'],
    },
  ],
  'tras-un-reinicio': [
    { ...REINICIADO, luces: ['servidor/ultimas'] },
    { ...REINICIADO, luces: ['ida/identificador'] },
    {
      ...REINICIADO,
      mira: 'identificador',
      respuesta: 'rechazo',
      luces: ['servidor/exportado', 'ida/identificador'],
    },
    {
      ...REINICIADO,
      devuelve: 'excepción',
      respuesta: 'rechazo',
      donde: { ida: 'servidor', vuelta: 'cliente' },
      luces: ['cliente/usuario'],
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

// — Los paquetes ————————————————————————————————————————————————————————————————————————————————————————————————

interface Campo {
  readonly campo: string;
  readonly nombre: string;
  readonly bytes: readonly string[];
}

const hex = (texto: string): readonly string[] => texto.split(' ');

/** La cabecera, igual en los dos paquetes menos el primer byte. Son tres filas de ocho. */
const cabecera = (clase: string, acuse: string): readonly Campo[] => [
  { campo: 'clase', nombre: 'clase', bytes: [clase] },
  { campo: 'acuse', nombre: 'acuse', bytes: [acuse] },
  { campo: 'procedimiento', nombre: 'función', bytes: hex('00 00') },
  { campo: 'quien', nombre: 'quién llama', bytes: hex('00 07 00 01') },
  { campo: 'conversacion', nombre: 'conversación', bytes: hex('00 00 00 01') },
  { campo: 'numero', nombre: 'número', bytes: hex('00 00 00 01') },
  { campo: 'fila', nombre: 'fila', bytes: hex('00 00 00 00') },
  { campo: 'identificador', nombre: 'identificador', bytes: hex('00 00 03 e8') },
];

export const CAMPOS = {
  ida: (repetida: boolean): readonly Campo[] => [
    ...cabecera('01', repetida ? '01' : '00'),
    { campo: 'datos', nombre: 'argumentos', bytes: hex('00 00 00 03 61 6e 61') },
  ],
  vuelta: (respuesta: Estado['respuesta']): readonly Campo[] => [
    ...cabecera(respuesta === 'rechazo' ? '05' : '02', '00'),
    { campo: 'butaca', nombre: 'butaca', bytes: hex('00 00 00 01') },
  ],
};

const MESA = 0.3;
const VIA = 0.2;
const POR_FILA = 8;
const BYTE = { ancho: 1.5, fondo: 1.5, alto: 0.6, paso: 1.6, fila: 1.7 } as const;
const BANDEJA = { ancho: POR_FILA * BYTE.paso + 0.7, fondo: 8.6, alto: 0.4 } as const;
const VIAS: Readonly<Record<Paquete, number>> = { ida: 4.4, vuelta: -4.4 };
const HOLGURA = 1;
const EN_LA_VIA: Readonly<Record<Sitio, number>> = { cliente: -HOLGURA, medio: 0, servidor: HOLGURA };
const SUELO_DE_BANDEJA = MESA + VIA + BANDEJA.alto;

const dondeEsta = (cual: Paquete, { donde }: Estado): V3 => [
  EN_LA_VIA[donde[cual]],
  SUELO_DE_BANDEJA,
  VIAS[cual],
];

/** El nombre de una cosa, en una etiqueta de papel. Impreso en lo oscuro, unas veces sale en blanco y otras en negro. */
const etiqueta = (id: string, pieza: IdPieza, en: V3, texto: string, mas: Mas): Solido =>
  caja(id, pieza, en, [anchoDeLetra(texto, 0.95) + 0.5, 0.08, 1.35], 'papel', {
    impresos: [letra(texto, 1.05, [0, 0], { letra: 'interfaz' })],
    ...mas,
  });

/** El sitio de un byte en su bandeja, contado desde el centro de ella. */
const enSuCasilla = (byte: number): readonly [number, number] => [
  ((byte % POR_FILA) - (POR_FILA - 1) / 2) * BYTE.paso,
  (Math.floor(byte / POR_FILA) - 1.5) * BYTE.fila - 0.55,
];

/** Un campo de un paquete. Sin rellenar se lee su nombre, y los bytes están guardados dentro de la bandeja. */
function campo(
  { campo: cual, nombre, bytes }: Campo,
  desde: number,
  {
    pieza,
    id,
    en: [x, y, z],
    lleno,
    luz,
    lugar,
    sube,
  }: { pieza: IdPieza; id: string; en: V3; lleno: boolean; luz: number; lugar: number; sube: number },
): readonly Solido[] {
  const dato = cual === 'datos' || cual === 'butaca';
  const [x0, z0] = enSuCasilla(desde);
  const enEsta = Math.min(bytes.length, POR_FILA);
  const ancho = enEsta * BYTE.paso - 0.13;
  const cuerpo = Math.min(0.72, (ancho - 0.1) / (nombre.length * 0.62));
  return [
    caja(
      `${id}/fondo`,
      pieza,
      [x + x0 + ((enEsta - 1) * BYTE.paso) / 2, y, z + z0],
      [ancho, 0.08, BYTE.fondo],
      'papel',
      {
        tono: 0.2,
        impresos: lleno ? [] : [letra(nombre, cuerpo, [0, 0], { letra: 'interfaz' })],
        aparte: [0, sube, 0],
        turno: 0,
      },
    ),
    ...bytes.map((byte, i): Solido => {
      const [bx, bz] = enSuCasilla(desde + i);
      return caja(
        `${id}/${String(i)}`,
        pieza,
        [x + bx, lleno ? y + 0.08 : y - BANDEJA.alto + 0.05, z + bz],
        [BYTE.ancho, lleno ? BYTE.alto : 0.2, BYTE.fondo],
        dato ? 'cobre' : lugar % 2 === 0 ? 'carton' : 'papel',
        {
          tono: dato && desde + i < 28 ? 0.35 : 0.1,
          luz: lleno ? luz : 0,
          impresos: lleno ? [letra(byte, 1.12)] : [],
          // Se levanta entera la cabecera, y en la bandeja se queda lo que ha puesto el usuario.
          aparte: [0, sube + (lleno && !dato ? 2.1 : 0), 0],
          turno: 0.4,
        },
      );
    }),
  ];
}

function paquete(cual: Paquete, estado: Estado): readonly Solido[] {
  const en = dondeEsta(cual, estado);
  const { luces, bytes, cabecera: puesta, respuesta, repetida = false } = estado;
  const campos = cual === 'ida' ? CAMPOS.ida(repetida) : CAMPOS.vuelta(respuesta);
  const lleno = (uno: string): boolean => {
    if (cual === 'ida') return uno === 'datos' ? bytes : puesta;
    return uno === 'butaca' ? respuesta === 'resultado' : respuesta !== 'nada';
  };
  const rotulo = cual === 'ida' ? 'llamada, 31 bytes' : 'resultado, 28 bytes';
  // Al despiezar se levanta de su vía el que está detrás, y así el de delante no le tapa el rótulo.
  const sube = cual === 'ida' ? 0 : 1.6;
  let desde = 0;
  return [
    caja(
      cual,
      cual,
      [en[0], en[1] - BANDEJA.alto, en[2]],
      [BANDEJA.ancho, BANDEJA.alto, BANDEJA.fondo],
      'laca',
      {
        tono: 0.1,
        aparte: [0, sube, 0],
        turno: 0,
      },
    ),
    etiqueta(`${cual}-rotulo`, cual, [en[0], en[1], en[2] + BANDEJA.fondo / 2 - 0.85], rotulo, {
      aparte: [0, sube, 0],
      turno: 0,
    }),
    ...campos.flatMap((uno, lugar) => {
      const pieza =
        cual === 'ida' ? `ida/${uno.campo}` : uno.campo === 'butaca' ? 'vuelta/butaca' : 'vuelta/cabecera';
      const suyos = campo(uno, desde, {
        pieza,
        id: `${cual}/${uno.campo}`,
        en,
        lleno: lleno(uno.campo),
        luz: luces.includes(cual) || luces.includes(pieza) ? 1 : 0,
        lugar,
        sube,
      });
      desde += uno.bytes.length;
      return suyos;
    }),
  ];
}

/** La vía de cada paquete, de una máquina a la otra. */
const LARGO_DE_VIA = BANDEJA.ancho + 2 * HOLGURA + 0.4;
const vias = (['ida', 'vuelta'] as const).flatMap((cual): readonly Solido[] => [
  {
    ...caja(
      `${cual}-traviesas`,
      null,
      [-LARGO_DE_VIA / 2 + 0.6, MESA, VIAS[cual]],
      [0.55, VIA / 2, 6.6],
      'carton',
      { tono: -0.45, turno: 0 },
    ),
    copias: { cuantas: [12, 1, 1], paso: [(LARGO_DE_VIA - 1.2) / 11, 0, 0] },
  },
  {
    ...caja(
      `${cual}-railes`,
      null,
      [0, MESA + VIA / 2, VIAS[cual] - 2.6],
      [LARGO_DE_VIA, VIA / 2, 0.3],
      'estaño',
      { turno: 0 },
    ),
    copias: { cuantas: [1, 1, 2], paso: [0, 0, 5.2] },
  },
]);

// — Las dos máquinas ————————————————————————————————————————————————————————————————————————————————————————————

const TORRE = { ancho: 10.6, planta: 0.5, sube: 1.15, atras: -8.4, escalon: 5.1, base: 0.45 } as const;
const HUECO = LARGO_DE_VIA / 2;
const CENTRO: Readonly<Record<Lado, number>> = {
  cliente: -HUECO - TORRE.ancho / 2,
  servidor: HUECO + TORRE.ancho / 2,
};
const PISOS = ['red', 'cabo', 'arriba'] as const;
type Piso = (typeof PISOS)[number];

/** La cara de arriba de un piso, y el centro de su escalón. */
const alturaDe = (piso: Piso): number => MESA + TORRE.base + TORRE.planta + TORRE.sube * PISOS.indexOf(piso);
const escalonDe = (piso: Piso): number =>
  TORRE.atras + TORRE.escalon * (PISOS.length - PISOS.indexOf(piso) - 0.5);
const enElPiso = (lado: Lado, piso: Piso, x: number, y = 0, z = 0): V3 => [
  CENTRO[lado] + x,
  alturaDe(piso) + y,
  escalonDe(piso) + z,
];
/** Al despiezar, cada piso se levanta con todo lo que lleva encima. */
const alSubir = (piso: Piso, mas = 0): Mas => ({
  aparte: [0, 1.6 * PISOS.indexOf(piso) + mas, 0],
  turno: 0.2 * PISOS.indexOf(piso),
});

const piezaDe = (lado: Lado, piso: Piso): IdPieza =>
  `${lado}/${piso === 'arriba' ? (lado === 'cliente' ? 'usuario' : 'taquilla') : piso}`;

/** El armario, con un escalón por piso y su nombre delante, y las tres piezas puestas encima. */
const maquina = (lado: Lado): readonly Solido[] => [
  caja(lado, lado, [CENTRO[lado], MESA, 0], [TORRE.ancho + 0.4, TORRE.base, 17.6], 'plastico', {
    tono: 0.5,
    turno: 0,
  }),
  etiqueta(`${lado}-rotulo`, lado, [CENTRO[lado], MESA + TORRE.base, 7.95], lado, { turno: 0 }),
  ...PISOS.flatMap((piso, i): readonly Solido[] => [
    ...(i === 0
      ? []
      : [
          caja(
            `${lado}-escalon-${String(i)}`,
            lado,
            [CENTRO[lado], MESA + TORRE.base, escalonDe(piso)],
            [TORRE.ancho, TORRE.sube * i, TORRE.escalon],
            'plastico',
            { tono: 0.2, turno: 0 },
          ),
        ]),
    caja(
      `${lado}-${piso}`,
      piezaDe(lado, piso),
      enElPiso(lado, piso, 0, -TORRE.planta),
      [TORRE.ancho, TORRE.planta, TORRE.escalon],
      piso === 'red' ? 'laca' : piso === 'cabo' ? 'carton' : 'papel',
      { tono: piso === 'red' ? 0.2 : -0.1, ...alSubir(piso) },
    ),
  ]),
];

const CUERPO = 1.08;
/** Lo que se pasa a la función, escrito como en el programa. */
const NOMBRE = JSON.stringify('ana');
/** Lo que mide a lo ancho una ficha de un renglón, con el margen justo. */
const loQuePide = (texto: string): number => anchoDeLetra(texto, CUERPO) + 0.55;

/** Una ficha en un piso. Si no hay nada que decir se queda en blanco, y es más fina. */
function ficha(
  id: string,
  pieza: IdPieza,
  en: V3,
  { texto, ancho = loQuePide(texto) }: { texto: string; ancho?: number },
  { luz = 0, ...mas }: Mas,
): Solido {
  const vacia = texto === '';
  return caja(id, pieza, en, [ancho, vacia ? 0.08 : 0.3, 1.9], vacia ? 'carton' : 'papel', {
    luz: vacia ? luz * 0.5 : luz,
    impresos: vacia ? [] : [letra(texto, CUERPO)],
    ...mas,
  });
}

/** Quien llama, lo que ha escrito y lo que le devuelven. */
const usuario = ({ devuelve, luces }: Estado): readonly Solido[] => {
  const pieza = 'cliente/usuario';
  const luz = luces.includes(pieza) ? 1 : 0;
  const en = (y: number): V3 => enElPiso('cliente', 'arriba', -3.9, y, -1.15);
  const comun = { pieza, material: 'cobre', ...alSubir('arriba') } as const;
  return [
    { ...comun, id: 'usuario-pie', forma: 'cilindro', en: en(0), mide: [2.1, 0.4, 2.1] },
    { ...comun, id: 'usuario-cuerpo', forma: 'cilindro', en: en(0.4), mide: [1.2, 1.5, 1.2] },
    { ...comun, id: 'usuario-cabeza', forma: 'esfera', en: en(1.65), mide: [1.4, 1.4, 1.4], tono: 0.15 },
    ficha(
      'usuario-dice',
      pieza,
      enElPiso('cliente', 'arriba', 0, 0, 1.25),
      { texto: `compra(${NOMBRE})` },
      { luz, ...alSubir('arriba', 0.5) },
    ),
    ficha(
      'usuario-recibe',
      pieza,
      enElPiso('cliente', 'arriba', 1.55, 0, -1.15),
      { texto: devuelve, ancho: loQuePide('excepción') },
      { luz, ...alSubir('arriba', 0.5) },
    ),
  ];
};

/** Un cabo pasa de una cosa a la otra: el nombre a bytes en el cliente, y al revés en el servidor. */
function cabo(lado: Lado, hecho: boolean, luz: number): readonly Solido[] {
  const pieza = `${lado}/cabo`;
  const bytes = '61 6e 61';
  const [de, a] = lado === 'cliente' ? [NOMBRE, bytes] : [bytes, NOMBRE];
  const mas = alSubir('cabo', 0.5);
  const x0 = -TORRE.ancho / 2 + 0.6 + loQuePide(de) / 2;
  const x1 = TORRE.ancho / 2 - 0.6 - loQuePide(a) / 2;
  return [
    ficha(
      `${lado}-cabo-de`,
      pieza,
      enElPiso(lado, 'cabo', x0, 0, -1.2),
      { texto: hecho ? de : '', ancho: loQuePide(de) },
      { luz, ...mas },
    ),
    ...flecha(
      `${lado}-cabo-pasa`,
      pieza,
      enElPiso(lado, 'cabo', x0 + loQuePide(de) / 2, 0.2, -1.2),
      enElPiso(lado, 'cabo', x1 + loQuePide(a) / 2 - 0.9, 0.35, 0.35),
      { arco: 0.9, radio: 0.1, tendida: hecho },
      { luz: hecho ? luz : 0, ...mas },
    ),
    ficha(
      `${lado}-cabo-a`,
      pieza,
      enElPiso(lado, 'cabo', x1, 0, 1.25),
      { texto: hecho ? a : '', ancho: loQuePide(a) },
      { luz, ...mas },
    ),
  ];
}

/** El que lleva los paquetes del cliente tiene un cronómetro: si no hay noticias, repite. */
const cronometro = (): readonly Solido[] => {
  const pieza = 'cliente/red';
  const en = enElPiso('cliente', 'red', -2.9);
  const marca = (angulo: number, r: number): V3 => [
    en[0] + Math.sin(angulo) * r,
    en[1] + 0.52,
    en[2] - Math.cos(angulo) * r,
  ];
  return [
    { id: 'cronometro', pieza, forma: 'cilindro', en, mide: [3.7, 0.4, 3.7], material: 'estaño' },
    {
      id: 'cronometro-esfera',
      pieza,
      forma: 'cilindro',
      en: [en[0], en[1] + 0.4, en[2]],
      mide: [3.2, 0.08, 3.2],
      material: 'papel',
      tono: 0.4,
    },
    caja('cronometro-boton', pieza, [en[0], en[1] + 0.05, en[2] - 2.05], [0.7, 0.3, 0.5], 'estaño'),
    {
      id: 'cronometro-aguja',
      pieza,
      forma: 'hilo',
      en: marca(0, 0),
      hasta: marca(1.05, 1.35),
      radio: 0.08,
      material: 'cobre',
    },
    ...[0, 3, 6, 9].map((hora): Solido => {
      const angulo = (hora / 12) * 2 * Math.PI;
      return {
        id: `cronometro-marca-${String(hora)}`,
        pieza,
        forma: 'hilo',
        en: marca(angulo, 1.25),
        hasta: marca(angulo, 1.5),
        radio: 0.05,
        material: 'resina',
      };
    }),
    ...(['espera', 'repite'] as const).map((texto, i) =>
      ficha(`cliente-red-${texto}`, pieza, enElPiso('cliente', 'red', 2.5, 0, -1.1 + i * 2.2), { texto }, {}),
    ),
  ];
};

/** Las dos tablas del servidor. Cada una es una fila de casillas. */
const TABLAS = {
  exportado: { z: -1.1, anchos: [1.25, 5.9, 2.95] },
  ultimas: { z: 1.1, anchos: [2.95, 1.25, 5.9] },
} as const;

function enLaTabla(cual: keyof typeof TABLAS, casilla: number): V3 {
  const { z, anchos } = TABLAS[cual];
  const antes = anchos.slice(0, casilla).reduce((suma, uno) => suma + uno + 0.1, 0);
  return enElPiso('servidor', 'red', -TORRE.ancho / 2 + 0.15 + antes + (anchos[casilla] ?? 0) / 2, 0, z);
}

function tablas({ apuntada, reloj, luces }: Estado): readonly Solido[] {
  const fila = (cual: keyof typeof TABLAS, textos: readonly string[]): readonly Solido[] =>
    textos.map((texto, i) =>
      ficha(
        `${cual}-${String(i)}`,
        `servidor/${cual}`,
        enLaTabla(cual, i),
        { texto, ancho: TABLAS[cual].anchos[i] ?? 0 },
        { luz: luces.includes(`servidor/${cual}`) ? 1 : 0, aparte: [0, 0.9, 0], turno: 0.3 },
      ),
    );
  const hay = apuntada !== 'nada';
  return [
    ...fila('exportado', ['0', 'Taquilla', String(reloj)]),
    ...fila('ultimas', [hay ? '7, 1' : '', hay ? '1' : '', apuntada === 'acabada' ? 'butaca 1' : '']),
  ];
}

/** Del campo del paquete a la tabla en la que se busca. */
function hilos(estado: Estado): readonly Solido[] {
  const [x, y, z] = dondeEsta('ida', estado);
  const { mira } = estado;
  const de = (byte: number): V3 => {
    const [bx, bz] = enSuCasilla(byte);
    return [x + bx + BYTE.ancho / 2, y + 0.4, z + bz];
  };
  const a = (cual: keyof typeof TABLAS, casilla: number): V3 => {
    const [tx, ty, tz] = enLaTabla(cual, casilla);
    return [tx - (TABLAS[cual].anchos[casilla] ?? 0) / 2, ty + 0.2, tz];
  };
  const uno = (id: string, pieza: IdPieza, desde: V3, hasta: V3, tendida: boolean): readonly Solido[] =>
    flecha(id, pieza, desde, hasta, { tendida, arco: 0.7, radio: 0.09 }, { luz: 0, turno: 0.4 });
  return [
    ...uno('busca-quien', 'ida/quien', de(7), a('ultimas', 0), mira === 'quien' || mira === 'los-dos'),
    ...uno(
      'busca-fila',
      'ida/identificador',
      de(23),
      a('exportado', 0),
      mira === 'identificador' || mira === 'los-dos',
    ),
  ];
}

/** La taquilla, con su mostrador y su toldo, y la entrada que vende. */
function taquilla({ vendida, luces }: Estado): readonly Solido[] {
  const pieza = 'servidor/taquilla';
  const luz = luces.includes(pieza) ? 1 : 0;
  const en = (x: number, y: number, z: number): V3 => enElPiso('servidor', 'arriba', x - 2.7, y, z);
  const mas = alSubir('arriba');
  const tiras = 7;
  const tira = 0.72;
  const lado = (tiras * tira) / 2 - 0.25;
  return [
    caja('taquilla-pared', pieza, en(0, 0, -1.9), [tiras * tira, 3, 0.3], 'carton', { tono: -0.2, ...mas }),
    ...[-1, 1].map((cual) =>
      caja(`taquilla-lado-${String(cual)}`, pieza, en(cual * lado, 0, -0.6), [0.3, 3, 2.3], 'carton', {
        tono: -0.1,
        ...mas,
      }),
    ),
    caja('taquilla-mostrador', pieza, en(0, 0, 0.4), [2 * lado - 0.3, 1.3, 0.6], 'carton', {
      tono: 0.2,
      ...mas,
    }),
    ...Array.from({ length: tiras }, (_, i) =>
      caja(
        `taquilla-toldo-${String(i)}`,
        pieza,
        en((i - (tiras - 1) / 2) * tira, 2.95, -0.2),
        [tira, 0.14, 2.9],
        i % 2 === 0 ? 'cobre' : 'papel',
        { giro: [22, 0, 0], ...mas },
      ),
    ),
    ...['butaca', '1'].map((texto, i) =>
      ficha(
        `entrada-${String(i)}`,
        pieza,
        enElPiso('servidor', 'arriba', 3, 0, -1.05 + i * 1.95),
        { texto: vendida ? texto : '', ancho: 4.5 },
        { luz, ...alSubir('arriba', 0.5) },
      ),
    ),
  ];
}

function solidosDe(estado: Estado): readonly Solido[] {
  const { luces, bytes, sacado } = estado;
  const si = (pieza: IdPieza): number => (luces.includes(pieza) ? 1 : 0);
  return [
    caja('mesa', null, [0, 0, 0], [2 * (HUECO + TORRE.ancho) + 0.9, MESA, 18.2], 'papel', {
      tono: -0.1,
      turno: 0,
    }),
    ...vias,
    ...maquina('cliente'),
    ...maquina('servidor'),
    ...usuario(estado),
    ...cabo('cliente', bytes, si('cliente/cabo')),
    ...cronometro(),
    ...cabo('servidor', sacado, si('servidor/cabo')),
    ...tablas(estado),
    ...taquilla(estado),
    ...paquete('vuelta', estado),
    ...paquete('ida', estado),
    ...hilos(estado),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: 0, altura: 51 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
