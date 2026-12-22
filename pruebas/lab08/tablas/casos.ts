/** Casos al azar, siempre los mismos: los genera una semilla fija y los usan el programa y el motor. */
import { normalizar } from '#dominio/laboratorios/lab08/tablas/modelo.ts';
import type { Borrado, Estrategia, Forma, Operacion } from '#dominio/laboratorios/lab08/tablas/modelo.ts';
import { crearDado } from '../comun/dado.ts';

export const SEMILLA = 20_261_223;
const OPERACIONES_POR_CASO = 40;

export interface Caso {
  readonly forma: Forma;
  readonly operaciones: readonly Operacion[];
}

const TABLAS: readonly (readonly [Estrategia, Borrado])[] = [
  ['listas', 'desplazar'],
  ['control', 'lapidas'],
  ['lineal', 'lapidas'],
  ['lineal', 'desplazar'],
  ['robin-hood', 'desplazar'],
  ['control', 'lapidas'],
  ['listas', 'desplazar'],
  ['lineal', 'a-lo-bruto'],
  ['control', 'a-lo-bruto'],
];

export function generarCasos(cuantos: number): readonly Caso[] {
  const tirar = crearDado(SEMILLA);
  return Array.from({ length: cuantos }, (_, orden): Caso => {
    const [estrategia, borrado] = TABLAS[orden % TABLAS.length] ?? ['listas', 'desplazar'];
    const maxima = [15, 60, 5000][tirar(0, 2)] ?? 60;
    // Unos casos solo crecen y otros ponen y quitan a partes iguales.
    const ganasDePoner = tirar(4, 9);
    return {
      forma: normalizar({
        estrategia,
        borrado,
        capacidad: 2 ** tirar(2, 5),
        carga: [50, 75, 90, 100, 200][tirar(0, 4)] ?? 75,
        semilla: tirar(0, 2 ** 31 - 1),
        deUnVistazo: tirar(0, 3) > 0,
        bitsDeEtiqueta: tirar(0, 2) === 0 ? tirar(0, 6) : 7,
        montonUsado: tirar(0, 1) === 1,
        // No cambia ningún desplazamiento: el programa y el motor cuentan desde lo primero que da `malloc`.
        principio: 16 * (orden % 4),
      }),
      operaciones: Array.from({ length: OPERACIONES_POR_CASO }, (): Operacion => {
        const suerte = tirar(0, 10);
        const tipo = suerte < ganasDePoner ? 'poner' : suerte % 2 === 0 ? 'quitar' : 'buscar';
        return { tipo, clave: tirar(0, maxima) };
      }),
    };
  });
}
