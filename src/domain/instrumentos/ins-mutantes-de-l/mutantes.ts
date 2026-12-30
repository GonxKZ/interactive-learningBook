/** Mutantes de una función de L: la misma función con una sola ficha cambiada. */
import { CONDICIONES, analizar, interpretar, partirEnFichas } from '#dominio/lenguaje-l/index.ts';
import type { ReglaCargada } from '#dominio/lenguaje-l/index.ts';

/** La función que se prueba. Recibe uno o dos `Ent` y devuelve algo que se puede escribir. */
export interface Funcion {
  readonly nombre: string;
  readonly fuente: string;
  readonly parametros: 1 | 2;
}

export interface Mutante {
  /** Dónde empieza en la fuente la ficha que se cambia. */
  readonly desde: number;
  readonly linea: number;
  readonly habia: string;
  readonly pone: string;
  /** La función entera, con el cambio hecho. */
  readonly fuente: string;
}

const CAMBIOS: Readonly<Record<string, string>> = {
  '+': '-',
  '-': '+',
  '*': '/',
  '/': '*',
  '%': '/',
  '<': '<=',
  '<=': '<',
  '>': '>=',
  '>=': '>',
  '==': '!=',
  '!=': '==',
  y: 'o',
  o: 'y',
};

const conPrueba = ({ nombre, parametros }: Funcion, fuente: string): string => `${fuente}
regla prueba(p: Particula, dt: Num) -> Particula {
    escribe(texto(${nombre}(${['p.id', 'p.edad'].slice(0, parametros).join(', ')})));
    devuelve p;
}
`;

const cargadas = new Map<string, ReglaCargada | null>();

function regla(funcion: Funcion, fuente: string): ReglaCargada | null {
  const programa = conPrueba(funcion, fuente);
  const guardada = cargadas.get(programa);
  if (guardada !== undefined) return guardada;
  const { comprobado } = analizar(programa);
  const nueva = comprobado === null ? null : (interpretar(comprobado, CONDICIONES).reglas[0] ?? null);
  cargadas.set(programa, nueva);
  return nueva;
}

/** Un mutante por cada ficha que se puede cambiar y sigue dejando un programa de L. */
export function mutantesDe(funcion: Funcion): readonly Mutante[] {
  const { fuente } = funcion;
  return partirEnFichas(fuente).fichas.flatMap(({ clase, lexema, tramo: { inicio, fin } }) => {
    const pone = clase === 'entero' ? String(BigInt(lexema) + 1n) : CAMBIOS[lexema];
    if (pone === undefined) return [];
    const suyo = fuente.slice(0, inicio.indice) + pone + fuente.slice(fin.indice);
    if (regla(funcion, suyo) === null) return [];
    return [{ desde: inicio.indice, linea: inicio.linea, habia: lexema, pone, fuente: suyo }];
  });
}

/** Lo que sale al llamar a la función, o por qué ha fallado. */
export function llamar(funcion: Funcion, fuente: string, argumentos: readonly string[]): string {
  const suya = regla(funcion, fuente);
  if (suya === null) throw new TypeError(`No es una función de L:\n${fuente}`);
  const [a = '0', b = '0'] = argumentos;
  const { salida, fallo } = suya.aplicar({ id: BigInt(a), x: 0, y: 0, vx: 0, vy: 0, edad: BigInt(b) }, 0);
  return fallo === null ? (salida.at(-1) ?? '') : fallo.clase;
}
