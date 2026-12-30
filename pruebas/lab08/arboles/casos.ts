/** Casos al azar, siempre los mismos: los genera una semilla fija y los usan el programa y el motor. */
import { normalizar } from '#dominio/laboratorios/lab08/arboles/modelo.ts';
import type { Estrategia, Forma, Operacion } from '#dominio/laboratorios/lab08/arboles/modelo.ts';
import { crearDado } from '../comun/dado.ts';

export const SEMILLA = 20_261_224;
const OPERACIONES_POR_CASO = 60;

export interface Caso {
  readonly forma: Forma;
  readonly operaciones: readonly Operacion[];
}

const FORMAS: readonly (readonly [Estrategia, number])[] = [
  ['rojinegro', 4],
  ['b', 4],
  ['rojinegro', 4],
  ['b', 8],
  ['ordenado', 4],
  ['rojinegro', 4],
  ['b', 4],
  ['b', 16],
];

export function generarCasos(cuantos: number): readonly Caso[] {
  const tirar = crearDado(SEMILLA);
  return Array.from({ length: cuantos }, (_, orden): Caso => {
    const [estrategia, hijos] = FORMAS[orden % FORMAS.length] ?? ['rojinegro', 4];
    const maxima = [20, 60, 5000][tirar(0, 2)] ?? 60;
    // Unos casos ponen casi siempre y otros ponen y quitan a partes iguales.
    const ganasDePoner = tirar(9, 17);
    return {
      forma: normalizar({ estrategia, hijos, recambios: 0, semilla: 0, principio: 16 * tirar(0, 3) }),
      operaciones: Array.from({ length: OPERACIONES_POR_CASO }, (__, vez): Operacion => {
        const suerte = tirar(0, 19);
        const tipo =
          suerte === 19
            ? 'recorrer'
            : suerte < ganasDePoner
              ? 'poner'
              : suerte % 3 === 0
                ? 'buscar'
                : 'quitar';
        // Al principio de un caso de cada tres las claves llegan en orden, que es cuando más hay que girar.
        const enOrden = orden % 3 === 0 && vez < 20;
        return { tipo, clave: enOrden ? vez : tirar(0, maxima) };
      }),
    };
  });
}
