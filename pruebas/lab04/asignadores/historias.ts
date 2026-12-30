/**
 * Historias de `malloc`, `realloc`, `free` y `malloc_trim` hechas al azar, y lo que el modelo de glibc
 * dice que pasa en cada operación. Lo comparten el medidor y la prueba de la integración continua.
 */
import { crearAzar, elegir, tirarEntero, tirarReal } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import {
  PAGINA,
  bytesResidentes,
  crearGlibc,
  finDelMonton,
  glibc,
  recortar,
} from '#dominio/laboratorios/lab04/asignadores/glibc.ts';
import type { EstadoDeGlibc } from '#dominio/laboratorios/lab04/asignadores/glibc.ts';

export type Operacion =
  | { readonly tipo: 'pedir'; readonly bytes: number }
  | { readonly tipo: 'liberar'; readonly cual: number }
  | { readonly tipo: 'cambiar'; readonly cual: number; readonly bytes: number }
  | { readonly tipo: 'recortar' };

/** Los tamaños de cada historia salen de una de estas mezclas: así se ejercitan todos los caminos. */
const MEZCLAS: readonly [
  readonly (readonly [number, number])[],
  ...(readonly (readonly [number, number])[])[],
] = [
  [[1, 200]],
  [
    [1, 120],
    [1000, 1200],
  ],
  [
    [1, 1100],
    [1000, 5000],
  ],
  [
    [900, 9000],
    [20_000, 60_000],
  ],
  [
    [1, 600],
    [30_000, 110_000],
    [120_000, 400_000],
  ],
  [
    [500, 700],
    [1040, 1100],
    [1500, 1600],
  ],
];

/** Una historia de `largo` operaciones: `cual` es el número de la operación que entregó el bloque. */
export function generarHistoria(semilla: number, largo: number): readonly Operacion[] {
  let azar: Azar = crearAzar(semilla);
  const tirar = <T>(tirada: { readonly valor: T; readonly azar: Azar }): T => {
    ({ azar } = tirada);
    return tirada.valor;
  };
  const mezcla = tirar(elegir(azar, MEZCLAS));
  // Con pocos tamaños distintos se repiten, y hay más ajustes exactos.
  const tamanos = Array.from({ length: tirar(tirarEntero(azar, 2, 40)) }, () => {
    const [minimo, maximo] = mezcla[tirar(tirarEntero(azar, 0, mezcla.length - 1))] ?? [1, 100];
    return tirar(tirarEntero(azar, minimo, maximo));
  });
  const uno = (): number => tamanos[tirar(tirarEntero(azar, 0, tamanos.length - 1))] ?? 1;
  let tendencia = 0.5;
  let vivos: readonly number[] = [];
  const historia: Operacion[] = [];
  for (let paso = 0; paso < largo; paso += 1) {
    if (tirar(tirarReal(azar)) < 0.03) tendencia = tirar(tirarReal(azar));
    const suerte = tirar(tirarReal(azar));
    const cual = vivos[tirar(tirarEntero(azar, 0, Math.max(0, vivos.length - 1)))];
    if (suerte < 0.01) historia.push({ tipo: 'recortar' });
    else if (cual === undefined || suerte < 0.15 + 0.6 * tendencia) {
      historia.push({ tipo: 'pedir', bytes: uno() });
      vivos = [...vivos, paso];
    } else {
      vivos = vivos.filter((otro) => otro !== cual);
      if (suerte > 0.95) {
        historia.push({ tipo: 'cambiar', cual, bytes: uno() });
        vivos = [...vivos, paso];
      } else historia.push({ tipo: 'liberar', cual });
    }
  }
  return historia;
}

export function escribirHistoria(historia: readonly Operacion[]): string {
  return historia
    .map((operacion) => {
      switch (operacion.tipo) {
        case 'pedir':
          return `+${operacion.bytes}`;
        case 'liberar':
          return `-${operacion.cual}`;
        case 'cambiar':
          return `~${operacion.cual},${operacion.bytes}`;
        case 'recortar':
          return '!';
      }
    })
    .join(' ');
}

const ultimo = (estado: EstadoDeGlibc, pasos: readonly { readonly estado: EstadoDeGlibc }[]): EstadoDeGlibc =>
  pasos.at(-1)?.estado ?? estado;

/** Dónde ha quedado un bloque y cuántos bytes suyos se pueden usar. */
function sitioDe({ trozos, proyecciones }: EstadoDeGlibc, id: string): readonly [number, number] {
  const trozo = trozos.find((uno) => uno.uso === 'bloque' && uno.id === id);
  if (trozo !== undefined) return [trozo.desde + 16, trozo.bytes - 8];
  const aparte = proyecciones.find((una) => una.id === id);
  return [-1, aparte === undefined ? 0 : aparte.bytes - 24];
}

/** El modelo después de cada operación, y el nombre del bloque que entrega, si entrega alguno. */
function repetir(
  historia: readonly Operacion[],
): readonly { readonly estado: EstadoDeGlibc; readonly id: string }[] {
  let estado = crearGlibc();
  /** Qué nombre tiene en el modelo el bloque que entregó cada operación. */
  const nombres = new Map<number, string>();
  return historia.map((operacion, paso) => {
    let id = '';
    if (operacion.tipo === 'pedir') {
      id = `${paso}`;
      estado = ultimo(estado, glibc.pedir(estado, { id, bytes: operacion.bytes }));
    } else if (operacion.tipo === 'recortar') {
      estado = ultimo(estado, recortar(estado));
    } else {
      const suyo = nombres.get(operacion.cual) ?? '';
      if (operacion.tipo === 'liberar') estado = ultimo(estado, glibc.liberar(estado, suyo));
      else {
        id = suyo;
        estado = ultimo(estado, glibc.cambiar(estado, { id, bytes: operacion.bytes }));
      }
    }
    if (id !== '') nombres.set(paso, id);
    return { estado, id };
  });
}

/** Lo que el modelo dice de cada operación, en el mismo formato que `ejecutar.c`. */
export const predecir = (historia: readonly Operacion[]): readonly string[] =>
  repetir(historia).map(({ estado, id }) => {
    const [donde, utilizables] = id === '' ? [-1, 0] : sitioDe(estado, id);
    return [donde, utilizables, finDelMonton(estado), bytesResidentes(estado) / PAGINA].join(',');
  });

/** Las llamadas al sistema de la historia entera: `brk`, `mmap`, `munmap`, `mremap` y `madvise`. */
export function llamadasDe(historia: readonly Operacion[]): string {
  const { brk, mmap, munmap, mremap, madvise } = (repetir(historia).at(-1)?.estado ?? crearGlibc()).llamadas;
  return [brk, mmap, munmap, mremap, madvise].join(',');
}
