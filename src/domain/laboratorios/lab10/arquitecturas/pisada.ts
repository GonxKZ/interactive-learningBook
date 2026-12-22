/**
 * Cuánta memoria recorre un programa en un fotograma, con tantas partículas como se quiera.
 *
 * Con un millón de partículas no hace falta moverlas para contarlo: la disposición se repite. Cada 16
 * partículas de cada clase, todos los bloques han avanzado un número entero de líneas y todo vuelve a
 * caer en el mismo sitio dentro de la suya.
 */
import { lineasDe, NIVELES_ZEN4 } from '../../lab02/comun/cache.ts';
import { recordar } from '../comun/recordar.ts';
import { claveDeMundo, clasesDe, disponer } from './disposicion.ts';
import type { Disposicion, FichaDeParticula, IdPrograma, Lectura, Mundo, Sistema } from './disposicion.ts';

export const BYTES_POR_LINEA = 64;

export interface Pisada {
  /** Líneas de caché distintas que toca un fotograma. */
  readonly lineas: number;
  /** Bytes distintos que lee o escribe en ellas. */
  readonly bytes: number;
  /** Líneas que pide contando cada pasada: más que `lineas` si varios sistemas recorren lo mismo. */
  readonly pedidas: number;
}

/** Los datos que toca un sistema de una partícula, sin repetir. */
export function datosQueToca(ficha: FichaDeParticula, sistema: Sistema): readonly Lectura[] {
  const { x, y, vx, vy, fx, fy, brillo, regla } = ficha;
  const cuatro = (...direcciones: readonly (number | null)[]): readonly Lectura[] =>
    direcciones.flatMap((direccion) => (direccion === null ? [] : [{ direccion, bytes: 4 }]));
  switch (sistema) {
    case 'todo':
      return [...ficha.llegar, ...cuatro(x, y, vx, vy, fx, fy, brillo)];
    case 'amortiguar':
      return cuatro(fx, fy, regla?.ligereza ?? null);
    case 'caer':
      return cuatro(vx, vy, fx, fy, regla?.peso ?? null);
    case 'frenar':
      return cuatro(vx, vy, regla?.freno ?? null);
    case 'mover':
      return cuatro(x, y, vx, vy);
    case 'rebotar':
      return cuatro(x, y, vx, vy, brillo, regla?.rebote ?? null);
  }
}

/** Cuenta una a una las líneas que toca un fotograma. */
export function pisar({ fichas, visitas }: Disposicion): Pisada {
  const porSistema = new Map<Sistema, Set<number>>();
  const datos = new Map<number, number>();
  for (const { particula, sistema } of visitas) {
    const ficha = fichas[particula];
    if (ficha === undefined) continue;
    const suyas = porSistema.get(sistema) ?? new Set<number>();
    porSistema.set(sistema, suyas);
    for (const { direccion, bytes } of datosQueToca(ficha, sistema)) {
      suyas.add(Math.floor(direccion / BYTES_POR_LINEA));
      datos.set(direccion, bytes);
    }
  }
  const pasadas = [...porSistema.values()];
  return {
    lineas: new Set(pasadas.flatMap((lineas) => [...lineas])).size,
    bytes: [...datos.values()].reduce((suma, bytes) => suma + bytes, 0),
    pedidas: pasadas.reduce((suma, { size }) => suma + size, 0),
  };
}

const PARTICULAS_POR_PERIODO_Y_CLASE = 16;

function calcularPisada(programa: IdPrograma, mundo: Mundo): Pisada {
  const periodo = PARTICULAS_POR_PERIODO_Y_CLASE * clasesDe(mundo).length;
  const contar = (cuantas: number): Pisada => pisar(disponer(programa, { ...mundo, cuantas }));
  if (mundo.cuantas < 2 * periodo) return contar(mundo.cuantas);
  const resto = periodo + (mundo.cuantas % periodo);
  const veces = (mundo.cuantas - resto) / periodo;
  const una = contar(resto);
  const otra = contar(resto + periodo);
  const seguir = (campo: keyof Pisada): number => una[campo] + veces * (otra[campo] - una[campo]);
  return { lineas: seguir('lineas'), bytes: seguir('bytes'), pedidas: seguir('pedidas') };
}

/** La pisada de un programa con cualquier número de partículas, sin colocarlas todas. */
export const pisada: (programa: IdPrograma, mundo: Mundo) => Pisada = recordar(
  (programa: IdPrograma, mundo: Mundo) => `${programa} ${claveDeMundo(mundo)}`,
  calcularPisada,
);

export type NivelDeZen4 = 'L1d' | 'L2' | 'L3' | 'memoria';

const [L1, L2, L3] = NIVELES_ZEN4;

/**
 * El nivel más cercano de un Zen 4 en el que caben esas líneas todas a la vez. La L3 es exclusiva: no
 * guarda lo que ya está en L2, así que entre las dos guardan la suma.
 */
export function nivelQueLaGuarda(lineas: number): NivelDeZen4 {
  if (lineas <= lineasDe(L1)) return 'L1d';
  const enL2 = L2 === undefined ? 0 : lineasDe(L2);
  if (lineas <= enL2) return 'L2';
  return lineas <= enL2 + (L3 === undefined ? 0 : lineasDe(L3)) ? 'L3' : 'memoria';
}
