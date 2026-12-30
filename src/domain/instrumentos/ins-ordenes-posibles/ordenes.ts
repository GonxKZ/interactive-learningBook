/** Qué se puede evaluar ahora, qué queda después y todo lo que puede llegar a salir. */
import { esperaA } from './evaluacion.ts';
import type { Evaluacion, Variable } from './evaluacion.ts';
import { EXPRESIONES } from './expresiones.ts';
import type { Cambio, Configuracion, Estado } from './estado.ts';

export const evaluacionesDe = ({ expresion }: Pick<Configuracion, 'expresion'>): readonly Evaluacion[] =>
  EXPRESIONES[expresion].evaluaciones;

export const variablesDe = ({
  expresion,
}: Pick<Configuracion, 'expresion'>): Readonly<Record<string, Variable>> => EXPRESIONES[expresion].variables;

export const buscar = (donde: Pick<Configuracion, 'expresion'>, id: string): Evaluacion | undefined =>
  evaluacionesDe(donde).find((una) => una.id === id);

export function empezar({ expresion, edicion }: Configuracion): Estado {
  const variables = Object.fromEntries(
    Object.entries(EXPRESIONES[expresion].variables).map(([nombre, { valor }]) => [nombre, valor]),
  );
  return { expresion, edicion, hechas: [], variables, valores: {}, escrito: '', lanzada: null };
}

/** El argumento que se ha empezado y no se ha acabado. Desde C++17, hasta que acabe no se toca otra cosa. */
export function aMedias(estado: Estado): readonly Evaluacion[] {
  if (estado.edicion !== 'cpp17') return [];
  const todas = evaluacionesDe(estado);
  const hecha = ({ id }: Evaluacion): boolean => estado.hechas.includes(id);
  const abiertos = new Set(
    todas.flatMap((una) => (una.argumento !== undefined && hecha(una) ? [una.argumento] : [])),
  );
  return todas.filter((una) => una.argumento !== undefined && abiertos.has(una.argumento) && !hecha(una));
}

/** Lo que le falta a una evaluación para poder hacerse: lo que espera, o el argumento que otra tiene a medias. */
export function leFalta(estado: Estado, una: Evaluacion): readonly string[] {
  const espera = esperaA(una, estado.edicion).filter((id) => !estado.hechas.includes(id));
  if (espera.length > 0) return espera;
  const empezado = aMedias(estado);
  return empezado.length === 0 || empezado.some(({ id }) => id === una.id)
    ? []
    : empezado.map(({ id }) => id);
}

export const acabada = (estado: Estado): boolean =>
  estado.lanzada !== null || estado.hechas.length === evaluacionesDe(estado).length;

/** Las que podrían ser la siguiente. La primera es la que toca si nadie elige. */
export const disponibles = (estado: Estado): readonly Evaluacion[] =>
  acabada(estado)
    ? []
    : evaluacionesDe(estado)
        .filter((una) => !estado.hechas.includes(una.id) && leFalta(estado, una).length === 0)
        .toSorted((una, otra) => una.turno - otra.turno);

export interface Hecho {
  readonly estado: Estado;
  readonly valor: number | null;
  readonly cambios: readonly Cambio[];
}

export function evaluar(estado: Estado, una: Evaluacion): Hecho {
  const { variables, valores, escrito } = estado;
  const { memoria, valor } = una.hacer({ variables, valores, escrito });
  const cambios = Object.entries(memoria.variables).flatMap(([nombre, despues]): readonly Cambio[] => {
    const antes = variables[nombre] ?? 0;
    return antes === despues ? [] : [{ variable: nombre, antes, despues }];
  });
  return {
    estado: {
      ...estado,
      ...memoria,
      valores: valor === null ? memoria.valores : { ...memoria.valores, [una.id]: valor },
      hechas: [...estado.hechas, una.id],
      lanzada: una.lanza === true ? una.id : estado.lanzada,
    },
    valor,
    cambios,
  };
}

/** Lo que sale al acabar, o `null` si todavía queda algo por evaluar. */
export const salidaDe = (estado: Estado): string | null =>
  acabada(estado) ? EXPRESIONES[estado.expresion].salida(estado) : null;

export interface Resultado {
  readonly salida: string;
  /** De cuántas maneras se llega a él. */
  readonly ordenes: number;
}

/** Todo lo que puede salir desde un estado, probando cada orden que se permite. */
export function resultadosDesde(estado: Estado): readonly Resultado[] {
  const cuenta = new Map<string, number>();
  const seguir = (actual: Estado): void => {
    const salida = salidaDe(actual);
    if (salida !== null) cuenta.set(salida, (cuenta.get(salida) ?? 0) + 1);
    for (const una of disponibles(actual)) seguir(evaluar(actual, una).estado);
  };
  seguir(estado);
  return [...cuenta]
    .map(([salida, ordenes]) => ({ salida, ordenes }))
    .toSorted((uno, otro) => uno.salida.localeCompare(otro.salida, 'es'));
}

export const resultadosDe = (configuracion: Configuracion): readonly Resultado[] =>
  resultadosDesde(empezar(configuracion));

export interface Choque {
  readonly una: string;
  readonly otra: string;
  readonly variable: string;
}

/**
 * Las parejas que tocan la misma variable, al menos una para cambiarla, sin que nada diga cuál acaba antes. Con una sola,
 * el comportamiento es indefinido. Las llamadas se libran, y desde C++17 también dos argumentos distintos.
 */
export function choques(configuracion: Configuracion): readonly Choque[] {
  const { edicion } = configuracion;
  const todas = evaluacionesDe(configuracion);
  const vaAntes = (una: Evaluacion, otra: Evaluacion): boolean =>
    esperaA(otra, edicion).some((id) => {
      if (id === una.id) return true;
      const medio = todas.find((candidata) => candidata.id === id);
      return medio !== undefined && vaAntes(una, medio);
    });
  const enteras = (una: Evaluacion, otra: Evaluacion): boolean =>
    edicion === 'cpp17' && una.argumento !== undefined && otra.argumento !== una.argumento;
  return todas.flatMap((una, i) =>
    todas.slice(i + 1).flatMap((otra): readonly Choque[] => {
      if (una.esLlamada || otra.esLlamada || vaAntes(una, otra) || vaAntes(otra, una) || enteras(una, otra)) {
        return [];
      }
      const pisadas = [...una.cambia, ...otra.cambia].filter((variable) =>
        [una, otra].every(({ lee, cambia }) => lee.includes(variable) || cambia.includes(variable)),
      );
      const [variable] = pisadas;
      return variable === undefined ? [] : [{ una: una.id, otra: otra.id, variable }];
    }),
  );
}
