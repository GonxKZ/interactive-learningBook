/** Lo que se sabe del programa sin ejecutarlo: qué variables hay en cada punto y qué se puede escribir. */
import type { CampoDeClase, Instruccion, Lugar, Motivo, Paso, Vinculo } from './tipos.ts';

export interface Declarada {
  readonly nombre: string;
  readonly vinculo: Vinculo;
}

/** Los bloques abiertos, de fuera adentro, con sus variables en el orden en que se declaran. */
export type Ambito = readonly (readonly Declarada[])[];

export const AMBITO_VACIO: Ambito = [[]];

export const declarada = (ambito: Ambito, nombre: string): Declarada | undefined =>
  ambito.flat().find((una) => una.nombre === nombre);

/** El puntero que queda al dar un paso desde otro, o `null` si desde ese no se puede. */
export function llega(paso: Paso, desde: Vinculo): Vinculo | null {
  switch (paso) {
    case 'mover':
      return desde === 'unico' || desde === 'compartido' ? desde : null;
    case 'compartir':
      return desde === 'compartido' ? desde : null;
    case 'observar':
      return desde === 'compartido' || desde === 'debil' ? 'debil' : null;
    case 'prestar':
      return desde === 'debil' ? null : 'prestado';
  }
}

/** La variable que declara una instrucción, si no existía ya. */
export function declaraEn(ambito: Ambito, instruccion: Instruccion): Declarada | null {
  if (instruccion.tipo === 'crear') {
    const { variable: nombre, vinculo } = instruccion;
    return declarada(ambito, nombre) === undefined ? { nombre, vinculo } : null;
  }
  if (instruccion.tipo !== 'asignar' || instruccion.hacia.campo !== undefined) return null;
  const nombre = instruccion.hacia.variable;
  const origen = declarada(ambito, instruccion.de);
  const vinculo = origen === undefined ? null : llega(instruccion.paso, origen.vinculo);
  return vinculo === null || declarada(ambito, nombre) !== undefined ? null : { nombre, vinculo };
}

export function ambitoTras(ambito: Ambito, instruccion: Instruccion): Ambito {
  if (instruccion.tipo === 'abrir') return [...ambito, []];
  if (instruccion.tipo === 'cerrar') return ambito.slice(0, -1);
  const nueva = declaraEn(ambito, instruccion);
  return nueva === null ? ambito : [...ambito.slice(0, -1), [...(ambito.at(-1) ?? []), nueva]];
}

export const ambitoDe = (programa: readonly Instruccion[]): Ambito =>
  programa.reduce(ambitoTras, AMBITO_VACIO);

const NOMBRE = /^[a-z][a-z0-9]{0,7}$/u;
/** Palabras que alguno de los cinco lenguajes se guarda, o que usa el propio programa. */
const RESERVADAS: ReadonlySet<string> = new Set(
  (
    'as asm async auto await bool box break byte case catch char class const crate del delete do double drop dyn ' +
    'elif else enum except extern final finally float fn for free from gc goto if impl import in int is lambda let ' +
    'long loop main match mod move mut new not null nuevo or pass priv pub raise ref return self short signed ' +
    'static std struct super switch this throw trait try type union unsafe unsigned use usar using var virtual ' +
    'void volatile weakref where while with xor and yield abrir assert default'
  ).split(' '),
);
const MAYOR_TAMANO = 64;

const nombreValido = (nombre: string): boolean => NOMBRE.test(nombre) && !RESERVADAS.has(nombre);

function impedimentoDeLugar(
  clase: readonly CampoDeClase[],
  ambito: Ambito,
  { variable, campo }: Lugar,
): Motivo | null {
  const suya = declarada(ambito, variable);
  if (suya === undefined) return { tipo: 'variable-desconocida', variable };
  if (campo === undefined) return null;
  if (suya.vinculo === 'debil') return { tipo: 'hay-que-comprobar', variable };
  return clase.some(({ nombre }) => nombre === campo) ? null : { tipo: 'campo-desconocido', campo };
}

const vinculoDe = (
  clase: readonly CampoDeClase[],
  ambito: Ambito,
  { variable, campo }: Lugar,
): Vinculo | undefined =>
  campo === undefined
    ? declarada(ambito, variable)?.vinculo
    : clase.find(({ nombre }) => nombre === campo)?.vinculo;

/** Lo que impide escribir una instrucción detrás de un programa, o `null` si se puede. */
export function impedimento(
  clase: readonly CampoDeClase[],
  anteriores: readonly Instruccion[],
  instruccion: Instruccion,
): Motivo | null {
  const ambito = ambitoDe(anteriores);
  switch (instruccion.tipo) {
    case 'abrir':
    case 'recolectar':
      return null;
    case 'cerrar':
      return ambito.length > 1 ? null : { tipo: 'nada-que-cerrar' };
    case 'usar':
    case 'liberar':
      return impedimentoDeLugar(clase, ambito, instruccion.lugar);
    case 'soltar': {
      const { lugar } = instruccion;
      return (
        impedimentoDeLugar(clase, ambito, lugar) ??
        (vinculoDe(clase, ambito, lugar) === 'prestado'
          ? { tipo: 'nada-que-soltar', variable: lugar.variable }
          : null)
      );
    }
    case 'crear': {
      const { variable, objeto, vinculo, tamano = 1 } = instruccion;
      if (!nombreValido(variable)) return { tipo: 'nombre-raro', nombre: variable };
      if (!nombreValido(objeto)) return { tipo: 'nombre-raro', nombre: objeto };
      if (!Number.isInteger(tamano) || tamano < 1 || tamano > MAYOR_TAMANO) {
        return { tipo: 'tamano-imposible', tamano };
      }
      if (anteriores.some((otra) => otra.tipo === 'crear' && otra.objeto === objeto)) {
        return { tipo: 'nombre-ocupado', nombre: objeto };
      }
      const tiene = declarada(ambito, variable)?.vinculo ?? vinculo;
      return tiene === vinculo ? null : { tipo: 'otro-vinculo', hacia: { variable }, tiene, llega: vinculo };
    }
    case 'asignar': {
      const { hacia, de, paso } = instruccion;
      const origen = declarada(ambito, de);
      if (origen === undefined) return { tipo: 'variable-desconocida', variable: de };
      const nuevo = llega(paso, origen.vinculo);
      if (nuevo === null) return { tipo: 'no-se-puede', paso, variable: de, vinculo: origen.vinculo };
      if (hacia.campo === undefined) {
        if (hacia.variable === de) return { tipo: 'a-si-mismo', variable: de };
        if (!nombreValido(hacia.variable)) return { tipo: 'nombre-raro', nombre: hacia.variable };
      } else {
        const imposible = impedimentoDeLugar(clase, ambito, hacia);
        if (imposible !== null) return imposible;
        if (nuevo === 'prestado') return { tipo: 'no-se-guarda-prestado' };
      }
      const tiene = vinculoDe(clase, ambito, hacia) ?? nuevo;
      return tiene === nuevo ? null : { tipo: 'otro-vinculo', hacia, tiene, llega: nuevo };
    }
  }
}

/** La primera instrucción que no se puede escribir detrás de las anteriores. */
export function primerImpedimento(
  clase: readonly CampoDeClase[],
  programa: readonly Instruccion[],
): { readonly numero: number; readonly motivo: Motivo } | null {
  for (const [numero, instruccion] of programa.entries()) {
    const motivo = impedimento(clase, programa.slice(0, numero), instruccion);
    if (motivo !== null) return { numero, motivo };
  }
  return null;
}
