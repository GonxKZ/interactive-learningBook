/**
 * Una casilla por cada pareja de clase de nodo y operación, y tres maneras de guardarlas en archivos. El lector sigue la
 * cuenta salto a salto, y después añade una clase o una operación y mira qué archivos hay que abrir.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  casilla,
  clasesDe,
  CUENTA,
  dondeAcaba,
  escrito,
  guardaLasClases,
  hayQueAbrir,
  MANERAS,
  MEDIDAS,
  operacionesDe,
  SALTOS,
  valeEl,
  X,
} from './despacho.ts';
import type { Ampliada, Clase, Manera, Nodo, Operacion } from './despacho.ts';

export interface Configuracion extends Ampliada {
  readonly manera: Manera;
  /** Lo que se le hace a la cuenta. */
  readonly operacion: Operacion;
  /** Lo que se añade en el primer paso, si se añade algo. */
  readonly porLlegar: 'clase' | 'operacion' | null;
}

export interface Estado extends Configuracion {
  /** Los nodos que ya han llegado a su casilla. */
  readonly llegados: number;
  /** El que va ahora ya ha dado el primero de sus dos saltos. */
  readonly aMedias: boolean;
}

export type Accion =
  /** El salto siguiente. */
  | { readonly tipo: 'sigue' }
  /** Lo mismo, escrito de otra manera. */
  | { readonly tipo: 'manera'; readonly manera: Manera }
  /** Añade una clase de nodo o una operación, o la quita. */
  | { readonly tipo: 'amplia'; readonly con: 'clase' | 'operacion' };

export type Suceso =
  | { readonly tipo: 'primer-salto'; readonly sitio: number }
  | {
      readonly tipo: 'llega';
      readonly sitio: number;
      readonly manera: Manera;
      readonly operacion: Operacion;
      /** Lo que sale al acabar la cuenta entera, si con esto se acaba. */
      readonly sale: string | null;
    }
  | { readonly tipo: 'manera'; readonly manera: Manera }
  | {
      readonly tipo: 'amplia';
      readonly con: 'clase' | 'operacion';
      readonly manera: Manera;
      readonly esta: boolean;
      readonly abrir: readonly (Clase | Operacion)[];
    }
  | { readonly tipo: 'acabada' };

export const NOMBRE: Readonly<Record<Clase | Operacion, string>> = {
  numero: 'Numero',
  variable: 'Variable',
  binaria: 'Binaria',
  negada: 'Negada',
  evalua: 'Evalua',
  escribe: 'Escribe',
  cuenta: 'Cuenta',
};
export const NOMBRE_DE_MANERA: Readonly<Record<Manera, string>> = {
  'en-cada-clase': 'funciones virtuales',
  visitante: 'visitante',
  variante: 'variant',
};

const conComas = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
const enCodigo = (cual: Clase | Operacion): string => `\`${NOMBRE[cual]}\``;
/** Con funciones virtuales, la operación es una función y va en minúscula. */
const funcion = (operacion: Operacion): string => `\`${operacion}\``;

export const haAcabado = ({ llegados }: Estado): boolean => llegados === CUENTA.length;
/** El nodo que toca, o `null` si ya no queda ninguno. */
export const elQueToca = ({ llegados }: Estado): Nodo | null => CUENTA[llegados] ?? null;

/** Lo que lleva hecho la operación. */
export function loQueLleva({ operacion, llegados }: Estado): string {
  if (operacion === 'escribe') return escrito(llegados).trimEnd();
  if (operacion === 'cuenta') return `${llegados} ${llegados === 1 ? 'nodo' : 'nodos'}`;
  return llegados === CUENTA.length ? String(valeEl(0)).replace('-', '−') : '';
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function saltar(estado: Estado): Transicion<Estado, Suceso> {
  const { manera, operacion, llegados, aMedias } = estado;
  if (haAcabado(estado)) return { estado, sucesos: [{ tipo: 'acabada' }] };
  if (manera === 'visitante' && !aMedias)
    return { estado: { ...estado, aMedias: true }, sucesos: [{ tipo: 'primer-salto', sitio: llegados }] };
  const nuevo: Estado = { ...estado, llegados: llegados + 1, aMedias: false };
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'llega',
        sitio: llegados,
        manera,
        operacion,
        sale: haAcabado(nuevo) ? loQueLleva(nuevo) : null,
      },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'sigue':
      return estado.porLlegar === null
        ? saltar(estado)
        : reducir({ ...estado, porLlegar: null }, { tipo: 'amplia', con: estado.porLlegar });
    case 'manera':
      return {
        estado: { ...estado, manera: accion.manera, llegados: 0, aMedias: false },
        sucesos: [{ tipo: 'manera', manera: accion.manera }],
      };
    case 'amplia': {
      const { con } = accion;
      // Si era lo que estaba por llegar, ya ha llegado.
      const porLlegar = estado.porLlegar === con ? null : estado.porLlegar;
      const ampliado: Estado =
        con === 'clase'
          ? { ...estado, porLlegar, conNegada: !estado.conNegada }
          : { ...estado, porLlegar, conCuenta: !estado.conCuenta };
      return {
        estado: ampliado,
        sucesos: [
          {
            tipo: 'amplia',
            con,
            manera: estado.manera,
            esta: con === 'clase' ? ampliado.conNegada : ampliado.conCuenta,
            abrir: hayQueAbrir(estado.manera, {
              conNegada: con === 'clase' && ampliado.conNegada,
              conCuenta: con === 'operacion' && ampliado.conCuenta,
            }),
          },
        ],
      };
    }
  }
}

/* — Lo que se cuenta ————————————————————————————————————————————————————————— */

const nodoDe = (sitio: number): Nodo => CUENTA[sitio] ?? { clase: 'numero', dice: '', lados: null };

function narrarLlegada({ sitio, manera, operacion, sale }: Extract<Suceso, { tipo: 'llega' }>): string {
  const { clase, dice } = nodoDe(sitio);
  const quien = `El \`${dice}\` es un ${enCodigo(clase)}`;
  const como = {
    'en-cada-clase': `${quien}, y ${funcion(operacion)} es virtual. Se lee en su tabla dónde está la suya.`,
    visitante: `Segundo salto. \`visita\` también es virtual, y quien visita es un ${enCodigo(operacion)}. Se llega a lo que hace con un ${enCodigo(clase)}.`,
    variante: `La marca del \`${dice}\` dice que es un ${enCodigo(clase)}, y se hace ese caso. No hay que leer ninguna dirección.`,
  }[manera];
  const final =
    sale === null
      ? ''
      : operacion === 'evalua'
        ? ` La cuenta entera vale ${sale}.`
        : ` Al final sale \`${sale}\`.`;
  return `${como}${final}`;
}

function narrarAmpliacion({ con, manera, esta, abrir }: Extract<Suceso, { tipo: 'amplia' }>): string {
  const que = con === 'clase' ? enCodigo('negada') : enCodigo('cuenta');
  if (!esta) return `Se quita ${que}.`;
  const llega =
    con === 'clase'
      ? `Llega una clase de nodo nueva, ${que}, para el signo menos de delante.`
      : `Se pide otra operación, ${que}, que dice cuántos nodos hay.`;
  if (abrir.length === 0) return `${llega} Va en un archivo nuevo y no se toca ninguno de los que había.`;
  const cuales = conComas(abrir.map(enCodigo));
  const quien =
    guardaLasClases(manera) || con === 'operacion'
      ? 'Cada clase tiene que aprender a hacerla.'
      : 'Hasta que se añada en todos no compila, y el compilador dice dónde falta.';
  return `${llega} Hay que abrir ${cuales}. ${quien}`;
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const enSaltos = (cuantos: number): string =>
  cuantos === 0 ? 'ningún salto' : cuantos === 1 ? 'un salto' : `${cuantos} saltos`;
const saltosDados = ({ manera, llegados, aMedias }: Estado): number =>
  SALTOS[manera] * llegados + (aMedias ? 1 : 0);

function examinarNodo(estado: Estado, sitio: number): PiezaViva | null {
  const nodo = CUENTA[sitio];
  if (nodo === undefined) return null;
  const { clase, dice, lados } = nodo;
  const hecho = dondeAcaba(sitio) < estado.llegados;
  const valor = String(valeEl(sitio)).replace('-', '−');
  return {
    id: `nodo-${sitio}`,
    padre: 'cuenta',
    nombre: `El \`${dice}\``,
    valor: hecho
      ? estado.operacion === 'evalua'
        ? `vale ${valor}`
        : 'hecho'
      : sitio < estado.llegados
        ? 'esperando a sus dos lados'
        : sitio === estado.llegados && estado.aMedias
          ? 'entre los dos saltos'
          : 'por llegar',
    explicacion:
      clase === 'variable'
        ? `Un \`Variable\`. La \`x\` vale ${X}.`
        : `Un ${enCodigo(clase)}. ${lados === null ? 'No tiene nada debajo.' : 'Para acabar necesita lo que salga de sus dos lados.'}`,
    partes: [],
    relaciones: [
      {
        tipo: 'equivale',
        hacia: `clase/${clase}`,
        explicacion: 'Es de esta clase, y por ella se elige la fila.',
      },
    ],
  };
}

function examinarClase(estado: Estado, clase: Clase): PiezaViva {
  const abrir = hayQueAbrir(estado.manera, estado).includes(clase);
  const guarda = guardaLasClases(estado.manera);
  return {
    id: `clase/${clase}`,
    padre: 'casillas',
    nombre: NOMBRE[clase],
    valor: !guarda
      ? 'una fila'
      : abrir
        ? 'hay que abrirlo'
        : clase === 'negada'
          ? 'archivo nuevo'
          : 'un archivo',
    explicacion: guarda
      ? 'Una clase con sus funciones dentro. Quien quiera una operación más tiene que entrar en todas.'
      : 'La clase solo dice qué es. Lo que se hace con ella está en las operaciones.',
    partes: [],
    relaciones: [],
  };
}

function examinarOperacion(estado: Estado, operacion: Operacion): PiezaViva {
  const abrir = hayQueAbrir(estado.manera, estado).includes(operacion);
  const guarda = !guardaLasClases(estado.manera);
  return {
    id: `operacion/${operacion}`,
    padre: 'casillas',
    nombre: NOMBRE[operacion],
    valor: !guarda
      ? 'una columna'
      : abrir
        ? 'hay que abrirlo'
        : operacion === 'cuenta'
          ? 'archivo nuevo'
          : 'un archivo',
    explicacion: guarda
      ? estado.manera === 'visitante'
        ? 'Una clase con una función por cada clase de nodo. Si llega un nodo nuevo, hay que añadirle la suya.'
        : 'Una función con un caso por cada clase de nodo. Si llega un nodo nuevo, hay que añadirle el suyo.'
      : 'Está repartida: en cada clase hay un trozo.',
    partes: [],
    relaciones: [],
  };
}

const conComa = (n: number): string => n.toFixed(1).replace('.', ',');

function examinarManera(estado: Estado, manera: Manera): PiezaViva {
  const { instrucciones, saltos } = MEDIDAS[manera];
  return {
    id: `manera/${manera}`,
    padre: 'manera',
    nombre: {
      'en-cada-clase': 'Funciones virtuales',
      visitante: 'El patrón Visitor',
      variante: 'Con `std::variant`',
    }[manera],
    // Mientras no se acabe la cuenta, es lo que hay que averiguar.
    valor: haAcabado(estado) ? `${enSaltos(saltos)} por nodo` : 'por contar',
    explicacion: `En el capítulo se midieron ${conComa(instrucciones)} instrucciones por nodo al calcular.`,
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const clases = clasesDe(estado);
  const operaciones = operacionesDe(estado);
  switch (id) {
    case 'cuenta':
      return {
        id,
        padre: null,
        nombre: 'La cuenta',
        valor: `${estado.llegados} de ${CUENTA.length} nodos`,
        explicacion:
          'Siete nodos. Se llega primero al signo de más arriba, y de cada signo se baja por la izquierda.',
        partes: CUENTA.map((_, sitio) => `nodo-${sitio}`),
        relaciones: [],
      };
    case 'casillas': {
      const abrir = hayQueAbrir(estado.manera, estado);
      return {
        id,
        padre: null,
        nombre: 'Lo que hay que escribir',
        valor:
          abrir.length === 0
            ? 'no hay que abrir ningún archivo'
            : `hay que abrir ${conComas(abrir.map((una) => NOMBRE[una]))}`,
        explicacion:
          'Una casilla por cada pareja de clase y operación. El marco dice cuáles van en el mismo archivo.',
        partes: [
          ...clases.map((clase) => `clase/${clase}`),
          ...operaciones.map((operacion) => `operacion/${operacion}`),
        ],
        relaciones: [],
      };
    }
    case 'manera':
      return {
        id,
        padre: null,
        nombre: 'Cómo está escrito',
        valor: NOMBRE_DE_MANERA[estado.manera],
        explicacion: 'Las tres hacen lo mismo. Cambia en qué archivo va cada casilla y cómo se llega a ella.',
        partes: MANERAS.map((manera) => `manera/${manera}`),
        relaciones: [],
      };
    case 'saltos':
      return {
        id,
        padre: null,
        nombre: 'Los saltos',
        valor: enSaltos(saltosDados(estado)),
        explicacion: 'Las veces que el procesador ha tenido que leer en la memoria adónde ir.',
        partes: [],
        relaciones: [],
      };
    case 'resultado':
      return {
        id,
        padre: null,
        nombre: 'Lo que sale',
        valor:
          loQueLleva(estado) === ''
            ? 'todavía nada'
            : estado.operacion === 'escribe'
              ? `\`${loQueLleva(estado)}\``
              : loQueLleva(estado),
        explicacion: `Se está haciendo ${enCodigo(estado.operacion)}. Con la \`x\` a ${X}, la cuenta vale −3.`,
        partes: [],
        relaciones: [],
      };
    default:
      break;
  }
  const nodo = /^nodo-(\d+)$/u.exec(id)?.[1];
  if (nodo !== undefined) return examinarNodo(estado, Number(nodo));
  const clase = clases.find((una) => `clase/${una}` === id);
  if (clase !== undefined) return examinarClase(estado, clase);
  const operacion = operaciones.find((una) => `operacion/${una}` === id);
  if (operacion !== undefined) return examinarOperacion(estado, operacion);
  const manera = MANERAS.find((una) => `manera/${una}` === id);
  return manera === undefined ? null : examinarManera(estado, manera);
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-doble-despacho',
  iniciar: (configuracion) => ({ ...configuracion, llegados: 0, aMedias: false }),
  reducir,
  siguiente: (estado) => (haAcabado(estado) && estado.porLlegar === null ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue': {
        if (estado.porLlegar !== null)
          return `Añade ${enCodigo(estado.porLlegar === 'clase' ? 'negada' : 'cuenta')}`;
        const toca = elQueToca(estado);
        if (toca === null) return 'La cuenta ya está entera';
        const { dice } = toca;
        return estado.manera === 'visitante'
          ? `El ${estado.aMedias ? 'segundo' : 'primer'} salto del \`${dice}\``
          : `Llegar al \`${dice}\``;
      }
      case 'manera':
        return `Escríbelo con ${NOMBRE_DE_MANERA[accion.manera]}`;
      case 'amplia': {
        const [esta, cual] =
          accion.con === 'clase'
            ? [estado.conNegada, 'negada' as const]
            : [estado.conCuenta, 'cuenta' as const];
        return `${esta ? 'Quita' : 'Añade'} ${enCodigo(cual)}`;
      }
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'primer-salto': {
        const { clase, dice } = nodoDe(suceso.sitio);
        return {
          texto: `Primer salto. \`acepta\` es virtual, y el \`${dice}\` es un ${enCodigo(clase)}. Ya se sabe la fila.`,
          categoria: 'ilustracion',
        };
      }
      case 'llega':
        return { texto: narrarLlegada(suceso), categoria: 'ilustracion' };
      case 'manera':
        return { texto: `Lo mismo, con ${NOMBRE_DE_MANERA[suceso.manera]}. La cuenta empieza otra vez.` };
      case 'amplia':
        return { texto: narrarAmpliacion(suceso) };
      case 'acabada':
        return { texto: 'La cuenta ya está entera.' };
    }
  },
  piezas: () => ['manera', 'cuenta', 'casillas', 'saltos', 'resultado'],
  examinar,
  invariantes: [
    {
      nombre: 'se da el número de saltos que toca por cada nodo',
      seCumple: ({ manera, aMedias }) => !aMedias || SALTOS[manera] === 2,
    },
    {
      nombre: 'los archivos que hay que abrir son todos de clases o todos de operaciones',
      seCumple: (estado) => {
        const abrir = hayQueAbrir(estado.manera, estado);
        const clases = abrir.filter((uno) => clasesDe(estado).some((clase) => clase === uno)).length;
        return clases === (guardaLasClases(estado.manera) ? abrir.length : 0);
      },
    },
    {
      nombre: 'solo falta una casilla si se ha añadido algo',
      seCumple: (estado) =>
        estado.conNegada ||
        estado.conCuenta ||
        clasesDe(estado).every((clase) =>
          operacionesDe(estado).every(
            (operacion) => casilla(estado.manera, estado, clase, operacion) === 'escrita',
          ),
        ),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const SIN_AMPLIAR = { conNegada: false, conCuenta: false, porLlegar: null } as const;

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'dos-saltos',
    titulo: 'Una fila y una columna',
    invitacion:
      'Para saber qué hacer con un nodo hay que elegir su fila y su columna. Sigue la cuenta, cámbiala de manera y después añade una clase y una operación.',
    configuracion: { manera: 'visitante', operacion: 'evalua', ...SIN_AMPLIAR },
    horizonte: 14,
    fotogramas: [1, 2, 14],
    prediccion: {
      pregunta: '¿Cuántas veces hay que leer en la memoria adónde saltar para calcular los siete nodos?',
      opciones: ['Una', 'Siete', 'Catorce', 'Veintiuna'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => [1, 7, 14, 21].indexOf(saltosDados(estado)),
      explicacion: ([{ estado }]) =>
        `Son ${saltosDados(estado)}, dos por cada nodo. Con funciones virtuales sería una por nodo, porque la operación ya se sabe al compilar.`,
    },
  },
  {
    id: 'otra-operacion',
    titulo: 'Una operación más, con funciones virtuales',
    invitacion:
      'Se va a pedir otra operación, `Cuenta`. Mira cuántos archivos cruza la columna nueva, y cambia de manera para ver la diferencia.',
    configuracion: { manera: 'en-cada-clase', operacion: 'evalua', ...SIN_AMPLIAR, porLlegar: 'operacion' },
    horizonte: 8,
    fotogramas: [0, 1, 8],
    prediccion: {
      pregunta: '¿Cuántas clases que ya funcionaban hay que abrir para añadir `Cuenta`?',
      opciones: ['Ninguna', 'Una', 'Las tres'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const cuantas = hayQueAbrir(estado.manera, estado).length;
        return cuantas === 0 ? 0 : cuantas === 1 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `Hay que abrir ${conComas(hayQueAbrir(estado.manera, estado).map(enCodigo))}, porque cada una guarda su trozo de la operación.`,
    },
  },
  {
    id: 'otra-clase',
    titulo: 'Una clase de nodo más, con el visitante',
    invitacion: 'Va a llegar `Negada`. Mira qué archivos cruza la fila nueva.',
    configuracion: { manera: 'visitante', operacion: 'escribe', ...SIN_AMPLIAR, porLlegar: 'clase' },
    horizonte: 15,
    fotogramas: [0, 1, 15],
  },
  {
    id: 'con-variant',
    titulo: 'Sin leer ninguna dirección',
    invitacion: 'Con `std::variant` se mira una marca. Compara cuántos saltos llevas al acabar.',
    configuracion: { manera: 'variante', operacion: 'evalua', ...SIN_AMPLIAR },
    horizonte: 7,
    fotogramas: [0, 7],
  },
];

export const mesaDelDobleDespacho: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-doble-despacho',
    titulo: 'Una fila por clase, una columna por operación',
    resumen: 'Sigue una cuenta salto a salto y mira qué archivos hay que abrir para añadir algo.',
    representa: [
      'Las tres maneras del capítulo de elegir qué código toca: una función virtual por operación, el patrón Visitor y `std::variant`.',
      'Los saltos a una dirección que hay que leer en la memoria, que son uno, dos y ninguno por nodo.',
      'Qué archivos de los que ya estaban hay que cambiar al añadir una clase de nodo o una operación.',
    ],
    omite: [
      'Lo que tarda cada salto, que depende de si el procesador acierta adónde va.',
      'Que con funciones virtuales, si la función nueva tiene un cuerpo arriba, las clases que no la escriban la heredan y el compilador no avisa.',
      'Que con `std::variant` tampoco avisa si hay un caso que vale para todo lo demás.',
    ],
    fuentes: [
      { recurso: '07-guide-2026-stroustrup-glossary', lugar: '«double dispatch»' },
      {
        recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
        lugar: '«A Catalog Overview», p. 13',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDelDobleDespacho);
