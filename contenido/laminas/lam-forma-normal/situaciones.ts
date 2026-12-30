/**
 * Dos funciones que se llaman igual, lo que pide cada una y el valor con el que se las llama. Una condición se desmonta en
 * preguntas sueltas. De ahí salen las maneras de cumplirla y lo que exige, y con eso se averigua quién gana, así que no hay
 * ninguna respuesta apuntada a mano. El programa está en `ejemplos/subsuncion-de-restricciones/desmontar`, y lo que da con
 * GCC y con Clang se compara con lo que sale de aquí en `pruebas/laminas/lam-forma-normal.prueba.ts`.
 */

/** Lo que hay que saber de un valor para contestar por su tipo. */
export interface Valor {
  readonly dice: string;
  readonly es: 'entero' | 'con coma' | 'texto';
  readonly bytes: number;
}
const SIETE: Valor = { dice: '7', es: 'entero', bytes: 4 };
const UNO_Y_MEDIO: Valor = { dice: '1.5', es: 'con coma', bytes: 8 };
const HOLA: Valor = { dice: '"hola"', es: 'texto', bytes: 8 };

type Pregunta = 'entero' | 'con coma' | 'sin coma' | '≤ 4 bytes' | '≤ 8 bytes';
const CONTESTA: Readonly<Record<Pregunta, (valor: Valor) => boolean>> = {
  entero: ({ es }) => es === 'entero',
  'con coma': ({ es }) => es === 'con coma',
  'sin coma': ({ es }) => es !== 'con coma',
  '≤ 4 bytes': ({ bytes }) => bytes <= 4,
  '≤ 8 bytes': ({ bytes }) => bytes <= 8,
};

/** Una pregunta que ya no se parte, con la línea del programa en la que está escrita. */
interface Suelta {
  readonly clase: 'suelta';
  readonly pregunta: Pregunta;
  readonly linea: number;
}
/** Una condición entera metida en un `bool(…)`. Lleva cosas dentro, y el compilador no la abre. */
interface Encerrada {
  readonly clase: 'encerrada';
  readonly dentro: Condicion;
  readonly linea: number;
}
/** Lo que queda al desmontar. La norma lo llama restricción atómica. */
export type Ficha = Suelta | Encerrada;
export interface Nombre {
  readonly clase: 'nombre';
  readonly nombre: string;
  readonly es: Condicion;
}
interface Union {
  readonly clase: '&&' | '||';
  readonly partes: readonly [Condicion, Condicion];
}
export type Condicion = Ficha | Nombre | Union;

const suelta = (pregunta: Pregunta, linea: number): Suelta => ({ clase: 'suelta', pregunta, linea });
const nombre = (cual: string, es: Condicion): Nombre => ({ clase: 'nombre', nombre: cual, es });
const y = (una: Condicion, otra: Condicion): Union => ({ clase: '&&', partes: [una, otra] });
const o = (una: Condicion, otra: Condicion): Union => ({ clase: '||', partes: [una, otra] });

const ENTERO = nombre('Entero', suelta('entero', 5));
const CON_COMA = nombre('ConComa', suelta('con coma', 7));
const NUMERO = nombre('Numero', o(ENTERO, CON_COMA));
const HASTA_CUATRO = suelta('≤ 4 bytes', 11);
const CORTO = y(NUMERO, HASTA_CUATRO);
const SOLO_ENTEROS = y(ENTERO, HASTA_CUATRO);
const MEDIANO = nombre('Mediano', suelta('≤ 8 bytes', 3));
/** Lo mismo que pregunta `Entero`, escrito otra vez en la línea de la función. */
const A_MANO = suelta('entero', 16);

/** Lo que se lee en una ficha. */
export const loQuePone = (ficha: Ficha): string => (ficha.clase === 'suelta' ? ficha.pregunta : 'bool(…)');
/** Dos fichas son la misma si han salido del mismo sitio. Que pongan lo mismo no basta. */
export const sonLaMisma = (una: Ficha, otra: Ficha): boolean =>
  una.linea === otra.linea && loQuePone(una) === loQuePone(otra);

type Fichas = readonly Ficha[];
/** Desmonta una condición en listas de fichas. Una de las dos uniones separa listas, y la otra las junta. */
function listas(condicion: Condicion, separa: Union['clase']): readonly Fichas[] {
  switch (condicion.clase) {
    case 'suelta':
    case 'encerrada':
      return [[condicion]];
    case 'nombre':
      return listas(condicion.es, separa);
    case '&&':
    case '||': {
      const [unas, otras] = [listas(condicion.partes[0], separa), listas(condicion.partes[1], separa)];
      if (condicion.clase === separa) return [...unas, ...otras];
      return unas.flatMap((una) => otras.map((otra) => [...una, ...otra]));
    }
  }
}
/** Las maneras de cumplirla. Cada una dice qué fichas tienen que cumplirse a la vez. */
export const manerasDe = (condicion: Condicion): readonly Fichas[] => listas(condicion, '||');
/** Lo que exige. Cada exigencia se conforma con cualquiera de sus fichas. */
export const exigenciasDe = (condicion: Condicion | null): readonly Fichas[] =>
  condicion === null ? [] : listas(condicion, '&&');

/** La ficha de una manera con la que se cumple una exigencia, si lleva alguna. */
export const laQueVale = (manera: Fichas, exigencia: Fichas): Ficha | undefined =>
  manera.find((una) => exigencia.some((otra) => sonLaMisma(una, otra)));

/** Si una condición pide todo lo que pide la otra. Tiene que pedirlo en todas sus maneras de cumplirse. */
export const pideTodoLoDe = (una: Condicion | null, otra: Condicion | null): boolean =>
  (una === null ? [[]] : manerasDe(una)).every((manera) =>
    exigenciasDe(otra).every((exigencia) => laQueVale(manera, exigencia) !== undefined),
  );

/** Si el tipo del valor cumple una condición. */
export function loCumple(valor: Valor, condicion: Condicion | null): boolean {
  if (condicion === null) return true;
  switch (condicion.clase) {
    case 'suelta':
      return CONTESTA[condicion.pregunta](valor);
    case 'encerrada':
      return loCumple(valor, condicion.dentro);
    case 'nombre':
      return loCumple(valor, condicion.es);
    case '&&':
      return condicion.partes.every((parte) => loCumple(valor, parte));
    case '||':
      return condicion.partes.some((parte) => loCumple(valor, parte));
  }
}

export interface Situacion {
  /** Lo que pone en la definición de `Corto`. */
  readonly corto: Condicion;
  /** Lo que pide la otra función, o nada. */
  readonly otra: Condicion | null;
  readonly valor: Valor;
}

/** A qué función va la llamada. Solo se comparan las condiciones si sirven las dos. */
export function quienGana({ corto, otra, valor }: Situacion): 'corto' | 'otra' | 'ambigua' | 'ninguna' {
  const [sirveCorto, sirveOtra] = [loCumple(valor, corto), loCumple(valor, otra)];
  if (!sirveCorto || !sirveOtra) return sirveCorto ? 'corto' : sirveOtra ? 'otra' : 'ninguna';
  const [pideMas, pideMenos] = [pideTodoLoDe(corto, otra), pideTodoLoDe(otra, corto)];
  if (pideMas === pideMenos) return 'ambigua';
  return pideMas ? 'corto' : 'otra';
}

export const SITUACIONES = {
  'desmontar-corto': { corto: CORTO, otra: ENTERO, valor: SIETE },
  'contra-entero': { corto: CORTO, otra: ENTERO, valor: SIETE },
  'contra-numero': { corto: CORTO, otra: NUMERO, valor: SIETE },
  'solo-enteros': { corto: SOLO_ENTEROS, otra: ENTERO, valor: SIETE },
  'con-un-double': { corto: CORTO, otra: NUMERO, valor: UNO_Y_MEDIO },
  'con-un-texto': { corto: CORTO, otra: NUMERO, valor: HOLA },
  'sin-condicion': { corto: CORTO, otra: null, valor: SIETE },
  'piden-lo-mismo': { corto: NUMERO, otra: NUMERO, valor: SIETE },
  'escrito-a-mano': { corto: SOLO_ENTEROS, otra: A_MANO, valor: SIETE },
  encerrado: { corto: { clase: 'encerrada', dentro: CORTO, linea: 11 }, otra: NUMERO, valor: SIETE },
  'ocho-bytes': { corto: CORTO, otra: MEDIANO, valor: SIETE },
  'mediano-dentro': { corto: y(MEDIANO, HASTA_CUATRO), otra: MEDIANO, valor: SIETE },
  'sin-coma': { corto: y(NUMERO, suelta('sin coma', 11)), otra: ENTERO, valor: SIETE },
  'al-reves': { corto: y(HASTA_CUATRO, NUMERO), otra: NUMERO, valor: SIETE },
} as const satisfies Readonly<Record<string, Situacion>>;
export type Cual = keyof typeof SITUACIONES;
