/**
 * Cuánto hay que esperar al resultado de una suma. Los números acaban de cambiar, en la salida está todavía
 * la suma anterior, y cada paso es el tiempo de una puerta. Se simulan todas las puertas del sumador, con
 * tres maneras de tratar el acarreo.
 */
import { BIBLIOTECA } from '../../circuitos/biblioteca.ts';
import type { Bit } from '../../circuitos/conduccion.ts';
import {
  abrirHastaPuertas,
  contestar,
  evaluadorDe,
  ordenar,
  type ClaseDePuerta,
  type RedDePuertas,
} from '../../circuitos/puertas.ts';
import {
  CIFRAS_POR_BLOQUE,
  medidasDe,
  sumadorDe,
  type Diseno,
  type MedidasDeSumador,
} from '../../circuitos/sumadores.ts';
import type { Motor, PiezaViva, Transicion } from '../../laboratorios/nucleo/motor.ts';

export interface Configuracion {
  readonly diseno: Diseno;
  /** Los números se escriben en binario, con la cifra que más pesa delante. Todos miden lo mismo. */
  readonly a: string;
  readonly b: string;
  /** Lo que había en `a` antes de empezar. En `b` había un 0. */
  readonly antes: string;
}

export interface Estado {
  readonly diseno: Diseno;
  readonly a: string;
  readonly b: string;
  /** Lo que hay en cada hilo del sumador, un carácter por hilo y en el orden de la red. */
  readonly hilos: string;
  /** Puertas que han pasado desde que cambiaron los números. */
  readonly puertas: number;
  readonly quieto: boolean;
}

export type Accion =
  | { readonly tipo: 'puerta' | 'espera' }
  | { readonly tipo: 'cambia'; readonly numero: 'a' | 'b'; readonly cifra: number }
  | { readonly tipo: 'suma'; readonly a: string; readonly b: string };

export type Suceso =
  | { readonly tipo: 'no-procede'; readonly motivo: string }
  | { readonly tipo: 'cambian-los-numeros'; readonly a: string; readonly b: string }
  | {
      readonly tipo: 'pasa';
      readonly puertas: number;
      readonly cifras: readonly number[];
      readonly mal: number;
      readonly quieto: boolean;
      readonly resultado: string;
      readonly deGolpe: boolean;
    };

/** Una puerta con los lugares que ocupan sus hilos en `Estado.hilos`. */
interface PuertaNumerada {
  readonly clase: ClaseDePuerta;
  readonly entradas: readonly number[];
  readonly salida: number;
}

interface Circuito {
  readonly red: RedDePuertas;
  readonly puertas: readonly PuertaNumerada[];
  /** Qué lugar ocupa cada hilo en `Estado.hilos`. */
  readonly lugar: ReadonlyMap<string, number>;
  readonly calcular: ReturnType<typeof evaluadorDe>;
  readonly medidas: MedidasDeSumador;
}

const circuitos = new Map<string, Circuito>();

function circuitoDe(diseno: Diseno, n: number): Circuito {
  const clave = `${diseno}-${n}`;
  const guardado = circuitos.get(clave);
  if (guardado !== undefined) return guardado;
  const orden = ordenar(abrirHastaPuertas(sumadorDe(diseno, n), BIBLIOTECA));
  if (orden === null) throw new RangeError(`El sumador ${clave} vuelve sobre sí mismo`);
  const { red } = orden;
  const lugar = new Map(red.nodos.map((nodo, i) => [nodo, i]));
  const lugarDe = (nodo: string): number => lugar.get(nodo) ?? -1;
  const hecho: Circuito = {
    red,
    puertas: red.puertas.map(({ clase, entradas, salida }) => ({
      clase,
      entradas: entradas.map(lugarDe),
      salida: lugarDe(salida),
    })),
    lugar,
    calcular: evaluadorDe(orden),
    medidas: medidasDe(diseno, n),
  };
  circuitos.set(clave, hecho);
  return hecho;
}

const circuito = ({ diseno, a }: Pick<Estado, 'diseno' | 'a'>): Circuito => circuitoDe(diseno, a.length);

/** Lo que cuesta ese sumador y lo que tarda en el peor caso. */
export const medidasDelSumador = (estado: Pick<Estado, 'diseno' | 'a'>): MedidasDeSumador =>
  circuito(estado).medidas;

const bitEn = (numero: string, cifra: number): Bit => (numero.at(-1 - cifra) === '1' ? 1 : 0);

const enOrden = (n: number): readonly number[] => Array.from({ length: n }, (_, i) => i);

const entradasDe = (a: string, b: string): Readonly<Record<string, Bit>> => {
  const entradas: Record<string, Bit> = { entra: 0 };
  for (const i of enOrden(a.length)) {
    entradas[`a${i}`] = bitEn(a, i);
    entradas[`b${i}`] = bitEn(b, i);
  }
  return entradas;
};

const LEIDOS: Readonly<Record<string, Bit>> = { 0: 0, 1: 1 };

const bitDelHilo = (hilos: string, lugar: number): Bit | null => LEIDOS[hilos[lugar] ?? 'x'] ?? null;

/** Lo que hay en un hilo: `0`, `1` o `x` si aún no se sabe. */
const enElHilo = (estado: Estado, nodo: string): string =>
  estado.hilos[circuito(estado).lugar.get(nodo) ?? -1] ?? 'x';

/** El tiempo de una puerta: todas miran a la vez lo que había y contestan. */
function unaPuerta(estado: Pick<Estado, 'diseno' | 'a'>, hilos: string): string {
  const nuevos = Array.from(hilos);
  for (const { clase, entradas, salida } of circuito(estado).puertas)
    nuevos[salida] = String(
      contestar(
        clase,
        entradas.map((lugar) => bitDelHilo(hilos, lugar)),
      ) ?? 'x',
    );
  return nuevos.join('');
}

/** El resultado que acabará saliendo, con su acarreo delante. */
const sumaExacta = ({ a, b }: Estado): string =>
  (BigInt(`0b${a}`) + BigInt(`0b${b}`)).toString(2).padStart(a.length + 1, '0');

/** El acarreo final y las cifras del resultado, tal como están ahora. */
const salida = (estado: Estado): string =>
  ['sale', ...enOrden(estado.a.length).map((i) => `s${estado.a.length - 1 - i}`)]
    .map((nodo) => enElHilo(estado, nodo))
    .join('');

/** Cuántas cifras del resultado, sin contar el acarreo final, no son todavía las buenas. */
export function cifrasMal(estado: Estado): number {
  const buena = sumaExacta(estado).slice(1);
  return Array.from(salida(estado).slice(1)).filter((cifra, i) => cifra !== buena[i]).length;
}

/** Cuántas cifras seguidas recorre el acarreo más largo de esa suma. */
export function cascadaHasta(a: string, b: string): number {
  let larga = 0;
  let actual = 0;
  let acarreo = 0;
  for (const i of enOrden(a.length)) {
    const suma = bitEn(a, i) + bitEn(b, i) + acarreo;
    acarreo = suma > 1 ? 1 : 0;
    actual = acarreo === 1 ? actual + 1 : 0;
    larga = Math.max(larga, actual);
  }
  return larga;
}

const conHilos = (estado: Omit<Estado, 'hilos' | 'quieto'>, hilos: string): Estado => ({
  ...estado,
  hilos,
  quieto: unaPuerta(estado, hilos) === hilos,
});

/** Cambia lo que entra en el sumador. Lo de dentro sigue como estaba. */
function conEntradas(estado: Pick<Estado, 'diseno' | 'a' | 'b'>, hilos: string): Estado {
  const { lugar } = circuito(estado);
  const nuevos = Array.from(hilos);
  for (const [nodo, bit] of Object.entries(entradasDe(estado.a, estado.b)))
    nuevos[lugar.get(nodo) ?? -1] = String(bit);
  return conHilos({ diseno: estado.diseno, a: estado.a, b: estado.b, puertas: 0 }, nuevos.join(''));
}

function iniciar({ diseno, a, b, antes }: Configuracion): Estado {
  const { red, calcular } = circuitoDe(diseno, a.length);
  const enReposo = calcular(entradasDe(antes, '0'.repeat(a.length)));
  return conEntradas({ diseno, a, b }, red.nodos.map((nodo) => enReposo[nodo] ?? 'x').join(''));
}

const rechazar = (estado: Estado, motivo: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function pasar(estado: Estado, deGolpe: boolean): Transicion<Estado, Suceso> {
  if (estado.quieto)
    return rechazar(estado, 'La suma ya está acabada. No cambiará nada hasta que cambie un número.');
  let nuevo = estado;
  do {
    nuevo = conHilos({ ...nuevo, puertas: nuevo.puertas + 1 }, unaPuerta(nuevo, nuevo.hilos));
  } while (deGolpe && !nuevo.quieto);
  const [antes, ahora] = [salida(estado), salida(nuevo)];
  const n = estado.a.length;
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'pasa',
        puertas: nuevo.puertas,
        cifras: enOrden(n).filter((i) => antes.at(-1 - i) !== ahora.at(-1 - i)),
        mal: cifrasMal(nuevo),
        quieto: nuevo.quieto,
        resultado: ahora.slice(1),
        deGolpe,
      },
    ],
  };
}

function sumar(estado: Estado, a: string, b: string): Transicion<Estado, Suceso> {
  const n = estado.a.length;
  const vale = (numero: string): boolean => numero.length === n && /^[01]+$/u.test(numero);
  if (!vale(a) || !vale(b))
    return rechazar(estado, `Los dos números tienen que tener ${n} cifras, todas 0 o 1.`);
  if (a === estado.a && b === estado.b)
    return rechazar(estado, 'Esos son los números que ya se están sumando.');
  return {
    estado: conEntradas({ diseno: estado.diseno, a, b }, estado.hilos),
    sucesos: [{ tipo: 'cambian-los-numeros', a, b }],
  };
}

function cambiarCifra(estado: Estado, numero: 'a' | 'b', cifra: number): Transicion<Estado, Suceso> {
  const n = estado.a.length;
  if (!Number.isInteger(cifra) || cifra < 0 || cifra >= n)
    return rechazar(estado, `Los números tienen ${n} cifras, de la 0 a la ${n - 1}.`);
  const lugar = n - 1 - cifra;
  const viejo = estado[numero];
  const nuevo = `${viejo.slice(0, lugar)}${viejo[lugar] === '1' ? '0' : '1'}${viejo.slice(lugar + 1)}`;
  return sumar(estado, numero === 'a' ? nuevo : estado.a, numero === 'b' ? nuevo : estado.b);
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'puerta':
      return pasar(estado, false);
    case 'espera':
      return pasar(estado, true);
    case 'cambia':
      return cambiarCifra(estado, accion.numero, accion.cifra);
    case 'suma':
      return sumar(estado, accion.a, accion.b);
  }
}

/** El hilo que lleva a cada cifra su acarreo. En los diseños que anticipan, lo recibe la puerta final. */
const acarreoDe = (diseno: Diseno, cifra: number): string => {
  if (cifra === 0) return 'entra';
  return diseno === 'cascada' ? `suma-${cifra}/c` : `remata-${cifra}/b`;
};

/** Una columna de la suma, tal como está ahora. Lo que hay en un hilo es `0`, `1` o `x` si aún no se sabe. */
export interface Columna {
  readonly cifra: number;
  readonly a: Bit;
  readonly b: Bit;
  /** El acarreo que le está llegando. */
  readonly llega: string;
  /** El que sale de ella, que es el que le llega a la de su izquierda. */
  readonly saca: string;
  /** La cifra del resultado que da ahora, y si es la que va a quedarse. */
  readonly sale: string;
  readonly buena: boolean;
}

/** Las columnas de la suma, de la que más pesa a la que menos. */
export function columnasDe(estado: Estado): readonly Columna[] {
  const { nodoDe } = circuito(estado).red;
  const [final = 'x', ...cifras] = salida(estado);
  const buenas = sumaExacta(estado).slice(1);
  const llegan = cifras.map((_, lugar) =>
    enElHilo(estado, nodoDe[acarreoDe(estado.diseno, cifras.length - 1 - lugar)] ?? ''),
  );
  return cifras.map((sale, lugar) => {
    const cifra = cifras.length - 1 - lugar;
    return {
      cifra,
      a: bitEn(estado.a, cifra),
      b: bitEn(estado.b, cifra),
      llega: llegan[lugar] ?? 'x',
      saca: llegan[lugar - 1] ?? final,
      sale,
      buena: sale === buenas[lugar],
    };
  });
}

/** El número que se leería ahora en la salida, y el que tendría que salir si cupiera entero. */
export function lecturaDe(estado: Estado): { readonly ahora: number; readonly suma: number } {
  const enDecimal = (cifras: string): number => Number.parseInt(cifras, 2);
  return { ahora: enDecimal(salida(estado).slice(1)), suma: enDecimal(sumaExacta(estado)) };
}

/**
 * En qué tanda sabe una cifra el acarreo que saca, contando desde la derecha. En cascada cada una tiene la suya. Las que
 * anticipan lo averiguan juntas: por bloques, de cuatro en cuatro; en árbol, cada tanda es el doble que la anterior. La
 * última cifra del árbol lleva una puerta para ella sola.
 */
export function tandaDe(diseno: Diseno, cifra: number, n: number): number {
  switch (diseno) {
    case 'cascada':
      return cifra;
    case 'bloques':
      return Math.floor(cifra / CIFRAS_POR_BLOQUE);
    case 'arbol':
      return Math.floor(Math.log2(Math.min(cifra + 1, n - 1))) + (cifra === n - 1 ? 1 : 0);
  }
}

const DISENOS_EN_PALABRAS: Readonly<Record<Diseno, readonly [nombre: string, como: string]>> = {
  cascada: ['Sumador en cascada', 'Cada cifra espera el acarreo que le pasa la de su derecha.'],
  bloques: [
    'Sumador por bloques de cuatro',
    'De cuatro en cuatro cifras se averigua antes si el bloque saca un acarreo o deja pasar el que le llegue, y el acarreo salta el bloque entero.',
  ],
  arbol: [
    'Sumador en árbol',
    'La misma pregunta se hace a la vez a grupos de dos cifras, luego de cuatro, luego de ocho, hasta abarcar el número entero.',
  ],
};

function cifra(estado: Estado, i: number): PiezaViva | null {
  const n = estado.a.length;
  const columna = i < n ? columnasDe(estado)[n - 1 - i] : undefined;
  if (columna === undefined) return null;
  const { a, b, llega, sale, buena } = columna;
  return {
    id: `cifra-${i}`,
    padre: null,
    nombre: `Cifra ${i}`,
    valor: `${a} + ${b} + ${llega}, y sale ${sale}`,
    explicacion: buena
      ? 'Ya tiene la cifra que va a quedarse, aunque el circuito no lo sepa y pueda moverse todavía.'
      : 'Lo que sale aún no es lo bueno. Le falta el acarreo que tiene que llegarle, o que sus propias puertas acaben de contestar.',
    partes: [],
    relaciones:
      estado.diseno === 'cascada'
        ? [
            {
              tipo: 'alimenta',
              hacia: i === n - 1 ? 'acarreo-final' : `cifra-${i + 1}`,
              explicacion: 'Le pasa el acarreo que saca, y la otra no puede acabar sin él.',
            },
          ]
        : [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const suelta = { id, padre: null, partes: [], relaciones: [] } as const;
  const texto = salida(estado);
  switch (id) {
    case 'sumador': {
      const { puertas, transistores, camino, reparto } = circuito(estado).medidas;
      const [nombre, explicacion] = DISENOS_EN_PALABRAS[estado.diseno];
      const cifraDe = (que: string, valor: number) =>
        ({ nombre: que, valor: String(valor), categoria: 'ilustracion' }) as const;
      return {
        ...suelta,
        nombre,
        valor: `${estado.a.length} cifras, ${estado.puertas} puertas de espera`,
        explicacion,
        cifras: [
          cifraDe('Puertas', puertas),
          cifraDe('Transistores', transistores),
          cifraDe('Puertas seguidas en el peor caso', camino),
          cifraDe('Entradas que mueve la puerta más cargada', reparto),
        ],
      };
    }
    case 'resultado':
      return {
        ...suelta,
        nombre: 'Resultado',
        valor: texto.slice(1),
        explicacion: `Es lo que se leería ahora mismo a la salida. Tiene ${cifrasMal(estado)} cifras que no son las de la suma.`,
      };
    case 'acarreo-final':
      return {
        ...suelta,
        nombre: 'Acarreo final',
        valor: texto.slice(0, 1),
        explicacion: 'El acarreo que saca la última cifra. Si es 1, la suma no cabe.',
      };
    default: {
      const numero = /^cifra-(\d+)$/u.exec(id)?.[1];
      return numero === undefined ? null : cifra(estado, Number(numero));
    }
  }
}

function narrarPaso(suceso: Extract<Suceso, { readonly tipo: 'pasa' }>): string {
  const { puertas, cifras, mal, quieto, resultado, deGolpe } = suceso;
  if (deGolpe) return `Después de ${puertas} puertas el resultado es ${resultado} y ya no cambia.`;
  const [primera] = cifras;
  const queCambia =
    primera === undefined
      ? 'se mueven hilos de dentro y el resultado sigue igual'
      : cifras.length === 1
        ? `cambia la cifra ${primera} del resultado`
        : `cambian ${cifras.length} cifras del resultado`;
  const quedan =
    mal === 0 ? 'Todas son ya las buenas' : mal === 1 ? 'Queda 1 cifra mal' : `Quedan ${mal} cifras mal`;
  return `En la puerta ${puertas} ${queCambia}. ${quedan}${quieto ? ', y no se mueve nada más' : ''}.`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-carrera-del-acarreo',
  iniciar,
  reducir,
  siguiente: ({ quieto }) => (quieto ? null : { tipo: 'puerta' }),
  describir: (accion) => {
    switch (accion.tipo) {
      case 'puerta':
        return 'Deja pasar el tiempo de una puerta';
      case 'espera':
        return 'Espera a que acabe la suma';
      case 'cambia':
        return `Cambia la cifra ${accion.cifra} de \`${accion.numero}\``;
      case 'suma':
        return 'Pone a sumar otros dos números';
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'no-procede':
        return { texto: suceso.motivo };
      case 'cambian-los-numeros':
        return {
          texto: `Llegan dos números nuevos, ${suceso.a} y ${suceso.b}. En la salida sigue la suma de antes.`,
        };
      case 'pasa':
        return {
          texto: narrarPaso(suceso),
          piezas: ['sumador', ...suceso.cifras.map((i) => `cifra-${i}`)],
        };
    }
  },
  piezas: ({ a }) => ['sumador', ...enOrden(a.length).map((i) => `cifra-${i}`), 'resultado', 'acarreo-final'],
  examinar,
  invariantes: [
    {
      nombre: 'cuando ya no se mueve nada, el resultado es la suma',
      seCumple: (estado) => !estado.quieto || salida(estado) === sumaExacta(estado),
    },
    {
      nombre: 'ninguna suma tarda más que el camino más largo del sumador',
      seCumple: (estado) => estado.puertas <= circuito(estado).medidas.camino,
    },
  ],
};
