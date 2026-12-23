/**
 * Los dieciséis números de Goldberg clavados en una regla, a escala.
 *
 * Cada ventana es una bandeja que mide lo que mide en la recta, y lleva cuatro clavijas. Van en cuatro filas, una por
 * fracción: así los números más juntos tienen sitio para su letrero, y al doblar un número la bola corre por la misma
 * fila. Delante hay una regla del 0 al 8, y una aguja señala en ella el sitio de cada clavija. En el hueco del cero,
 * las clavijas de los subnormales están hundidas hasta que el formato las admite.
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
const TODOS: readonly Numero[] = [EL_CERO, ...SUBNORMALES, ...NORMALES];

/** El número del formato más cercano. Con empate, el de fracción par. `Infinity` si se pasa. */
export function guardar(dato: number, modo: Estado['modo']): number {
  // Sin subnormales, todo lo que cae en el hueco va al 0, también lo que está más cerca del 0,5.
  if (modo === 'a-cero' && dato < 2 ** VENTANAS[0]) return 0;
  // Detrás del 7 se hace como si hubiera un 8, y su fracción sería la primera de una ventana.
  const todos = [...TODOS, { valor: MAYOR + 1, fraccion: 0 }];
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
const Z = { bandejas: -5.5, rotulos: -0.6, regla: 3.4, cuentas: 8.2, calibres: -10.1 } as const;
const BANDEJA = { alto: 0.35, fondo: 8.2 } as const;
const CLAVIJA = { grueso: 0.34, alto: 0.9, hundida: 0.06 } as const;
const REGLA = { alto: 0.3, fondo: 2 } as const;
const INFINITO: V3 = [xDe(8) + 3, 0, Z.bandejas];

/** Lo que ocupa cada letra, contando el aire de los lados, en cuerpos. */
const ANCHO_DE_LETRA = 0.64;
const anchoDe = (texto: string, cuerpo: number): number =>
  Math.max(1, texto.length * ANCHO_DE_LETRA) * cuerpo;
/** El cuerpo con el que un texto cabe en ese ancho, sin pasar de lo que se lee cómodo. */
const cuerpoPara = (texto: string, ancho: number, mayor: number): number =>
  Math.min(mayor, ancho / (texto.length * ANCHO_DE_LETRA));

/** La fila de una fracción. Detrás, la de los que acaban en 00. */
const FILA = { primera: -8.2, paso: 2 } as const;
const filaDe = (fraccion: number): number => FILA.primera + fraccion * FILA.paso;
/** Detrás de su letrero. */
const zDeClavija = (fraccion: number): number => filaDe(fraccion) - 0.87;

/** El cuerpo con el que se leen los dieciséis a la vez en un teléfono de 320 px. */
const LETRA_DE_NUMERO = 1.25;
/** Cuánto se corre un letrero para no pisar al de al lado. Ninguno se aparta tanto que deje fuera su clavija. */
const CORRIDO: Readonly<Record<string, number>> = {
  '0,125': -1.9,
  '0,25': -1.3,
  '0,375': -1.7,
  '0,625': 0.2,
  '0,875': 0.4,
  '1,25': 1.4,
  '1,75': 0.6,
};

interface Clavija {
  readonly id: string;
  readonly pieza: string;
  readonly numero: Numero;
  readonly hundida: boolean;
  readonly luz: number;
  readonly turno: number;
  /** El puesto de su bandeja. Al despiezar sube lo que suba ella y un poco más. */
  readonly puesto: number;
}

/** Lo que sube de más cada bandeja, para que se vean una detrás de otra. */
const ESCALON = 0.5;

/** La clavija, el papel con su valor y la aguja que lo señala en la regla. */
function clavar({ id, pieza, numero, hundida, luz, turno, puesto }: Clavija): readonly Solido[] {
  const x = xDe(numero.valor);
  const texto = escrito(numero.valor);
  return [
    {
      id: `clavija-${id}`,
      pieza,
      forma: 'cilindro',
      en: [x, BANDEJA.alto, zDeClavija(numero.fraccion)],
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
      // El de una clavija hundida es una mota delante de ella.
      en: [x + (hundida ? 0 : (CORRIDO[texto] ?? 0)), BANDEJA.alto, filaDe(numero.fraccion)],
      mide: hundida ? [0.3, 0.02, 0.3] : [anchoDe(texto, LETRA_DE_NUMERO), 0.06, 1.3],
      material: 'papel',
      aparte: [0, 1.3 + ESCALON * puesto, 0],
      turno,
      impresos: hundida ? [] : [{ texto, en: [0, 0], cuerpo: LETRA_DE_NUMERO, letra: 'codigo' }],
    },
    {
      id: `aguja-${id}`,
      pieza,
      forma: 'caja',
      en: [x, REGLA.alto, Z.regla - 0.62],
      mide: [0.07, hundida ? 0.02 : 0.34, 0.7],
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
      en: [xDe(valor), 0.5] as const,
      cuerpo: 0.9,
    })),
  },
  {
    id: 'octavos',
    pieza: 'recta',
    forma: 'caja',
    en: [xDe(0), REGLA.alto, Z.regla - 0.1],
    mide: [0.04, 0.04, 0.24],
    material: 'tungsteno',
    copias: { cuantas: [8 * 8 + 1, 1, 1], paso: [POR_UNIDAD / 8, 0, 0] },
  },
];

/**
 * Cada ventana con el sitio de su nombre, que va en el borde de la bandeja. El de la primera no cabe a lo ancho y se
 * adelanta. El número de los calibres más cortos se corre para no pisar al siguiente.
 */
const BANDEJAS = [
  { exponente: -1, ancho: 5.2, delante: 1.7, corrido: -0.35 },
  { exponente: 0, ancho: 3.9, delante: 0, corrido: 0.3 },
  { exponente: 1, ancho: 4, delante: 0, corrido: 0 },
  { exponente: 2, ancho: 4, delante: 0, corrido: 0 },
] as const;
const LETRA_DE_VENTANA = 1.1;

const bandeja = (
  { exponente, ancho: largo, delante, corrido }: (typeof BANDEJAS)[number],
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
  const borde = xDe(desde) - 0.19;
  const paso = separacion * POR_UNIDAD;
  const texto = escrito(separacion);
  const suya = {
    pieza: 'ventana',
    forma: 'caja',
    material: 'carton',
    tono: conRotulo ? (cual % 2 === 0 ? 0.35 : -0.35) : 0,
    aparte: [0, 0.6 + ESCALON * cual, 0],
    turno: 0.2 + 0.1 * cual,
  } as const;
  const delBorde = Z.bandejas + BANDEJA.fondo / 2;
  return [
    {
      ...suya,
      id: `bandeja-${String(cual)}`,
      en: [x, 0, Z.bandejas],
      mide: [ancho - 0.06, BANDEJA.alto, BANDEJA.fondo],
    },
    {
      ...suya,
      id: `rotulo-de-la-bandeja-${String(cual)}`,
      en: [borde + largo / 2, 0, Z.rotulos + delante],
      mide: [largo, BANDEJA.alto, 1.5],
      impresos: conRotulo ? [{ texto: rotulo, en: [0, 0], cuerpo: LETRA_DE_VENTANA }] : [],
    },
    // Lo que une el nombre con su bandeja cuando no está pegado a ella.
    {
      ...suya,
      id: `cuello-de-la-bandeja-${String(cual)}`,
      en: [borde + 0.9, 0, (delBorde + Z.rotulos + delante - 0.75) / 2],
      mide: [1.8, BANDEJA.alto, Math.max(0.02, Z.rotulos + delante - 0.75 - delBorde)],
    },
    {
      id: `calibre-${String(cual)}`,
      pieza: 'separacion',
      forma: 'caja',
      en: [xDe(desde) + paso / 2, 0, Z.calibres],
      // Hasta que se habla de él, es una mota detrás de la primera clavija.
      mide: conCalibre ? [paso, 0.4, 0.6] : [0.04, 0.02, 0.04],
      material: 'cobre',
      aparte: [0, 1.8 + ESCALON * cual, 0],
      turno: 0.1,
    },
    {
      id: `numero-del-calibre-${String(cual)}`,
      pieza: 'separacion',
      forma: 'caja',
      en: [xDe(desde) + paso / 2 + corrido, 0, Z.calibres - 1.15],
      mide: conCalibre ? [anchoDe(texto, 0.95), 0.12, 1.2] : [0.04, 0.02, 0.04],
      material: 'papel',
      aparte: [0, 1.8 + ESCALON * cual, 0],
      turno: 0.1,
      impresos: conCalibre ? [{ texto, en: [0, 0], cuerpo: 0.95, letra: 'codigo' }] : [],
    },
  ];
};

/** Lo que vale la resta, que es la distancia entre los dos primeros números. */
const [PRIMERO, SEGUNDO] = [0.5, 0.625] as const;

function numeros({ resta, visto }: Estado): readonly Solido[] {
  return BANDEJAS.flatMap((una, cual) => [
    ...bandeja(una, cual, visto),
    ...numerosDe(una.exponente).flatMap((numero) =>
      clavar({
        id: `${String(cual)}-${String(numero.fraccion)}`,
        pieza: 'numero',
        numero,
        hundida: false,
        luz: resta && (numero.valor === PRIMERO || numero.valor === SEGUNDO) ? 0.8 : 0,
        turno: 0.15 + 0.1 * cual + 0.01 * numero.fraccion,
        puesto: cual,
      }),
    ),
  ]);
}

const LARGO_DEL_FOSO = 5.2;

function hueco({ modo, cero }: Estado): readonly Solido[] {
  const ancho = PRIMERO * POR_UNIDAD;
  const vacio = modo === 'a-cero';
  const suyo = {
    pieza: 'hueco',
    forma: 'caja',
    material: 'vidrio',
    aparte: [0, 0.6, 0],
    turno: 0.7,
  } as const;
  return [
    {
      ...suyo,
      id: 'foso',
      en: [xDe(0) + ancho / 2 - 0.22, 0, Z.bandejas],
      mide: [ancho - 0.06, BANDEJA.alto, BANDEJA.fondo],
    },
    {
      ...suyo,
      id: 'rotulo-del-foso',
      en: [xDe(0) + ancho - 0.25 - LARGO_DEL_FOSO / 2, 0, Z.rotulos],
      mide: [LARGO_DEL_FOSO, BANDEJA.alto, 1.5],
      impresos: [{ texto: vacio ? 'vacío' : '0 a 0,5', en: [0, 0], cuerpo: LETRA_DE_VENTANA }],
    },
    // Los letreros de los subnormales no caben en el foso y se apoyan aquí, a su izquierda.
    {
      ...suyo,
      id: 'apoyo-del-foso',
      en: [xDe(0) - 2.05, 0, filaDe(2)],
      mide: [3.6, BANDEJA.alto, 5.4],
      tono: -0.4,
    },
    ...clavar({
      id: 'cero',
      pieza: 'cero',
      numero: EL_CERO,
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
    if (!guardado) return [xDe(dato), REGLA.alto + 0.05, Z.regla - 0.1];
    const destino = guardar(dato, modo);
    if (destino === Infinity) return [INFINITO[0], 1.6, INFINITO[2] - 0.9];
    const { fraccion } = TODOS.find(({ valor }) => valor === destino) ?? EL_CERO;
    return [xDe(destino), BANDEJA.alto + CLAVIJA.alto + 0.02, zDeClavija(fraccion)];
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
    impresos: [{ texto: '∞', en: [0, 0.4], cuerpo: 1.7, tinta: 'claro' }],
  },
  {
    id: 'raya-del-siete-y-medio',
    pieza: 'infinito',
    forma: 'caja',
    en: [xDe(MAYOR + 0.5), REGLA.alto, Z.regla - 0.62],
    mide: [0.1, 1.5, 0.7],
    material: 'laca',
    aparte: [0, 1.6, 0],
    turno: 0.62,
  },
];

export const montaje = (estado: Estado = REPOSO): Montaje => ({
  metros: 0.01,
  pose: { mira: [0.6, 0, -1.2], distancia: 74, grados: -8, altura: 50 },
  solidos: [
    ...LA_RECTA,
    ...numeros(estado),
    ...hueco(estado),
    ...laResta(estado),
    ...elDato(estado),
    ...EL_INFINITO,
  ],
});
