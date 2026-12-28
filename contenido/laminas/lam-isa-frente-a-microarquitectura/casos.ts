/** Lo que ocurre en los dos núcleos en cada paso de cada recorrido. */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Apuesta } from './nucleos.ts';
import type { NombreDePrograma } from './programas.ts';

export interface Estado {
  readonly programa: NombreDePrograma;
  readonly ciclo: number;
  /** Las instrucciones ya se descifraron en otra vuelta, y salen de la caché de operaciones. */
  readonly yaDescifradas: boolean;
  /** Lo que cree Zen 4 que hará el salto, si hay alguno. */
  readonly apuesta: Apuesta;
  /** Pone delante de cada casilla que se ha pedido un papel con lo que guarda. */
  readonly conNombres: boolean;
}

/** En el papel, a mitad de camino: Zen 4 ya tiene dentro las ocho instrucciones, y el sencillo, dos. */
export const REPOSO: Estado = {
  programa: 'ocho',
  ciclo: 2,
  yaDescifradas: false,
  apuesta: 'salta',
  conNombres: false,
};

/** Un estado por ciclo. */
const con = (
  programa: NombreDePrograma,
  ciclos: readonly number[],
  mas: Partial<Estado> = {},
): readonly Estado[] => ciclos.map((ciclo) => ({ ...REPOSO, programa, ciclo, ...mas }));
const conNombres = (programa: NombreDePrograma, ...ciclos: readonly number[]): readonly Estado[] =>
  con(programa, ciclos, { conNombres: true });

export const PASOS = {
  'dos-ritmos': con('ocho', [0, 1, 2, 3, 4, 6, 10]),
  sueltas: con('sueltas', [0, 1, 2, 3, 4, 10]),
  'en-cadena': con('cadena', [0, 1, 3, 6, 10]),
  'muchas-casillas': [...con('ocho', [0]), ...conNombres('ocho', 0, 2, 4, 6)],
  'cuatro-veces-rax': [...con('parejas', [0]), ...conNombres('parejas', 1, 2, 3, 5), ...con('parejas', [10])],
  copias: [...con('copias', [0]), ...conNombres('copias', 1, 2, 3), ...con('copias', [10])],
  'tres-lecturas': con('lecturas', [0, 2, 4, 6, 7, 15]),
  'segunda-vuelta': con('ocho', [0, 1, 2, 6], { yaDescifradas: true }),
  'no-se-puede': [...con('nulo', [0, 2, 3]), ...conNombres('nulo', 5, 7)],
  'salto-acertado': con('salto', [0, 1, 2, 4, 5, 8]),
  'salto-fallado': con('salto', [0, 1, 3, 4, 5, 8], { apuesta: 'sigue' }),
  'no-la-conoce': con('nueva', [0, 2, 3, 5]),
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
