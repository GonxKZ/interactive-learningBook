/**
 * Cinco predictores muy pequeños, para verlos correr sobre los mismos saltos. Cada uno busca una entrada de su
 * tabla, apuesta con lo que hay en ella y la corrige cuando se sabe el resultado.
 */
export const BITS_DE_HISTORIA = 4;

/** El perceptrón también corrige cuando acierta con una suma que no pasa de aquí. */
export const UMBRAL = 1;

/** Un peso no puede crecer sin fin, porque se guarda en unos pocos bits. */
export const PESO_MAXIMO = 31;

export type Sitio = 'A' | 'B' | 'C';

/** Separadas de 16 en 16 para que la historia, que tiene cuatro bits, no confunda un salto con otro. */
export const DIRECCION: Readonly<Record<Sitio, number>> = { A: 96, B: 112, C: 128 };

export interface Salto {
  readonly sitio: Sitio;
  readonly tomado: boolean;
}

/** Los últimos resultados. El más reciente es el último de la lista. */
export type Historia = readonly boolean[];

/** Lo que se guarda en una entrada: nada, un bit, un contador o los pesos. */
export type Guardado = readonly number[];

export interface Predictor {
  readonly nombre: string;
  /** Cómo se le llama en mitad de una frase. */
  readonly enFrase: string;
  readonly entrada: (sitio: Sitio, historia: Historia) => number;
  readonly alEmpezar: Guardado;
  readonly apostar: (guardado: Guardado, historia: Historia) => boolean;
  readonly aprender: (guardado: Guardado, historia: Historia, tomado: boolean) => Guardado;
}

export const CORREDORES = ['siempre-si', 'un-bit', 'dos-bits', 'gshare', 'perceptron'] as const;
export type IdCorredor = (typeof CORREDORES)[number];

const porDireccion = (sitio: Sitio): number => DIRECCION[sitio];
const enBinario = (historia: Historia): number =>
  historia.reduce((numero, tomado) => numero * 2 + Number(tomado), 0);
const signo = (tomado: boolean): number => (tomado ? 1 : -1);

const primero = ([valor = 0]: Guardado): number => valor;
const mover = (contador: number, tomado: boolean): number =>
  Math.min(3, Math.max(0, contador + signo(tomado)));

const deDosBits: Pick<Predictor, 'alEmpezar' | 'apostar' | 'aprender'> = {
  alEmpezar: [1],
  apostar: (guardado) => primero(guardado) >= 2,
  aprender: (guardado, _historia, tomado) => [mover(primero(guardado), tomado)],
};

/** El peso suelto y, detrás, uno por resultado, del más reciente al más antiguo. */
export const suma = ([suelto = 0, ...pesos]: Guardado, historia: Historia): number =>
  historia.toReversed().reduce((total, tomado, i) => total + (pesos[i] ?? 0) * signo(tomado), suelto);

const recortar = (peso: number): number => Math.min(PESO_MAXIMO, Math.max(-PESO_MAXIMO, peso));

export const PREDICTORES: Readonly<Record<IdCorredor, Predictor>> = {
  'siempre-si': {
    nombre: 'Siempre sí',
    enFrase: 'el que siempre dice que sí',
    entrada: porDireccion,
    alEmpezar: [],
    apostar: () => true,
    aprender: (guardado) => guardado,
  },
  'un-bit': {
    nombre: 'Un bit',
    enFrase: 'el de un bit',
    entrada: porDireccion,
    alEmpezar: [0],
    apostar: (guardado) => primero(guardado) === 1,
    aprender: (_guardado, _historia, tomado) => [Number(tomado)],
  },
  'dos-bits': { nombre: 'Dos bits', enFrase: 'el de dos bits', entrada: porDireccion, ...deDosBits },
  gshare: {
    nombre: 'Gshare',
    enFrase: 'gshare',
    entrada: (sitio, historia) => DIRECCION[sitio] ^ enBinario(historia),
    ...deDosBits,
  },
  perceptron: {
    nombre: 'Perceptrón',
    enFrase: 'el perceptrón',
    entrada: porDireccion,
    alEmpezar: [0, 0, 0, 0, 0],
    apostar: (pesos, historia) => suma(pesos, historia) > 0,
    aprender: (pesos, historia, tomado) => {
      const total = suma(pesos, historia);
      if (total > 0 === tomado && Math.abs(total) > UMBRAL) return pesos;
      const entradas = [true, ...historia.toReversed()];
      return pesos.map((peso, i) => recortar(peso + signo(entradas[i] === tomado)));
    },
  },
};

export interface Recorrido {
  readonly historia: Historia;
  readonly tabla: Readonly<Record<number, Guardado>>;
  /** Si acertó cada salto, en orden. */
  readonly aciertos: readonly boolean[];
}

export const SIN_CORRER: Recorrido = {
  historia: Array.from({ length: BITS_DE_HISTORIA }, () => false),
  tabla: {},
  aciertos: [],
};

/** Pasa unos saltos por un predictor, a partir de lo que ya hubiera aprendido. */
export function correr(id: IdCorredor, saltos: readonly Salto[], desde: Recorrido = SIN_CORRER): Recorrido {
  const { entrada, alEmpezar, apostar, aprender } = PREDICTORES[id];
  return saltos.reduce<Recorrido>(({ historia, tabla, aciertos }, { sitio, tomado }) => {
    const donde = entrada(sitio, historia);
    const guardado = tabla[donde] ?? alEmpezar;
    return {
      historia: [...historia.slice(1), tomado],
      tabla: { ...tabla, [donde]: aprender(guardado, historia, tomado) },
      aciertos: [...aciertos, apostar(guardado, historia) === tomado],
    };
  }, desde);
}
