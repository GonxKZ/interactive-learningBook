/** Casos al azar, siempre los mismos: los genera una semilla fija y los usan el programa y el motor. */
import type { Estructura, Handle, Operacion } from '#dominio/laboratorios/lab08/conjunto-disperso/modelo.ts';
import { crearDado } from '../comun/dado.ts';
import type { Dado } from '../comun/dado.ts';

export const SEMILLA = 20_261_216;
export const UNIVERSO = 64;
export const CASILLAS = 32;
const OPERACIONES_POR_CASO = 32;

export interface Caso {
  readonly estructura: Estructura;
  readonly sucia: boolean;
  readonly handles: boolean;
  readonly bits: number;
  readonly semilla: number;
  readonly operaciones: readonly Operacion[];
}

/** Más altas que bajas, y casi siempre entre los mismos números, para que se encuentren. */
function sueltas(tirar: Dado, estructura: Estructura): readonly Operacion[] {
  const valor = (): number => (tirar(0, 3) === 0 ? tirar(0, UNIVERSO - 1) : tirar(0, 23));
  return Array.from({ length: OPERACIONES_POR_CASO }, (): Operacion => {
    const suerte = tirar(0, 19);
    if (suerte < 9) return { tipo: 'meter', valor: valor() };
    if (suerte < 13) return { tipo: 'quitar', valor: valor() };
    if (suerte < 17) return { tipo: 'contiene', valor: valor() };
    if (suerte < 18) return { tipo: 'recorrer' };
    if (suerte < 19 && estructura === 'disperso')
      return { tipo: 'quitar-pares', sentido: tirar(0, 1) === 0 ? 'adelante' : 'atras' };
    return { tipo: tirar(0, 3) === 0 ? 'vaciar' : 'recorrer' };
  });
}

/** Crea, usa y destruye objetos en ocho ranuras, también con handles viejos. */
function conHandles(tirar: Dado, bits: number): readonly Operacion[] {
  const generaciones = new Map<number, number>();
  const vivas = new Set<number>();
  const repartidos: Handle[] = [];
  return Array.from({ length: OPERACIONES_POR_CASO }, (): Operacion => {
    const ranura = tirar(0, 7);
    const elegido = repartidos[tirar(0, Math.max(0, repartidos.length - 1))];
    if (!vivas.has(ranura) && (elegido === undefined || tirar(0, 1) === 0)) {
      vivas.add(ranura);
      repartidos.push({ ranura, generacion: generaciones.get(ranura) ?? 0 });
      return { tipo: 'crear', ranura };
    }
    if (elegido === undefined) return { tipo: 'recorrer' };
    if (tirar(0, 1) === 0) return { tipo: 'usar', handle: elegido };
    if (vivas.has(elegido.ranura) && elegido.generacion === (generaciones.get(elegido.ranura) ?? 0)) {
      vivas.delete(elegido.ranura);
      generaciones.set(elegido.ranura, (elegido.generacion + 1) % 2 ** bits);
    }
    return { tipo: 'destruir', handle: elegido };
  });
}

export function generarCasos(cuantos: number): readonly Caso[] {
  const tirar = crearDado(SEMILLA);
  return Array.from({ length: cuantos }, (_, orden): Caso => {
    const clase = orden % 4;
    const estructura: Estructura = clase === 1 ? 'bits' : clase === 2 ? 'hash' : 'disperso';
    const handles = clase === 3;
    const bits = handles ? tirar(0, 8) : 0;
    return {
      estructura,
      sucia: estructura === 'disperso' && tirar(0, 1) === 1,
      handles,
      bits,
      semilla: tirar(0, 2 ** 31),
      operaciones: handles ? conHandles(tirar, bits) : sueltas(tirar, estructura),
    };
  });
}
