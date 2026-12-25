/** Dónde va la tarjeta de cada trozo, y lo que se dibuja a su alrededor. */
import type {
  Configuracion,
  Estado,
  IdExpresion,
} from '#dominio/instrumentos/ins-ordenes-posibles/estado.ts';
import { esperaA } from '#dominio/instrumentos/ins-ordenes-posibles/evaluacion.ts';
import { EXPRESIONES } from '#dominio/instrumentos/ins-ordenes-posibles/expresiones.ts';
import {
  acabada,
  aMedias,
  disponibles,
  evaluacionesDe,
} from '#dominio/instrumentos/ins-ordenes-posibles/ordenes.ts';

/** De arriba abajo, cada una detrás de las que espera. A lo ancho, encima de lo que se hace con ella. */
export interface Sitio {
  readonly columna: number;
  readonly fila: number;
  readonly ancho: number;
}

interface Colocacion {
  readonly columnas: number;
  readonly filas: number;
  readonly sitios: Readonly<Record<string, Sitio>>;
}

const en = (columna: number, fila: number, ancho = 1): Sitio => ({ columna, fila, ancho });

const DOS_LLAMADAS: Colocacion = {
  columnas: 2,
  filas: 2,
  sitios: { a: en(0, 0), b: en(1, 0), signo: en(0, 1, 2) },
};

const LAS_DEMAS: Readonly<Partial<Record<IdExpresion, Colocacion>>> = {
  'dos-incrementos': {
    columnas: 2,
    filas: 3,
    sitios: {
      'sube-1': en(0, 0),
      'pasa-1': en(0, 1),
      'sube-2': en(1, 0),
      'pasa-2': en(1, 1),
      ver: en(0, 2, 2),
    },
  },
  'dos-recursos': {
    columnas: 2,
    filas: 3,
    sitios: { pedir: en(0, 0), entregar: en(0, 1), g: en(1, 0), llamar: en(0, 2, 2) },
  },
  puntos: {
    columnas: 2,
    filas: 2,
    sitios: { leer: en(0, 0), premio: en(1, 0), sumar: en(0, 1, 2) },
  },
  casilla: {
    columnas: 2,
    filas: 2,
    sitios: { crear: en(0, 0), contar: en(1, 0), guardar: en(0, 1, 2) },
  },
  'tres-llamadas': {
    columnas: 3,
    filas: 3,
    sitios: { a: en(0, 0), b: en(1, 0), c: en(2, 0), producto: en(1, 1, 2), suma: en(0, 2, 3) },
  },
};

export const colocacionDe = (expresion: IdExpresion): Colocacion => LAS_DEMAS[expresion] ?? DOS_LLAMADAS;

/** De la que acaba antes a la que la espera. Todas bajan rectas, menos si las dos están en la misma fila. */
export interface Flecha {
  readonly desde: string;
  readonly hacia: string;
  readonly sentido: 'abajo' | 'derecha' | 'izquierda';
  /** Cuántas filas baja. */
  readonly filas: number;
}

export function flechasDe({ expresion, edicion }: Configuracion): readonly Flecha[] {
  const { sitios } = colocacionDe(expresion);
  return EXPRESIONES[expresion].evaluaciones.flatMap((una) =>
    esperaA(una, edicion).flatMap((otra): readonly Flecha[] => {
      const [sale, llega] = [sitios[otra], sitios[una.id]];
      if (sale === undefined || llega === undefined) return [];
      const filas = llega.fila - sale.fila;
      const deLado = llega.columna > sale.columna ? 'derecha' : 'izquierda';
      return [{ desde: otra, hacia: una.id, sentido: filas > 0 ? 'abajo' : deLado, filas }];
    }),
  );
}

export interface ComoEsta {
  readonly como: 'puede' | 'espera' | 'hecha' | 'nunca';
  /** Qué puesto le tocó, contando desde 1, o 0 si todavía no se ha hecho. */
  readonly lugar: number;
}

export function comoEsta(estado: Estado, id: string): ComoEsta {
  const lugar = estado.hechas.indexOf(id) + 1;
  if (lugar > 0) return { como: 'hecha', lugar };
  if (acabada(estado)) return { como: 'nunca', lugar };
  return { como: disponibles(estado).some((una) => una.id === id) ? 'puede' : 'espera', lugar };
}

export interface Argumento extends Sitio {
  /** El primero es el 1. */
  readonly numero: number;
  readonly filas: number;
  /** Hasta C++14 sus trozos van sueltos. Desde C++17 va entero, y si se empieza hay que acabarlo. */
  readonly como: 'suelto' | 'entero' | 'abierto';
}

export function argumentosDe(estado: Estado): readonly Argumento[] {
  const { sitios } = colocacionDe(estado.expresion);
  const abiertos = new Set(aMedias(estado).map(({ argumento }) => argumento));
  const porArgumento = Map.groupBy(
    evaluacionesDe(estado).filter(({ argumento }) => argumento !== undefined),
    ({ argumento }) => argumento ?? '',
  );
  // Aunque uno tenga menos trozos, los dos marcos miden lo mismo: son las dos mitades de la misma lista.
  const filas = Math.max(0, ...Array.from(porArgumento.values(), (suyas) => suyas.length));
  return Array.from(porArgumento, ([argumento, [primera]], cual) => {
    const { columna, ancho, fila } = sitios[primera?.id ?? ''] ?? en(cual, 0);
    return {
      numero: cual + 1,
      como: estado.edicion === 'cpp14' ? 'suelto' : abiertos.has(argumento) ? 'abierto' : 'entero',
      columna,
      ancho,
      fila,
      filas,
    };
  });
}

/** Un trozo de la línea que pertenece entero a las mismas evaluaciones. */
export interface Segmento {
  readonly texto: string;
  readonly de: readonly string[];
}

export function segmentosDe(expresion: IdExpresion): readonly Segmento[] {
  const { linea, evaluaciones } = EXPRESIONES[expresion];
  const cortes = new Set([0, linea.length]);
  for (const { de, trozo } of evaluaciones) cortes.add(de).add(de + trozo.length);
  const sitios = [...cortes].toSorted((uno, otro) => uno - otro);
  return sitios.slice(0, -1).map((desde, i) => {
    const hasta = sitios[i + 1] ?? linea.length;
    return {
      texto: linea.slice(desde, hasta),
      de: evaluaciones
        .filter(({ de, trozo }) => de <= desde && hasta <= de + trozo.length)
        .map(({ id }) => id),
    };
  });
}
