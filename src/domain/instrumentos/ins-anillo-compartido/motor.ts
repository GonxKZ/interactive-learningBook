/**
 * El anillo de envío de `io_uring`, con ocho huecos. El programa escribe una entrada y mueve la cola. El núcleo mira la
 * cola, se lleva lo que haya en el hueco y mueve la cabeza. Cada escritura del programa se ve por separado, y sin una
 * barrera la de la cola se puede ver la primera.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export interface Configuracion {
  /** Lo que marcan los dos contadores al empezar. */
  readonly empiezan: number;
  readonly barrera: boolean;
}

export type Dato = 'operacion' | 'descriptor';
export type Escritura = Dato | 'cola';

/** De qué petición es cada dato que hay en la memoria, por su número. `null` si ahí no ha escrito nadie. */
export type Hueco = Readonly<Record<Dato, number | null>>;
/** Lo que se ha llevado el núcleo al ir a por una petición. */
export type Recogida = Hueco & { readonly numero: number };

export interface Estado {
  readonly configuracion: Configuracion;
  readonly cabeza: number;
  readonly cola: number;
  readonly huecos: readonly Hueco[];
  /** La petición que se está metiendo: lo que marcaba la cola cuando le tocó. */
  readonly numero: number;
  /** De ella, lo que todavía no puede ver nadie más. */
  readonly faltan: readonly Escritura[];
  readonly recogidas: readonly Recogida[];
}

export type Accion = { readonly tipo: 'escribir'; readonly que: Escritura } | { readonly tipo: 'recoger' };

export type Suceso =
  | { readonly tipo: 'escribe'; readonly que: Dato; readonly numero: number }
  | { readonly tipo: 'mueve-la-cola'; readonly numero: number; readonly faltan: readonly Dato[] }
  | ({ readonly tipo: 'recoge' } & Recogida)
  | { readonly tipo: 'no-procede'; readonly motivo: 'lleno' | 'vacio' | 'barrera' | 'ya-esta' };

export const HUECOS = 8;
const DA_LA_VUELTA = 2 ** 32;
const TODAS: readonly Escritura[] = ['operacion', 'descriptor', 'cola'];
/** Como las deja GCC con `-O2` cuando nada se lo impide. */
const COMO_GCC: readonly Escritura[] = ['cola', 'operacion', 'descriptor'];

const esDato = (que: Escritura): que is Dato => que !== 'cola';
export const siguienteA = (contador: number): number => (contador + 1) % DA_LA_VUELTA;
/** Los últimos bits del contador, que es lo que queda con la máscara. */
export const huecoDe = (contador: number): number => contador % HUECOS;

const OPERACIONES = ['leer', 'escribir', 'cerrar'] as const;
/** Qué se pide cada vez. Es siempre distinto de lo que quedó en ese hueco la vuelta anterior. */
export const peticion = (numero: number): { readonly operacion: string; readonly descriptor: number } => ({
  operacion: OPERACIONES[numero % OPERACIONES.length] ?? '',
  descriptor: 3 + (numero % 16),
});

/** La resta de los dos contadores, que con enteros sin signo sale bien aunque uno haya dado la vuelta. */
export const cuantasHay = ({ cabeza, cola }: Pick<Estado, 'cabeza' | 'cola'>): number =>
  (cola - cabeza + DA_LA_VUELTA) % DA_LA_VUELTA;

const sinEmpezar = ({ faltan }: Estado): boolean => faltan.length === TODAS.length;

/** Las escrituras que se pueden ver ahora. */
export function puedeVerse(estado: Estado): readonly Escritura[] {
  const { faltan, configuracion } = estado;
  if (sinEmpezar(estado) && cuantasHay(estado) === HUECOS) return [];
  const datos = faltan.filter(esDato);
  return configuracion.barrera && datos.length > 0 ? datos : faltan;
}

/** Si lo que se llevó el núcleo es de la petición a la que iba. */
export const estaEntera = ({ numero, operacion, descriptor }: Recogida): boolean =>
  operacion === numero && descriptor === numero;

function iniciar(configuracion: Configuracion): Estado {
  const empiezan = configuracion.empiezan % DA_LA_VUELTA;
  // Si ya han pasado ocho, en cada hueco sigue estando la última que pasó por él.
  const quedaEn = (hueco: number): number => empiezan - 1 - ((empiezan - 1 - hueco) % HUECOS);
  return {
    configuracion: { ...configuracion, empiezan },
    cabeza: empiezan,
    cola: empiezan,
    huecos: Array.from({ length: HUECOS }, (_, hueco) =>
      empiezan < HUECOS
        ? { operacion: null, descriptor: null }
        : { operacion: quedaEn(hueco), descriptor: quedaEn(hueco) },
    ),
    numero: empiezan,
    faltan: TODAS,
    recogidas: [],
  };
}

function escribir(estado: Estado, que: Escritura): Transicion<Estado, Suceso> {
  const { numero, huecos, cola } = estado;
  if (!puedeVerse(estado).includes(que)) {
    const lleno = sinEmpezar(estado) && cuantasHay(estado) === HUECOS;
    const motivo = lleno ? 'lleno' : estado.faltan.includes(que) ? 'barrera' : 'ya-esta';
    return { estado, sucesos: [{ tipo: 'no-procede', motivo }] };
  }
  const quedan = estado.faltan.filter((otra) => otra !== que);
  // Con las tres vistas empieza la siguiente.
  const despues =
    quedan.length === 0 ? { numero: siguienteA(numero), faltan: TODAS } : { numero, faltan: quedan };
  if (!esDato(que)) {
    return {
      estado: { ...estado, ...despues, cola: siguienteA(cola) },
      sucesos: [{ tipo: 'mueve-la-cola', numero, faltan: quedan.filter(esDato) }],
    };
  }
  return {
    estado: {
      ...estado,
      ...despues,
      huecos: huecos.map((hueco, lugar) => (lugar === huecoDe(numero) ? { ...hueco, [que]: numero } : hueco)),
    },
    sucesos: [{ tipo: 'escribe', que, numero }],
  };
}

function recoger(estado: Estado): Transicion<Estado, Suceso> {
  const { cabeza, huecos, recogidas } = estado;
  const hueco = huecos[huecoDe(cabeza)];
  if (cuantasHay(estado) === 0 || hueco === undefined)
    return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'vacio' }] };
  const recogida: Recogida = { numero: cabeza, ...hueco };
  return {
    estado: { ...estado, cabeza: siguienteA(cabeza), recogidas: [...recogidas, recogida] },
    sucesos: [{ tipo: 'recoge', ...recogida }],
  };
}

/** Con barrera se meten tres y se sacan tres. Sin ella, el núcleo llega a destiempo una vez de cada dos. */
function siguiente(estado: Estado): Accion {
  const { configuracion, numero, faltan, cabeza } = estado;
  const hay = cuantasHay(estado);
  if (sinEmpezar(estado)) {
    const tocaSacar = hay === HUECOS || (hay > 0 && (!configuracion.barrera || numero % 3 === 0));
    if (tocaSacar) return { tipo: 'recoger' };
  } else if (!faltan.includes('cola') && cabeza === numero && numero % 2 === 1) return { tipo: 'recoger' };
  const [que] = (configuracion.barrera ? TODAS : COMO_GCC).filter((una) => puedeVerse(estado).includes(una));
  return que === undefined ? { tipo: 'recoger' } : { tipo: 'escribir', que };
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'Nunca hay más entradas que huecos',
    seCumple: (estado) => cuantasHay(estado) <= HUECOS,
  },
  {
    nombre: 'El núcleo se lleva cada entrada entera',
    seCumple: ({ recogidas }) => recogidas.every(estaEntera),
    // Sin barrera nadie lo promete.
    exigible: ({ configuracion }) => configuracion.barrera,
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-anillo-compartido',
  iniciar,
  reducir: (estado, accion) => (accion.tipo === 'recoger' ? recoger(estado) : escribir(estado, accion.que)),
  siguiente,
  alternativas: (estado) => [
    ...puedeVerse(estado).map((que): Accion => ({ tipo: 'escribir', que })),
    ...(cuantasHay(estado) > 0 ? [{ tipo: 'recoger' } as const] : []),
  ],
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
