/** Dónde va cada partícula en la caja, a quién alcanza la que pasa y qué trozo de la memoria hay en el registro. */
import {
  CARRILES,
  ultimaVuelta,
  vueltasDe,
} from '#dominio/instrumentos/ins-particulas-versiones/carriles.ts';
import type { EstadoDeCarriles } from '#dominio/instrumentos/ins-particulas-versiones/carriles.ts';
import { ladoDeCaja, celdasVecinas, empujar } from '#dominio/particulas/modelo.ts';
import type { Particula } from '#dominio/particulas/modelo.ts';

export type Papel = 'en-el-registro' | 'en-la-celda' | 'apagada' | 'vecina' | 'lejos';

export interface Punto {
  readonly id: number;
  readonly x: number;
  /** Hacia abajo, como en la pantalla. En la caja va hacia arriba. */
  readonly y: number;
  readonly papel: Papel;
}

export interface Sitio {
  readonly x: number;
  readonly y: number;
}

export interface PlanoDeLaCelda {
  readonly lado: number;
  readonly celdas: readonly (Sitio & {
    readonly celda: number;
    readonly ancho: number;
    readonly alto: number;
    readonly mira: boolean;
    readonly suya: boolean;
  })[];
  readonly puntos: readonly Punto[];
  /** La vecina que pasa y la que ha pasado antes, si las hay. */
  readonly pasa: Sitio | null;
  readonly venia: Sitio | null;
  /** De la que pasa a cada una de las que empuja. */
  readonly empujones: readonly (Sitio & { readonly id: number })[];
}

/** La memoria entera, un cuadro por sitio, y el trozo que hay ahora en el registro. */
export interface Tira {
  readonly sitios: readonly { readonly sitio: number; readonly suyo: boolean; readonly empieza: boolean }[];
  readonly ventana: { readonly desde: number; readonly cuantos: number };
}

const enPantalla = (lado: number, { x, y }: Particula): Sitio => ({ x, y: lado - y });

function papelDe(
  estado: EstadoDeCarriles,
  sitio: number,
  primera: number,
  vecinas: ReadonlySet<number>,
): Papel {
  const dentro = sitio >= primera && sitio < primera + CARRILES;
  if (sitio >= estado.desde && sitio < estado.hasta) return dentro ? 'en-el-registro' : 'en-la-celda';
  if (estado.version === 'P7' && dentro) return 'apagada';
  return vecinas.has(sitio) ? 'vecina' : 'lejos';
}

export function planoDe(estado: EstadoDeCarriles): PlanoDeLaCelda {
  const lado = ladoDeCaja(estado.cuantas);
  const { celdasPorLado, particulas, celda: suya } = estado;
  const { registro, vecina } = ultimaVuelta(estado);
  const primera = estado.registros[registro] ?? 0;
  const mira = new Set(celdasVecinas(suya, celdasPorLado));
  const vecinas = new Set(estado.vecinas);
  const otra = vecina === null ? undefined : particulas[vecina];
  const antes =
    estado.vuelta < 2
      ? undefined
      : particulas[estado.vecinas[(estado.vuelta - 2) % estado.vecinas.length] ?? 0];
  return {
    lado,
    celdas: Array.from({ length: celdasPorLado ** 2 }, (_, celda) => {
      const columna = celda % celdasPorLado;
      const fila = (celda - columna) / celdasPorLado;
      // La última celda de cada lado llega hasta la pared.
      const hasta = (cual: number): number => (cual === celdasPorLado - 1 ? lado : cual + 1);
      return {
        celda,
        x: columna,
        y: lado - hasta(fila),
        ancho: hasta(columna) - columna,
        alto: hasta(fila) - fila,
        mira: mira.has(celda),
        suya: celda === suya,
      };
    }),
    puntos: particulas.map((una, sitio) => ({
      id: una.id,
      ...enPantalla(lado, una),
      papel: papelDe(estado, sitio, primera, vecinas),
    })),
    pasa: otra === undefined ? null : enPantalla(lado, otra),
    venia: antes === undefined ? null : enPantalla(lado, antes),
    empujones:
      otra === undefined
        ? []
        : particulas.flatMap((una, sitio) =>
            papelDe(estado, sitio, primera, vecinas) !== 'en-el-registro' ||
            sitio === vecina ||
            empujar(una, otra) === null
              ? []
              : [{ id: una.id, ...enPantalla(lado, una) }],
          ),
  };
}

export function tiraDe(estado: EstadoDeCarriles): Tira {
  const { registro } = ultimaVuelta(estado);
  const desde = estado.registros[registro] ?? estado.desde;
  const hasta = estado.version === 'P6' ? estado.hasta : estado.cuantas;
  return {
    sitios: estado.particulas.map((_, sitio) => ({
      sitio,
      suyo: sitio >= estado.desde && sitio < estado.hasta,
      empieza: estado.version === 'P7' && sitio > 0 && sitio % CARRILES === 0,
    })),
    ventana: { desde, cuantos: Math.max(0, Math.min(CARRILES, hasta - desde)) },
  };
}

/** De todos los carriles que han pasado, cuántos han sumado algo. */
export function aprovechados(estado: EstadoDeCarriles): {
  readonly suman: number;
  readonly pasados: number;
  readonly faltan: number;
} {
  return {
    suman: estado.sumas.reduce((total, { veces }) => total + veces, 0),
    pasados: estado.vuelta * CARRILES,
    faltan: (vueltasDe(estado) - estado.vuelta) * CARRILES,
  };
}
