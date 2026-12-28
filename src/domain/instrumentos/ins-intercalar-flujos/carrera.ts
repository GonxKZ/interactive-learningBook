/**
 * El modelo de `perdidas.py`: en cada vuelta, cada conexión manda lo que le deja su ventana, y lo que se pierde se repite en la
 * siguiente. Seis conexiones de HTTP/1.1 contra una de HTTP/2 con los mismos recursos.
 */
import { tirarReal } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';

export const PERDIDAS = [0, 0.002, 0.005, 0.01, 0.02] as const;
export type Perdida = (typeof PERDIDAS)[number];
export const TAMANOS = ['pequenos', 'grandes'] as const;
export type Tamano = (typeof TAMANOS)[number];
/** Cuántos recursos hay y cuántos segmentos lleva cada uno. */
export const RECURSOS: Readonly<Record<Tamano, { readonly cuantos: number; readonly segmentos: number }>> = {
  pequenos: { cuantos: 88, segmentos: 11 },
  grandes: { cuantos: 8, segmentos: 1000 },
};
export const CONEXIONES = 6;
const INICIAL = 10;

export interface Conexion {
  readonly ventana: number;
  /** Mientras no pierda nada, se dobla en cada vuelta. */
  readonly creciendoDeprisa: boolean;
  /** Los segmentos que le faltan de lo que tiene entre manos. */
  readonly faltan: number;
  /** Los que ha perdido en la última vuelta. */
  readonly perdio: number;
}
export interface Corredor {
  readonly conexiones: readonly Conexion[];
  /** Los recursos que todavía no ha pedido ninguna. */
  readonly porPedir: number;
  /** Las vueltas que ha necesitado hasta ahora. */
  readonly vueltas: number;
}
export interface Carrera {
  readonly seis: Corredor;
  readonly una: Corredor;
  readonly azar: Azar;
}

const conexion = (faltan: number): Conexion => ({
  ventana: INICIAL,
  creciendoDeprisa: true,
  faltan,
  perdio: 0,
});
export const carreraNueva = (tamano: Tamano, azar: Azar): Carrera => {
  const { cuantos, segmentos } = RECURSOS[tamano];
  return {
    seis: {
      conexiones: Array.from({ length: CONEXIONES }, () => conexion(0)),
      porPedir: cuantos,
      vueltas: 0,
    },
    una: { conexiones: [conexion(cuantos * segmentos)], porPedir: 0, vueltas: 0 },
    azar,
  };
};

export const haAcabado = ({ conexiones, porPedir }: Corredor): boolean =>
  porPedir === 0 && conexiones.every(({ faltan }) => faltan === 0);
/** Los segmentos que ya tiene el navegador. */
export const yaTiene = ({ conexiones, porPedir }: Corredor, tamano: Tamano): number => {
  const { cuantos, segmentos } = RECURSOS[tamano];
  return (cuantos - porPedir) * segmentos - conexiones.reduce((suma, { faltan }) => suma + faltan, 0);
};

/** Lo que hace una conexión en una vuelta. */
function unaVuelta(
  suya: Conexion,
  perdida: number,
  azar: Azar,
): { readonly suya: Conexion; readonly azar: Azar } {
  const { ventana, creciendoDeprisa, faltan } = suya;
  const salen = Math.min(faltan, ventana);
  let [perdio, sigue] = [0, azar];
  if (perdida > 0)
    for (let i = 0; i < salen; i += 1) {
      const tirada = tirarReal(sigue);
      sigue = tirada.azar;
      if (tirada.valor < perdida) perdio += 1;
    }
  const quedan = faltan - (salen - perdio);
  if (perdio > 0)
    return {
      suya: {
        ventana: Math.max(2, Math.floor(ventana / 2)),
        creciendoDeprisa: false,
        faltan: quedan,
        perdio,
      },
      azar: sigue,
    };
  // Si no ha llenado la ventana, no sabe si cabría más, y no la sube.
  const sube = salen === ventana ? (creciendoDeprisa ? ventana : 1) : 0;
  return { suya: { ventana: ventana + sube, creciendoDeprisa, faltan: quedan, perdio }, azar: sigue };
}

function correr(
  corredor: Corredor,
  tamano: Tamano,
  perdida: number,
  azar: Azar,
): { corredor: Corredor; azar: Azar } {
  if (haAcabado(corredor)) return { corredor, azar };
  const { segmentos } = RECURSOS[tamano];
  let [porPedir, sigue] = [corredor.porPedir, azar];
  const conexiones = corredor.conexiones.map((suya) => {
    const pide = suya.faltan === 0 && porPedir > 0;
    if (pide) porPedir -= 1;
    const da = unaVuelta(pide ? { ...suya, faltan: segmentos } : suya, perdida, sigue);
    sigue = da.azar;
    return da.suya;
  });
  return { corredor: { conexiones, porPedir, vueltas: corredor.vueltas + 1 }, azar: sigue };
}

/** Una vuelta de los dos. Quien ha acabado se queda como está. */
export function otraVuelta({ seis, una, azar }: Carrera, tamano: Tamano, perdida: Perdida): Carrera {
  const primero = correr(seis, tamano, perdida, azar);
  const segundo = correr(una, tamano, perdida, primero.azar);
  return { seis: primero.corredor, una: segundo.corredor, azar: segundo.azar };
}

/** La mitad de las 201 veces que se hizo en el capítulo se acabó en estas vueltas o en menos: las seis y la única. */
export const MEDIANAS: Readonly<
  Record<Tamano, Readonly<Record<Perdida, readonly [seis: number, una: number]>>>
> = {
  pequenos: { 0: [16, 7], 0.002: [17, 10], 0.005: [18, 35], 0.01: [20, 64], 0.02: [26, 106] },
  grandes: { 0: [9, 10], 0.002: [41, 243], 0.005: [77, 432], 0.01: [135, 641], 0.02: [223, 940] },
};
