/**
 * Los dieciséis números de Goldberg clavados en una regla, a escala.
 *
 * Cada ventana es una bandeja que mide lo que mide en la recta, y lleva cuatro clavijas. Delante corre una regla del
 * 0 al 8, y de cada clavija sale una aguja que señala su sitio. En el hueco del cero, las clavijas de los
 * subnormales están hundidas hasta que el formato las admite.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Si el formato tiene subnormales o si todo lo que cae en el hueco va al 0. */
  readonly modo: 'a-cero' | 'gradual';
  /** Lo que se quiere guardar, si hay algo. */
  readonly dato: number | null;
  /** Si ya se ha llevado al número más cercano. */
  readonly guardado: boolean;
  /** Si se está enseñando la resta de 0,625 y 0,5. */
  readonly resta: boolean;
  /** Lo que se ha contado ya: los números sueltos, las bandejas en las que van o también lo que los separa. */
  readonly visto: 'numeros' | 'bandejas' | 'todo';
  /** Si se está mirando el cero. */
  readonly cero: boolean;
}

const MAYOR = 7;
const CIFRAS = 4;
/** El exponente de cada ventana. */
export const VENTANAS = [-1, 0, 1, 2] as const;
export interface Numero {
  readonly valor: number;
  /** Su sitio en la ventana, de 0 a 3. */
  readonly fraccion: number;
}
export const numerosDe = (exponente: number): readonly Numero[] =>
  Array.from({ length: CIFRAS }, (_, fraccion) => ({
    valor: 2 ** exponente * (1 + fraccion / CIFRAS),
    fraccion,
  }));
const NORMALES = VENTANAS.flatMap(numerosDe);
/** El significando empieza por 0 y el exponente es el de la primera ventana. */
export const SUBNORMALES: readonly Numero[] = [1, 2, 3].map((fraccion) => ({
  valor: 2 ** VENTANAS[0] * (fraccion / CIFRAS),
  fraccion,
}));
const EL_CERO: Numero = { valor: 0, fraccion: 0 };

/** El número del formato más cercano. Con empate, el de fracción par. `Infinity` si se pasa. */
export function guardar(dato: number, modo: Estado['modo']): number {
  // Sin subnormales, todo lo que cae en el hueco va al 0, también lo que está más cerca del 0,5.
  if (modo === 'a-cero' && dato < 2 ** VENTANAS[0]) return 0;
  // Detrás del 7 se hace como si hubiera un 8, y su fracción sería la primera de una ventana.
  const todos = [EL_CERO, ...SUBNORMALES, ...NORMALES, { valor: MAYOR + 1, fraccion: 0 }];
  const elegido = todos.reduce((mejor, uno) => {
    const [antes, ahora] = [Math.abs(mejor.valor - dato), Math.abs(uno.valor - dato)];
    return ahora < antes || (ahora === antes && uno.fraccion % 2 === 0) ? uno : mejor;
  });
  return elegido.valor > MAYOR ? Infinity : elegido.valor;
}

const quieto = (modo: Estado['modo'], visto: Estado['visto'] = 'todo'): Estado => ({
  modo,
  dato: null,
  guardado: false,
  resta: false,
  visto,
  cero: false,
});
const restando = (modo: Estado['modo']): Estado => ({
  ...quieto(modo),
  dato: 0.125,
  guardado: true,
  resta: true,
});
const con = (dato: number, guardado: boolean): Estado => ({ ...quieto('gradual'), dato, guardado });

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'llenar-el-hueco': [
    quieto('a-cero', 'numeros'),
    quieto('a-cero', 'bandejas'),
    quieto('a-cero'),
    restando('a-cero'),
    quieto('gradual'),
    { ...quieto('gradual'), cero: true },
    restando('gradual'),
  ],
  'guardar-tres-coma-dos': [con(3.2, false), con(3.2, true), con(6.5, false), con(6.5, true)],
  doblar: [0.625, 1.25, 2.5, 5, 10].map((dato) => con(dato, true)),
};
export const REPOSO = quieto('gradual');

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)] ?? [], paso)) satisfies EstadoDelPaso<Estado>;

export const escrito = (valor: number): string =>
  valor === Infinity ? '∞' : String(valor).replace('.', ',').replace('-', '−');

/* ---- Medidas, en centímetros de papel ---- */

const POR_UNIDAD = 4;
const xDe = (valor: number): number => (valor - 4) * POR_UNIDAD;
const Z = { bandejas: -3, regla: 2.6, cuentas: 7.4 } as const;
const BANDEJA = { alto: 0.35, fondo: 5.4 } as const;
const CLAVIJA = { grueso: 0.34, alto: 2.2, hundida: 0.06 } as const;
const REGLA = { alto: 0.3, fondo: 2 } as const;
const INFINITO: V3 = [xDe(8) + 3, 0, Z.bandejas];

const ANCHO_DE_LETRA = 0.6;
/** El cuerpo con el que un texto cabe en ese ancho, sin pasar de lo que se lee cómodo. */
const cuerpoPara = (texto: string, ancho: number, mayor: number): number =>
  Math.min(mayor, (0.94 * ancho) / (texto.length * ANCHO_DE_LETRA));

interface Clavija {
  readonly id: string;
  readonly pieza: string;
  readonly numero: Numero;
  /** Lo que hay hasta la más cercana. */
  readonly separacion: number;
  readonly hundida: boolean;
  readonly luz: number;
  readonly turno: number;
  /** El puesto de su bandeja. Al despiezar sube lo que suba ella y un poco más. */
  readonly puesto: number;
}

/** Lo que sube de más cada bandeja, para que se vean una detrás de otra. */
const ESCALON = 0.5;
const OCTAVO = 1 / 8;

/** La clavija, el papel con su valor y la aguja que lo señala en la regla. */
function clavar({ id, pieza, numero, separacion, hundida, luz, turno, puesto }: Clavija): readonly Solido[] {
  const x = xDe(numero.valor);
  const texto = escrito(numero.valor);
  // Donde van de octavo en octavo, uno de cada dos se retrasa y así cada papel tiene el doble de sitio.
  const ancho = Math.min(2, Math.max(separacion, 2 * OCTAVO) * POR_UNIDAD * 0.94);
  const retraso = (numero.valor / OCTAVO) % 2 === 1 ? 0.85 : 0;
  const atras = Z.bandejas - 1;
  return [
    {
      id: `clavija-${id}`,
      pieza,
      forma: 'cilindro',
      en: [x, BANDEJA.alto, atras],
      mide: [CLAVIJA.grueso, hundida ? CLAVIJA.hundida : CLAVIJA.alto, CLAVIJA.grueso],
      material: 'oro',
      luz,
      aparte: [0, 1.6 + ESCALON * puesto, 0],
      turno,
    },
    {
      id: `papel-${id}`,
      pieza,
      forma: 'caja',
      en: [x, BANDEJA.alto, Z.bandejas + 1.2 - retraso],
      mide: [ancho, 0.05, 0.7],
      material: 'papel',
      aparte: [0, 1.3 + ESCALON * puesto, 0],
      turno,
      impresos: hundida
        ? []
        : [{ texto, en: [0, 0], cuerpo: cuerpoPara(texto, ancho, 0.55), letra: 'codigo' }],
    },
    {
      id: `aguja-${id}`,
      pieza,
      forma: 'caja',
      en: [x, REGLA.alto, Z.regla - 0.55],
      mide: [0.07, hundida ? 0.02 : 0.34, 0.9],
      material: 'cobre',
      luz,
      aparte: [0, 0.8, 0],
      turno,
    },
  ];
}

const LA_RECTA: readonly Solido[] = [
  {
    id: 'regla',
    pieza: 'recta',
    forma: 'caja',
    en: [0, 0, Z.regla],
    mide: [8 * POR_UNIDAD + 1, REGLA.alto, REGLA.fondo],
    material: 'aluminio',
    impresos: Array.from({ length: 9 }, (_, valor) => ({
      texto: String(valor),
      en: [xDe(valor), 0.62] as const,
      cuerpo: 0.6,
    })),
  },
  {
    id: 'octavos',
    pieza: 'recta',
    forma: 'caja',
    en: [xDe(0), REGLA.alto, Z.regla + 0.1],
    mide: [0.04, 0.04, 0.3],
    material: 'tungsteno',
    copias: { cuantas: [8 * 8 + 1, 1, 1], paso: [POR_UNIDAD / 8, 0, 0] },
  },
];

const bandeja = (
  exponente: (typeof VENTANAS)[number],
  cual: number,
  visto: Estado['visto'],
): readonly Solido[] => {
  const [conRotulo, conCalibre] = [visto !== 'numeros', visto === 'todo'];
  const [desde, hasta] = [2 ** exponente, 2 ** (exponente + 1)];
  const ancho = (hasta - desde) * POR_UNIDAD;
  const separacion = desde / CIFRAS;
  const rotulo = `${escrito(desde)} a ${escrito(hasta)}`;
  // La primera clavija está en el borde, así que la bandeja empieza un poco antes.
  const x = xDe(desde) + ancho / 2 - 0.22;
  const paso = separacion * POR_UNIDAD;
  const texto = escrito(separacion);
  return [
    {
      id: `bandeja-${String(cual)}`,
      pieza: 'ventana',
      forma: 'caja',
      en: [x, 0, Z.bandejas],
      mide: [ancho - 0.06, BANDEJA.alto, BANDEJA.fondo],
      material: 'carton',
      tono: conRotulo ? (cual % 2 === 0 ? 0.35 : -0.35) : 0,
      aparte: [0, 0.6 + ESCALON * cual, 0],
      turno: 0.2 + 0.1 * cual,
      impresos: conRotulo ? [{ texto: rotulo, en: [0, 2.2], cuerpo: cuerpoPara(rotulo, ancho, 0.75) }] : [],
    },
    {
      id: `calibre-${String(cual)}`,
      pieza: 'separacion',
      forma: 'caja',
      en: [xDe(desde) + paso / 2, BANDEJA.alto + CLAVIJA.alto + 0.1, Z.bandejas - 1],
      // Hasta que se habla de él, es una mota entre las dos clavijas.
      mide: conCalibre ? [paso, 0.12, 0.7] : [0.04, 0.02, 0.04],
      material: 'cobre',
      aparte: [0, 2.6 + ESCALON * cual, 0],
      turno: 0.1,
      impresos: conCalibre
        ? [{ texto, en: [0, 0], cuerpo: cuerpoPara(texto, paso, 0.5), letra: 'codigo' }]
        : [],
    },
  ];
};

/** Lo que vale la resta, que es la distancia entre los dos primeros números. */
const [PRIMERO, SEGUNDO] = [0.5, 0.625] as const;

function numeros({ resta, visto }: Estado): readonly Solido[] {
  return VENTANAS.flatMap((exponente, cual) => [
    ...bandeja(exponente, cual, visto),
    ...numerosDe(exponente).flatMap((numero) =>
      clavar({
        id: `${String(cual)}-${String(numero.fraccion)}`,
        pieza: 'numero',
        numero,
        // El primero tiene al de detrás a la mitad de distancia, porque está en la ventana anterior.
        separacion: 2 ** exponente / CIFRAS / (cual > 0 && numero.fraccion === 0 ? 2 : 1),
        hundida: false,
        luz: resta && (numero.valor === PRIMERO || numero.valor === SEGUNDO) ? 0.8 : 0,
        turno: 0.15 + 0.1 * cual + 0.01 * numero.fraccion,
        puesto: cual,
      }),
    ),
  ]);
}

function hueco({ modo, cero }: Estado): readonly Solido[] {
  const ancho = PRIMERO * POR_UNIDAD;
  const separacion = 2 ** VENTANAS[0] / CIFRAS;
  const vacio = modo === 'a-cero';
  return [
    {
      id: 'foso',
      pieza: 'hueco',
      forma: 'caja',
      en: [xDe(0) + ancho / 2 - 0.22, 0, Z.bandejas],
      mide: [ancho - 0.06, BANDEJA.alto, BANDEJA.fondo],
      material: 'vidrio',
      aparte: [0, 0.6, 0],
      turno: 0.7,
      impresos: vacio
        ? [{ texto: 'vacío', en: [0, 2.2], cuerpo: 0.55 }]
        : [{ texto: '0 a 0,5', en: [0, 2.2], cuerpo: 0.42 }],
    },
    ...clavar({
      id: 'cero',
      pieza: 'cero',
      numero: EL_CERO,
      separacion,
      hundida: false,
      luz: cero ? 1 : 0,
      turno: 0.75,
      puesto: 0,
    }),
    ...SUBNORMALES.flatMap((numero) =>
      clavar({
        id: `subnormal-${String(numero.fraccion)}`,
        pieza: 'subnormales',
        numero,
        separacion,
        hundida: vacio,
        luz: vacio ? 0 : 0.5,
        turno: 0.76 + 0.01 * numero.fraccion,
        puesto: 0,
      }),
    ),
  ];
}

const tarjeta = (id: string, pieza: string, en: V3, ancho: number, texto: string, luz = 0): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide: [ancho, 0.2, 1.9],
  material: 'papel',
  luz,
  aparte: [0, 0.8, 0.8],
  turno: 0.9,
  impresos: [{ texto, en: [0, 0], cuerpo: cuerpoPara(texto, ancho, 0.95), letra: 'codigo' }],
});

function laResta({ modo, resta }: Estado): readonly Solido[] {
  const sale = escrito(guardar(SEGUNDO - PRIMERO, modo));
  const [x, z] = [xDe(1.5), Z.cuentas];
  const hilo = (id: string, valor: number, hasta: number): Solido => ({
    id,
    pieza: 'resta',
    forma: 'hilo',
    en: [xDe(valor), REGLA.alto, Z.regla + REGLA.fondo / 2],
    hasta: [hasta, 0.2, z - 0.95],
    radio: 0.06,
    arco: 0.8,
    material: 'cobre',
    luz: resta ? 1 : 0,
  });
  return [
    tarjeta('cuenta-de-la-resta', 'resta', [x, 0, z], 7, '0,625 − 0,5', resta ? 0.4 : 0),
    tarjeta(
      'resultado-de-la-resta',
      'resta',
      [x + 6.4, 0, z],
      5,
      resta ? `= ${sale}` : '= ?',
      resta ? 0.8 : 0,
    ),
    hilo('hilo-del-medio', PRIMERO, x + 2.4),
    hilo('hilo-del-siguiente', SEGUNDO, x - 1.4),
  ];
}

/** El puesto de la bandeja en la que está un número. Con los del hueco y el infinito, el primero. */
const puestoDe = (valor: number): number =>
  Math.max(
    0,
    VENTANAS.findIndex((exponente) => numerosDe(exponente).some((uno) => uno.valor === valor)),
  );

/** La bola va por la regla hasta su punto exacto, y al guardarla se posa en la clavija más cercana. */
function elDato({ modo, dato, guardado }: Estado): readonly Solido[] {
  const [x, z] = [xDe(6.2), Z.cuentas];
  const sitio = (): V3 => {
    if (dato === null) return [x - 6.2, 0, z];
    if (!guardado) return [xDe(dato), REGLA.alto + 0.05, Z.regla + 0.1];
    const destino = guardar(dato, modo);
    return destino === Infinity
      ? [INFINITO[0], 1.6, INFINITO[2]]
      : [xDe(destino), BANDEJA.alto + CLAVIJA.alto + 0.24, Z.bandejas - 1];
  };
  const texto =
    dato === null
      ? 'ningún dato'
      : guardado
        ? `${escrito(dato)} → ${escrito(guardar(dato, modo))}`
        : escrito(dato);
  return [
    {
      id: 'bola',
      pieza: 'dato',
      forma: 'esfera',
      en: sitio(),
      mide: [0.8, 0.8, 0.8],
      material: 'dato',
      luz: dato === null ? 0 : 1,
      // Puesta en una clavija, sube con ella y queda por encima de su calibre.
      aparte: [0, 3.4 + (guardado && dato !== null ? ESCALON * puestoDe(guardar(dato, modo)) : 0), 0],
      turno: 0,
    },
    tarjeta('tarjeta-del-dato', 'dato', [x, 0, z], 8, texto, dato === null ? 0 : 0.5),
  ];
}

const EL_INFINITO: readonly Solido[] = [
  {
    id: 'tope',
    pieza: 'infinito',
    forma: 'caja',
    en: INFINITO,
    mide: [3, 1.6, 3],
    material: 'tungsteno',
    aparte: [1.4, 0.8, 0],
    turno: 0.6,
    impresos: [{ texto: '∞', en: [0, 0], cuerpo: 1.7, tinta: 'claro' }],
  },
  {
    id: 'raya-del-siete-y-medio',
    pieza: 'infinito',
    forma: 'caja',
    en: [xDe(MAYOR + 0.5), REGLA.alto, Z.regla - 0.6],
    mide: [0.1, 1.5, 0.7],
    material: 'laca',
    aparte: [0, 1.6, 0],
    turno: 0.62,
  },
];

export const montaje = (estado: Estado = REPOSO): Montaje => ({
  metros: 0.01,
  pose: { mira: [1.4, 0, 1.4], distancia: 68, grados: -8, altura: 46 },
  solidos: [
    ...LA_RECTA,
    ...numeros(estado),
    ...hueco(estado),
    ...laResta(estado),
    ...elDato(estado),
    ...EL_INFINITO,
  ],
});
