/** Secuencias de `malloc` y `free` al azar, con rachas: crecer, vaciar una parte y volver a crecer. */
import { MONTON_NUEVO, liberar, pedir } from '#dominio/laboratorios/lab08/comun/asignador.ts';
import { crearDado } from '../comun/dado.ts';

export const SEMILLA = 20_261_222;

export interface Orden {
  /** Bytes que pide, o `null` si libera. */
  readonly pide: number | null;
  /** Si libera, qué petición de las anteriores, contando desde cero. */
  readonly libera: number;
}

export type Caso = readonly Orden[];

/**
 * La mitad de los casos piden siempre lo mismo, como los nodos de `std::list<long>`,
 * `std::unordered_map<long, long>` y `std::map<long, long>`. En los demás se mezclan tamaños.
 */
const NODOS = [24, 48, 40, 100] as const;

export function generarCasos(cuantos: number): readonly Caso[] {
  const tirar = crearDado(SEMILLA);
  return Array.from({ length: cuantos }, (_, orden): Caso => {
    const vivos: number[] = [];
    const ordenes: Orden[] = [];
    const fijo = orden % 2 === 0 ? (NODOS[(orden / 2) % NODOS.length] ?? 24) : null;
    const variedad = tirar(0, 2);
    const tamano = (): number => {
      if (fijo !== null) return fijo;
      const suerte = tirar(0, 9);
      if (variedad === 0 || suerte < 6) return NODOS[tirar(0, NODOS.length - 1)] ?? 24;
      return variedad === 1 || suerte < 9 ? tirar(1, 1500) : tirar(1, 40_000);
    };
    let pedidos = 0;
    let ganasDePedir = 10;
    const largo = tirar(20, 300);
    while (ordenes.length < largo) {
      if (tirar(0, 24) === 0) ganasDePedir = [1, 3, 5, 7, 10][tirar(0, 4)] ?? 5;
      if (vivos.length === 0 || tirar(1, 10) <= ganasDePedir) {
        ordenes.push({ pide: tamano(), libera: -1 });
        vivos.push(pedidos);
        pedidos += 1;
      } else {
        // Unas veces el último, otras el primero y casi siempre cualquiera.
        const suerte = tirar(0, 5);
        const cual = suerte === 0 ? vivos.length - 1 : suerte === 1 ? 0 : tirar(0, vivos.length - 1);
        ordenes.push(...vivos.splice(cual, 1).map((libera) => ({ pide: null, libera })));
      }
    }
    return ordenes;
  });
}

/** Dónde deja el modelo cada petición del caso, en bytes desde la primera. */
export function posicionesDelMotor(caso: Caso): readonly number[] {
  let monton = MONTON_NUEVO;
  const posiciones: number[] = [];
  for (const { pide, libera } of caso) {
    if (pide === null) monton = liberar(monton, posiciones[libera] ?? 0);
    else {
      const entrega = pedir(monton, pide);
      monton = entrega.monton;
      posiciones.push(entrega.posicion);
    }
  }
  return posiciones.map((posicion) => posicion - MONTON_NUEVO.cima);
}
