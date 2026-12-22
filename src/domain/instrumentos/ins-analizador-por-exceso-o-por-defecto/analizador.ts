/**
 * Maneras de contestar «¿se usa la variable sin valor?» que siempre acaban. Las que cuentan caminos los
 * recorren de verdad sobre el dibujo de la función, y lo que las distingue es qué hacen cuando dudan.
 */
import type { Condicion, Entrada, Final, Funcion, Sentencia } from './funcion.ts';
import { ejecutarFuncion, entradaQueFalla, escribirCondicion, seCumple } from './funcion.ts';

export const IDS_DE_POLITICA = [
  'avisa-siempre',
  'todos-los-caminos',
  'compara-condiciones',
  'se-fia-de-las-llamadas',
  'solo-seguro',
  'una-ejecucion',
  'calla-siempre',
  'respuestas-apuntadas',
] as const;
export type IdPolitica = (typeof IDS_DE_POLITICA)[number];

/** Los valores que le quedan a cada entrada en un camino, sabiendo por qué ramas ha pasado. */
type Posibles = ReadonlyMap<string, readonly number[]>;

/** Lo que se da por hecho en un punto del camino. */
export type Decision =
  | { readonly tipo: 'si'; readonly pregunta: string; readonly cumple: boolean }
  /** La función que recibe la dirección no escribe nada. */
  | { readonly tipo: 'presta'; readonly a: string };

interface Camino {
  readonly conValor: boolean;
  readonly posibles: Posibles;
  readonly decisiones: readonly Decision[];
}

interface Costumbres {
  /** Descarta los caminos que piden dos cosas contrarias. Lo que está detrás de otra función no lo ve. */
  readonly comparaCondiciones: boolean;
  /** Qué supone que hace la función que recibe la dirección. */
  readonly alPrestar: 'escribe' | 'puede-que-no';
}

const valoresDe = ({ desde, hasta }: Entrada): readonly number[] =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

const decidir = (camino: Camino, decision: Decision): Camino => ({
  ...camino,
  decisiones: [...camino.decisiones, decision],
});

function filtrar(camino: Camino, condicion: Condicion, cumple: boolean): Camino | null {
  const { variable } = condicion;
  const quedan = (camino.posibles.get(variable) ?? []).filter((n) => seCumple(condicion, n) === cumple);
  return quedan.length === 0 ? null : { ...camino, posibles: new Map(camino.posibles).set(variable, quedan) };
}

/** Todas las maneras de acabar que se ven en el dibujo, cada una con el primer camino que lleva a ella. */
function finales(
  { entradas, cuerpo }: Funcion,
  costumbres: Costumbres,
): ReadonlyMap<Final, readonly Decision[]> {
  const vistos = new Map<Final, readonly Decision[]>();
  const ver = (final: Final, { decisiones }: Camino): void => {
    if (!vistos.has(final)) vistos.set(final, decisiones);
  };
  const seguir = (sentencias: readonly Sentencia[], caminos: readonly Camino[]): readonly Camino[] =>
    sentencias.reduce<readonly Camino[]>((abiertos, sentencia) => {
      switch (sentencia.tipo) {
        case 'asigna':
          return abiertos.map((camino) => ({ ...camino, conValor: true }));
        case 'presta':
          return costumbres.alPrestar === 'escribe'
            ? abiertos.map((camino) => ({ ...camino, conValor: true }))
            : abiertos.flatMap((camino) => [
                { ...camino, conValor: true },
                camino.conValor ? camino : decidir(camino, { tipo: 'presta', a: sentencia.a }),
              ]);
        case 'usa':
          for (const camino of abiertos) ver(camino.conValor ? 'bien' : 'usa-sin-valor', camino);
          return [];
        case 'devuelve':
          for (const camino of abiertos) ver('bien', camino);
          return [];
        case 'si': {
          const { condicion, entonces, sino } = sentencia;
          const seVe = costumbres.comparaCondiciones && condicion.detras === undefined;
          const pregunta = escribirCondicion(condicion);
          const rama = (cumple: boolean): readonly Camino[] =>
            (seVe ? abiertos.flatMap((camino) => filtrar(camino, condicion, cumple) ?? []) : abiertos).map(
              (camino) => decidir(camino, { tipo: 'si', pregunta, cumple }),
            );
          return [...seguir(entonces, rama(true)), ...seguir(sino, rama(false))];
        }
      }
    }, caminos);
  const posibles: Posibles = new Map(entradas.map((entrada) => [entrada.nombre, valoresDe(entrada)]));
  for (const camino of seguir(cuerpo, [{ conValor: false, posibles, decisiones: [] }])) ver('bien', camino);
  return vistos;
}

export interface Politica {
  readonly nombre: string;
  readonly explicacion: string;
  /** Qué error no puede cometer nunca, sea cual sea la función. */
  readonly garantiza: 'ningun-falso-negativo' | 'ningun-falso-positivo' | 'nada';
  readonly avisa: (funcion: Funcion) => boolean;
}

/** Las seis que fallan, escritas a mano. */
const APUNTADAS = new Set([
  'abrigo-hasta-veinte',
  'descuento',
  'turno-con-hueco',
  'termometro-roto',
  'propina',
  'tarifa',
]);

const COSTUMBRES = {
  'todos-los-caminos': { comparaCondiciones: false, alPrestar: 'puede-que-no' },
  'compara-condiciones': { comparaCondiciones: true, alPrestar: 'puede-que-no' },
  'se-fia-de-las-llamadas': { comparaCondiciones: false, alPrestar: 'escribe' },
} as const satisfies Partial<Record<IdPolitica, Costumbres>>;

/** El camino sin valor que ha encontrado, si es de los que avisan en cuanto encuentran uno. */
export function caminoQueLeHaceAvisar(politica: IdPolitica, funcion: Funcion): readonly Decision[] | null {
  switch (politica) {
    case 'todos-los-caminos':
    case 'compara-condiciones':
    case 'se-fia-de-las-llamadas':
      return finales(funcion, COSTUMBRES[politica]).get('usa-sin-valor') ?? null;
    case 'avisa-siempre':
    case 'solo-seguro':
    case 'una-ejecucion':
    case 'calla-siempre':
    case 'respuestas-apuntadas':
      return null;
  }
}

const avisaSiPuede =
  (politica: keyof typeof COSTUMBRES) =>
  (funcion: Funcion): boolean =>
    caminoQueLeHaceAvisar(politica, funcion) !== null;

export const POLITICAS: Readonly<Record<IdPolitica, Politica>> = {
  'avisa-siempre': {
    nombre: 'Avisar siempre',
    explicacion: 'Se queja de todas las funciones sin mirarlas.',
    garantiza: 'ningun-falso-negativo',
    avisa: () => true,
  },
  'todos-los-caminos': {
    nombre: 'Contar todos los caminos',
    explicacion:
      'Avisa si en el dibujo hay algún camino que llega a usar la variable sin valor, aunque no lo recorra nadie.',
    garantiza: 'ningun-falso-negativo',
    avisa: avisaSiPuede('todos-los-caminos'),
  },
  'compara-condiciones': {
    nombre: 'Contar caminos y comparar condiciones',
    explicacion:
      'Quita los caminos que piden dos cosas contrarias. Si la condición está dentro de otra función, no sabe qué pregunta.',
    garantiza: 'ningun-falso-negativo',
    avisa: avisaSiPuede('compara-condiciones'),
  },
  'se-fia-de-las-llamadas': {
    nombre: 'Contar caminos y fiarse de las llamadas',
    explicacion:
      'Cuenta todos los caminos y da por hecho que la función que recibe la dirección escribe un valor.',
    garantiza: 'nada',
    avisa: avisaSiPuede('se-fia-de-las-llamadas'),
  },
  'solo-seguro': {
    nombre: 'Avisar solo con seguridad',
    explicacion: 'Avisa si todos los caminos del dibujo, sin faltar uno, usan la variable sin valor.',
    garantiza: 'ningun-falso-positivo',
    avisa: (funcion) => {
      const vistos = finales(funcion, COSTUMBRES['todos-los-caminos']);
      return vistos.has('usa-sin-valor') && !vistos.has('bien');
    },
  },
  'una-ejecucion': {
    nombre: 'Ejecutarla una vez',
    explicacion:
      'Prueba la función con una entrada y avisa si en esa ejecución se usa la variable sin valor.',
    garantiza: 'ningun-falso-positivo',
    avisa: (funcion) =>
      ejecutarFuncion(
        funcion,
        Object.fromEntries(funcion.entradas.map(({ nombre, prueba }) => [nombre, prueba])),
      ) === 'usa-sin-valor',
  },
  'calla-siempre': {
    nombre: 'Callar siempre',
    explicacion: 'No se queja de nada.',
    garantiza: 'ningun-falso-positivo',
    avisa: () => false,
  },
  'respuestas-apuntadas': {
    nombre: 'Llevar las respuestas apuntadas',
    explicacion:
      'Mira en una lista si la función es una de las seis que fallan. De las que no conoce, calla.',
    garantiza: 'nada',
    avisa: ({ id }) => APUNTADAS.has(id),
  },
};

export const avisa = (politica: IdPolitica, funcion: Funcion): boolean => POLITICAS[politica].avisa(funcion);

export interface Evaluacion {
  readonly aciertos: number;
  readonly falsosPositivos: readonly string[];
  readonly falsosNegativos: readonly string[];
}

/** Compara lo que dice el analizador con lo que pasa al ejecutar cada función con todas sus entradas. */
export function evaluar(politica: IdPolitica, funciones: readonly Funcion[]): Evaluacion {
  const juicios = funciones.map((funcion) => ({
    id: funcion.id,
    avisa: avisa(politica, funcion),
    falla: entradaQueFalla(funcion) !== null,
  }));
  return {
    aciertos: juicios.filter((juicio) => juicio.avisa === juicio.falla).length,
    falsosPositivos: juicios.filter((juicio) => juicio.avisa && !juicio.falla).map(({ id }) => id),
    falsosNegativos: juicios.filter((juicio) => !juicio.avisa && juicio.falla).map(({ id }) => id),
  };
}
