/**
 * Instrumento «Tres maneras de guardar lo mismo»: las mismas figuras con `virtual`, con `variant` y con una plantilla. Las tres
 * calculan un área por paso, y se cuenta lo que hay que ir a buscar a la memoria y los saltos que se adivinan mal.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type {
  FichaDeMesa,
  Invariante,
  Mesa,
  Motor,
  Narracion,
  PiezaViva,
} from '../../laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '../../texto/numeros.ts';
import { CLASES, CUANTAS, lineasDe, MANERAS, recorrido, zonasDe } from './memoria.ts';
import type { Clase, Manera, Orden, Puesto } from './memoria.ts';

const ID = 'ins-tres-polimorfismos-medidos';

export interface Configuracion {
  readonly orden: Orden;
  /** Cuántas líneas caben en la caché. Se va la que lleva más tiempo sin usarse. */
  readonly caben: number;
}

export interface Cuenta {
  /** Las líneas que hay en la caché, de la última que se ha usado a la primera. */
  readonly cache: readonly number[];
  /** Todas las que se han traído alguna vez. */
  readonly traidas: readonly number[];
  readonly viajes: number;
  readonly fallos: number;
  readonly ultima: Clase | null;
}
export interface Estado extends Configuracion {
  /** Cuántas figuras lleva cada una. */
  readonly van: number;
  readonly cuentas: Readonly<Record<Manera, Cuenta>>;
}
export interface Accion {
  readonly tipo: 'avanzar';
}
/** Lo que ha hecho una de las tres en un paso. */
export interface Hace {
  readonly toca: readonly Puesto[];
  readonly trae: readonly number[];
  /** Las que han tenido que dejar sitio. */
  readonly echa: readonly number[];
  readonly falla: boolean;
}
export type Suceso =
  | { readonly tipo: 'figura'; readonly lugar: number; readonly hace: Readonly<Record<Manera, Hace>> }
  | { readonly tipo: 'acabado' };

const VACIA: Cuenta = { cache: [], traidas: [], viajes: 0, fallos: 0, ultima: null };
const cadaUna = <T>(que: (manera: Manera) => T): Readonly<Record<Manera, T>> => ({
  virtual: que('virtual'),
  variant: que('variant'),
  plantilla: que('plantilla'),
});
const iniciar = (configuracion: Configuracion): Estado => ({
  ...configuracion,
  van: 0,
  cuentas: cadaUna(() => VACIA),
});

/** La plantilla tiene un bucle para cada clase, y en ninguno hay que preguntar de qué clase es la figura. */
const hayQueAdivinar = (manera: Manera): boolean => manera !== 'plantilla';

function mirar(estado: Estado, manera: Manera): { readonly cuenta: Cuenta; readonly hace: Hace } {
  const antes = estado.cuentas[manera];
  const toca = recorrido(manera, estado.orden)[estado.van] ?? [];
  let { cache } = antes;
  const trae: number[] = [];
  for (const linea of new Set(toca.flatMap(lineasDe))) {
    if (!cache.includes(linea)) trae.push(linea);
    cache = [linea, ...cache.filter((otra) => otra !== linea)].slice(0, estado.caben);
  }
  const clase = toca.at(-1)?.clase ?? null;
  const falla = hayQueAdivinar(manera) && clase !== antes.ultima;
  return {
    cuenta: {
      cache,
      traidas: [...new Set([...antes.traidas, ...trae])],
      viajes: antes.viajes + trae.length,
      fallos: antes.fallos + (falla ? 1 : 0),
      ultima: clase,
    },
    hace: { toca, trae, echa: antes.cache.filter((linea) => !cache.includes(linea)), falla },
  };
}

function reducir(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  if (estado.van >= CUANTAS) return { estado, sucesos: [{ tipo: 'acabado' }] };
  const mirado = cadaUna((manera) => mirar(estado, manera));
  return {
    estado: { ...estado, van: estado.van + 1, cuentas: cadaUna((manera) => mirado[manera].cuenta) },
    sucesos: [{ tipo: 'figura', lugar: estado.van, hace: cadaUna((manera) => mirado[manera].hace) }],
  };
}

const COMO_SE_LLAMA: Readonly<Record<Manera, string>> = {
  virtual: '`virtual`',
  variant: '`variant`',
  plantilla: 'La plantilla',
};
const TRAE = ['no trae nada', 'trae una línea', 'trae dos líneas'] as const;

function contar(manera: Manera, { trae, falla }: Hace): string {
  const viaje = TRAE[Math.min(trae.length, 2)] ?? '';
  const salto = hayQueAdivinar(manera) ? (falla ? ' y falla el salto' : ' y acierta el salto') : '';
  return `${COMO_SE_LLAMA[manera]} ${viaje}${salto}`;
}

export const lineaDe = (manera: Manera, linea: number): IdPieza => `${manera}/linea-${linea}`;

function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'acabado') return { texto: 'Las tres han sumado ya todas las áreas.' };
  const { lugar, hace } = suceso;
  return {
    texto: `Figura ${lugar + 1} de cada lista. ${MANERAS.map((manera) => contar(manera, hace[manera])).join('. ')}.`,
    piezas: MANERAS.flatMap((manera) => {
      const { trae, echa, falla } = hace[manera];
      const lineas = [...trae, ...echa].map((linea) => lineaDe(manera, linea));
      return trae.length > 0 || falla ? [manera, ...lineas] : lineas;
    }),
  };
}

const QUE_ES: Readonly<Record<Manera, string>> = {
  virtual:
    'Una lista de punteros, y cada figura suelta donde la puso `new`. Dentro lleva el puntero a la tabla de su clase.',
  variant:
    'Las figuras van en la propia lista. Todas ocupan 24 bytes, los de la mayor y un número que dice cuál es.',
  plantilla:
    'Una lista por clase, con los datos y nada más. En cada bucle ya se sabe a qué función se llama.',
};

function examinarManera(estado: Estado, manera: Manera): PiezaViva {
  const { viajes, fallos } = estado.cuentas[manera];
  const zonas = zonasDe(manera, estado.orden);
  return {
    id: manera,
    padre: null,
    nombre: COMO_SE_LLAMA[manera],
    valor: `${viajes} ${viajes === 1 ? 'viaje' : 'viajes'} y ${fallos} ${fallos === 1 ? 'salto fallado' : 'saltos fallados'}`,
    explicacion: QUE_ES[manera],
    partes: zonas.flatMap(({ linea, lineas }) =>
      Array.from({ length: lineas }, (_, i) => lineaDe(manera, linea + i)),
    ),
    relaciones: [],
  };
}

const NUMEROS = ['Ninguna', 'Una', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho'] as const;

/** Lo que hay en una línea, dicho en una frase. */
function loQueHay(manera: Manera, orden: Orden, linea: number): string | null {
  const zona = zonasDe(manera, orden).find((una) => linea >= una.linea && linea < una.linea + una.lineas);
  if (zona === undefined) return null;
  const dentro = zona.puestos.filter((puesto) => lineasDe(puesto).includes(linea));
  if (dentro[0]?.que === 'puntero') return 'Ocho punteros de la lista, uno detrás de otro.';
  const partida = dentro.some((puesto) => lineasDe(puesto).length > 1);
  const cuantas = NUMEROS[dentro.length] ?? String(dentro.length);
  const clases = dentro.map(({ clase }) => `\`${CLASES[clase]}\``);
  if (manera === 'virtual')
    return `Dos objetos sueltos, un ${clases.join(' y un ')}, cada uno en su trozo de 32 bytes.`;
  if (manera === 'plantilla')
    return `${cuantas} figuras de la lista de ${clases[0] ?? ''}, solo con sus datos.`;
  return `${cuantas} figuras seguidas${partida ? ', y alguna a medias, porque 24 bytes no caben justos en 64' : ''}.`;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const manera = MANERAS.find((una) => id === una || id.startsWith(`${una}/`));
  if (manera === undefined) return null;
  if (id === manera) return examinarManera(estado, manera);
  const [, numero] = /\/linea-(\d+)$/u.exec(id) ?? [];
  const linea = Number(numero);
  const hay = numero === undefined ? null : loQueHay(manera, estado.orden, linea);
  if (hay === null) return null;
  const { cache, traidas } = estado.cuentas[manera];
  return {
    id,
    padre: manera,
    nombre: `Línea ${linea + 1}`,
    valor: cache.includes(linea)
      ? 'en la caché'
      : traidas.includes(linea)
        ? 'ya no está en la caché'
        : 'sin traer',
    explicacion: hay,
    partes: [],
    relaciones: [],
    termino: 'linea-de-cache',
  };
}

const invariantes: readonly Invariante<Estado>[] = [
  { nombre: 'la plantilla no falla ningún salto', seCumple: ({ cuentas }) => cuentas.plantilla.fallos === 0 },
  {
    nombre: 'cada línea se trae una sola vez',
    seCumple: ({ cuentas }) =>
      MANERAS.every((manera) => cuentas[manera].viajes === cuentas[manera].traidas.length),
    exigible: ({ orden }) => orden !== 'ordenadas',
  },
];

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: ID,
  iniciar,
  reducir,
  siguiente: ({ van }) => (van < CUANTAS ? { tipo: 'avanzar' } : null),
  describir: (_, { van }) => `Calcular el área de la figura ${Math.min(van + 1, CUANTAS)}`,
  narrar,
  piezas: () => MANERAS,
  examinar,
  invariantes,
};

/** Las veces que tardó cada una lo que la plantilla, con un millón de figuras. La lista de `variant` es la misma en las dos últimas. */
export const MEDIDO: Readonly<Record<Orden, Readonly<Record<Manera, number>>>> = {
  desordenadas: { virtual: 8.9, variant: 5.9, plantilla: 1 },
  ordenadas: { virtual: 10.9, variant: 1.4, plantilla: 1 },
  'pedidas-en-orden': { virtual: 4.2, variant: 1.4, plantilla: 1 },
};

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Tres maneras de guardar lo mismo',
  resumen:
    'Las mismas figuras con `virtual`, con `variant` y con una plantilla, y lo que cuesta recorrerlas.',
  representa: [
    'Lo que ocupa cada figura en x86-64 con libstdc++ y glibc, y en qué línea de 64 bytes cae.',
    'Una caché de pocas líneas, de la que se va la que lleva más tiempo sin usarse.',
    'Un procesador que apuesta por la clase de la figura anterior.',
  ],
  omite: [
    'Las tablas de funciones y el código. Se leen todo el rato y no salen de la caché.',
    'Que un procesador de verdad adivina por dónde sigue una lista y trae sus líneas antes de que hagan falta.',
    'Que el `switch` de `variant` se compila con comparaciones, y en el ejemplo falla algo más que el salto de `virtual`.',
  ],
  fuentes: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§22.6.3.1 y §22.6.7' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.4 y §2.5' },
  ],
};

const VARIAS_LINEAS = 4;
const viajesDe = (estado: Estado, manera: Manera): number => estado.cuentas[manera].viajes;

const escenarios: Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'] = [
  {
    id: 'como-llegaron',
    titulo: 'Como llegaron',
    invitacion:
      'Un cuadro es una línea de 64 bytes, lo que se trae de la memoria de una vez. Avanza y mira cuándo hay que ir a por otra.',
    configuracion: { orden: 'desordenadas', caben: VARIAS_LINEAS },
    horizonte: CUANTAS,
    fotogramas: [0, 1, 8, CUANTAS],
    prediccion: {
      pregunta: '¿Cuántas líneas trae `virtual`, comparado con la plantilla?',
      opciones: ['Las mismas, porque las figuras son las mismas', 'La mitad más', 'El triple'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const veces = viajesDe(estado, 'virtual') / viajesDe(estado, 'plantilla');
        const cerca = [1, 1.5, 3].map((una) => Math.abs(una - veces));
        return cerca.indexOf(Math.min(...cerca));
      },
      explicacion: ([{ estado }]) =>
        `${viajesDe(estado, 'virtual')} en vez de ${viajesDe(estado, 'plantilla')}. De cada figura la plantilla guarda 8 o 16 bytes. Con \`virtual\` son 8 del puntero de la lista y un trozo de 32 para el objeto, que lleva dentro el puntero a su tabla.`,
    },
  },
  {
    id: 'ordenar-la-lista',
    titulo: 'Ordenar la lista',
    invitacion:
      'A la derecha se ha ordenado cada lista por clase antes de empezar. En la de `virtual` solo se han movido los punteros.',
    configuracion: { orden: 'desordenadas', caben: VARIAS_LINEAS },
    comparar: {
      rotulos: ['Como llegaron', 'La lista ordenada'],
      configuracion: { orden: 'ordenadas', caben: VARIAS_LINEAS },
    },
    horizonte: CUANTAS,
    fotogramas: [8, CUANTAS],
    prediccion: {
      pregunta: '¿Qué le pasa a la de `virtual` al ordenar sus punteros?',
      opciones: [
        'Falla menos saltos y hace menos viajes',
        'Falla menos saltos y hace más viajes',
        'Falla los mismos saltos y hace menos viajes',
      ],
      segun: 'las-dos-historias',
      correcta: ([{ estado: antes }, { estado: despues }]) => {
        if (despues.cuentas.virtual.fallos >= antes.cuentas.virtual.fallos) return 2;
        return viajesDe(despues, 'virtual') > viajesDe(antes, 'virtual') ? 1 : 0;
      },
      explicacion: ([{ estado: antes }, { estado: despues }]) =>
        `Los saltos fallados bajan de ${antes.cuentas.virtual.fallos} a ${despues.cuentas.virtual.fallos} y los viajes suben de ${viajesDe(antes, 'virtual')} a ${viajesDe(despues, 'virtual')}. Los objetos siguen donde estaban, y ahora se recorren tres veces a saltos. En el ejemplo, con un millón de figuras, tarda más que antes: ${numeroEscrito(MEDIDO.ordenadas.virtual)} veces lo que la plantilla, en vez de ${numeroEscrito(MEDIDO.desordenadas.virtual)}.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Tu memoria',
    invitacion: 'Cambia cómo están las figuras y cuántas líneas caben en la caché. Con dieciséis cabe todo.',
    configuracion: { orden: 'pedidas-en-orden', caben: VARIAS_LINEAS },
    horizonte: CUANTAS,
    fotogramas: [0, CUANTAS],
  },
];

export const tresPolimorfismos: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(tresPolimorfismos);
