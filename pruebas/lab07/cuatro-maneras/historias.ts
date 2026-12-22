/**
 * Programas al azar con semilla fija para comparar la mesa «cuatro maneras» con los lenguajes de verdad.
 *
 * Hay cuatro familias. La común se ejecuta en C++, Java, Python y Rust. La de C añade `free` donde caiga,
 * con sus errores. La de Rust fuerza préstamos y movimientos para que el compilador rechace muchos. La de
 * bloques abre y cierra llaves alrededor de los préstamos: sin ella no sale ningún E0597.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { ambitoDe, impedimento } from '#dominio/laboratorios/lab07/cuatro-maneras/ambito.ts';
import type {
  CampoDeClase,
  Configuracion,
  Instruccion,
  Lugar,
  Paso,
} from '#dominio/laboratorios/lab07/cuatro-maneras/tipos.ts';

export const SEMILLA = 20261223;

type VinculoDeCampo = CampoDeClase['vinculo'];

const clase = (izq: VinculoDeCampo, der: VinculoDeCampo): readonly CampoDeClase[] => [
  { nombre: 'izq', vinculo: izq },
  { nombre: 'der', vinculo: der },
];

/** Las clases `Nodo` que se prueban: cada una se compila por separado. */
export const CLASES = [
  clase('compartido', 'compartido'),
  clase('compartido', 'debil'),
  clase('debil', 'compartido'),
  clase('unico', 'unico'),
  clase('unico', 'debil'),
  clase('unico', 'compartido'),
] as const;

export type Familia = 'comun' | 'c' | 'rust' | 'bloques';

export interface Historia {
  readonly clase: number;
  readonly juntos: boolean;
  readonly programa: readonly Instruccion[];
}

const NOMBRES = ['p', 'q', 'r', 's', 't'] as const;
const PASOS: readonly Paso[] = ['mover', 'compartir', 'compartir', 'observar', 'prestar'];

export function crearHistoria(familia: Familia, numero: number): Historia {
  const semillas: Readonly<Record<Familia, number>> = {
    comun: 0,
    c: 1_000_000,
    rust: 2_000_000,
    bloques: 3_000_000,
  };
  let azar: Azar = crearAzar(SEMILLA + semillas[familia] + numero);
  const tirar = (cuantos: number): number => {
    const tirada = tirarEntero(azar, 0, cuantos - 1);
    ({ azar } = tirada);
    return tirada.valor;
  };
  const uno = <T>(lista: readonly [T, ...T[]] | readonly T[], siNo: T): T =>
    lista[tirar(Math.max(1, lista.length))] ?? siNo;

  const cual = numero % CLASES.length;
  const suya = CLASES[cual] ?? CLASES[0];
  const programa: Instruccion[] = [];
  let creados = 0;
  const variable = (): string => {
    const visibles = ambitoDe(programa)
      .flat()
      .map(({ nombre }) => nombre);
    return tirar(5) === 0 ? uno(NOMBRES, 'p') : uno(visibles, 'p');
  };
  const lugar = (): Lugar =>
    tirar(2) === 0 ? { variable: variable() } : { variable: variable(), campo: uno(['izq', 'der'], 'izq') };

  const crear = (): Extract<Instruccion, { readonly tipo: 'crear' }> => {
    const vinculo = suya.some((campo) => campo.vinculo === 'unico') && tirar(3) > 0 ? 'unico' : 'compartido';
    return { tipo: 'crear', variable: uno(NOMBRES, 'p'), objeto: `n${creados + 1}`, vinculo };
  };
  const proponer = (): Instruccion => {
    const suerte = tirar(100);
    if (suerte < 22) return crear();
    if (suerte < 58) {
      const paso = familia === 'rust' && tirar(3) === 0 ? 'prestar' : uno(PASOS, 'mover');
      const hacia: Lugar = tirar(2) === 0 ? { variable: uno(NOMBRES, 'p') } : lugar();
      return { tipo: 'asignar', hacia, de: variable(), paso };
    }
    if (suerte < 68) return { tipo: 'soltar', lugar: lugar() };
    if (suerte < 80) return { tipo: 'usar', lugar: lugar() };
    if (suerte < 88) return { tipo: 'abrir' };
    if (suerte < 94) return { tipo: 'cerrar' };
    return familia === 'c' ? { tipo: 'liberar', lugar: lugar() } : { tipo: 'recolectar' };
  };

  const escribir = (propuesta: Instruccion): void => {
    if (impedimento(suya, programa, propuesta) !== null) return;
    if (propuesta.tipo === 'crear') creados += 1;
    programa.push(propuesta);
  };
  /**
   * Una referencia de fuera recibe algo de dentro del bloque y se usa cuando el bloque ya se ha cerrado.
   * Cada paso puede faltar, y entre uno y otro cae cualquier cosa.
   */
  const escribirBloques = (): void => {
    const prestar = (hacia: string, de: string): Instruccion => ({
      tipo: 'asignar',
      hacia: { variable: hacia },
      de,
      paso: 'prestar',
    });
    const nuevo = (nombre: string): Instruccion => ({ ...crear(), variable: nombre });
    const pasos: readonly (() => Instruccion)[] = [
      () => nuevo('fuera'),
      () => prestar('lleva', 'fuera'),
      () => ({ tipo: 'abrir' }),
      () => nuevo('dentro'),
      () => prestar('lleva', 'dentro'),
      ...(tirar(3) === 0 ? [() => prestar('copia', 'lleva')] : []),
      () => ({ tipo: 'cerrar' }),
      ...(tirar(4) === 0 ? [() => prestar('lleva', 'fuera')] : []),
      () => ({ tipo: 'usar', lugar: { variable: 'lleva' } }),
    ];
    for (const paso of pasos) {
      if (tirar(3) === 0) escribir(proponer());
      if (tirar(12) > 0) escribir(paso());
    }
  };

  if (familia === 'bloques') {
    for (let vueltas = 1 + tirar(2); vueltas > 0; vueltas -= 1) escribirBloques();
  } else {
    const largo = 6 + tirar(16);
    for (let intentos = 0; programa.length < largo && intentos < 400; intentos += 1) escribir(proponer());
  }
  while (ambitoDe(programa).length > 1) programa.push({ tipo: 'cerrar' });
  return { clase: cual, juntos: numero % 4 !== 3, programa };
}

/** La configuración con la que la mesa ejecuta una historia. */
export const configuracionDe = (
  { clase: cual, juntos, programa }: Historia,
  lenguajes: Configuracion['lenguajes'],
): Configuracion => ({ lenguajes, clase: CLASES[cual] ?? CLASES[0], juntos, programa });
