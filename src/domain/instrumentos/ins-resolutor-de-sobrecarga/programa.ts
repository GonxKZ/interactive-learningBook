/**
 * Lo que ha escrito el lector, ya leído: qué funciones hay, qué se le da a la llamada, qué hay que hacerle a cada argumento
 * para que llegue a cada función y quién gana de cada dos. Las reglas de los tipos son las del laboratorio de C++.
 */
import type { Expresion } from '../../laboratorios/lab05/comun/arbol.ts';
import { comparar } from '../../laboratorios/lab05/comun/conversiones.ts';
import type { Conversion, Rango } from '../../laboratorios/lab05/comun/conversiones.ts';
import { deducir, leerArgumentoDado } from '../../laboratorios/lab05/comun/deduccion.ts';
import type { Argumento, Deduccion, FalloDeDeduccion } from '../../laboratorios/lab05/comun/deduccion.ts';
import { elegirMolde, esLaMisma } from '../../laboratorios/lab05/comun/eleccion.ts';
import { desglosar, escribirValor } from '../../laboratorios/lab05/comun/huecos.ts';
import { moldeDe } from '../../laboratorios/lab05/comun/moldes.ts';
import type { Molde } from '../../laboratorios/lab05/comun/moldes.ts';
import { Taller } from '../../laboratorios/lab05/comun/taller.ts';
import { escribirTipo } from '../../laboratorios/lab05/comun/tipos.ts';

export type { Rango };
export const MAS_FUNCIONES = 6;
export const MAS_ARGUMENTOS = 3;

/** Lo que hay que hacerle a un argumento, y en qué se queda. */
export interface Llegada {
  readonly rango: Rango;
  readonly hacia: string;
}

export interface Funcion {
  /** Como está escrita, sin lo que devuelve: `mostrar(const char*)`. */
  readonly firma: string;
  readonly seLlamaIgual: boolean;
  /** Lo que valen sus huecos, si es una plantilla: «T = int». */
  readonly huecos: string | null;
  /** Una por argumento. Vacía si no se la puede llamar. */
  readonly llegadas: readonly Llegada[];
  /** Por qué no se la puede llamar, en dos palabras y en una frase. */
  readonly fallo: { readonly corto: string; readonly largo: string } | null;
  readonly borrada: boolean;
}

export interface Duelo {
  readonly una: number;
  readonly otra: number;
  /** `null` si ninguna es mejor que la otra. */
  readonly gana: number | null;
  readonly porque: string;
  /** En cada argumento: negativo si lo recibe mejor la primera, positivo si la segunda, 0 si igual. */
  readonly enCada: readonly number[];
}

export interface Programa {
  readonly nombre: string;
  readonly argumentos: readonly { readonly texto: string; readonly tipo: string; readonly lvalue: boolean }[];
  readonly funciones: readonly Funcion[];
  /** Uno por cada dos que se pueden llamar. */
  readonly duelos: readonly Duelo[];
}

/** Algo que aquí no se entiende, contado para quien lo ha escrito. */
class Queja extends Error {}

const CORTO: Readonly<Record<Exclude<FalloDeDeduccion['clase'], 'cuantos'>, string>> = {
  choca: 'no encaja',
  discrepan: 'no encaja',
  'sin-respuesta': 'falta un tipo',
  condicion: 'pide otra cosa',
  sustitucion: 'no puede existir',
  ligadura: 'no llega',
  argumento: 'no compila',
  limite: '',
};

/** El programa del lector, partido en dos: la última línea es la llamada. */
export function partir(texto: string): { readonly funciones: string; readonly llamada: string } {
  const lineas = texto.trimEnd().split('\n');
  return { funciones: lineas.slice(0, -1).join('\n'), llamada: lineas.at(-1) ?? '' };
}

export function leerPrograma(funciones: string, llamada: string): Programa | { readonly error: string } {
  try {
    return leer(funciones.trimEnd(), llamada.trim().replace(/;*$/u, ';'));
  } catch (error) {
    if (error instanceof Queja) return { error: error.message };
    throw error;
  }
}

function leer(cabecera: string, llamada: string): Programa {
  if (cabecera.trim() === '') throw new Queja('Escribe alguna función.');
  const taller = new Taller(`${cabecera}\n${llamada}`);
  const [error] = taller.significado.errores;
  if (error !== undefined) throw new Queja(error.mensaje);
  const { nombre, dados } = laLlamada(taller, cabecera.length);
  if ([...taller.significado.datos.keys()].some((clase) => hereda(clase, taller)))
    throw new Queja('Aquí las clases no heredan unas de otras.');

  const escritas = lasFunciones(taller);
  if (escritas.length > MAS_FUNCIONES) throw new Queja('Aquí caben seis funciones.');
  if (escritas.every((una) => una.molde.nombre !== nombre))
    throw new Queja(`Ninguna de las funciones se llama \`${nombre}\`.`);
  if (dados.length === 0) throw new Queja('Dale algún argumento. Sin ellos no hay nada que comparar.');
  if (dados.length > MAS_ARGUMENTOS) throw new Queja('Aquí caben tres argumentos.');

  const estudiadas = escritas.map(({ firma, molde }) => {
    const seLlamaIgual = molde.nombre === nombre;
    return {
      firma,
      seLlamaIgual,
      molde,
      suya: seLlamaIgual ? deducir(molde, { argumentos: dados, escritos: [] }, taller) : null,
    };
  });
  const valen = estudiadas.flatMap(({ suya }, cual) => (suya?.fallo !== null ? [] : [{ cual, suya }]));
  return {
    nombre,
    argumentos: dados.map(({ texto, operando }) => ({
      texto,
      tipo: operando === null ? '' : escribir(escribirTipo(operando.tipo)),
      lvalue: operando?.categoria === 'lvalue',
    })),
    funciones: estudiadas.map(({ firma, seLlamaIgual, molde, suya }) => ({
      firma,
      seLlamaIgual,
      huecos: suya === null || molde.huecos.length === 0 ? null : losHuecos(suya),
      llegadas: suya?.fallo !== null ? [] : suya.llegadas.map(llegada),
      fallo: suya === null || suya.fallo === null ? null : elFallo(suya.fallo, molde, dados.length),
      borrada: molde.impedimento !== null,
    })),
    duelos: valen.flatMap((una, i) => valen.slice(i + 1).map((otra) => duelo(una, otra, dados, taller))),
  };
}

const hereda = (clase: string, taller: Taller): boolean =>
  (taller.claseDe({ clase: 'nombrado', nombre: clase, clave: 'struct', completo: true, cv: [] })?.bases
    .length ?? 0) > 0;

/** Los tipos salen con un espacio delante de `*` y de `&`. Aquí se escriben pegados, como en los capítulos. */
const escribir = (tipo: string): string => tipo.replaceAll(/ (?=[*&])/gu, '');
/** Lo mismo dentro de una frase, solo en lo que va en código. */
const escribirEnFrase = (frase: string): string => frase.replaceAll(/`[^`]*`/gu, escribir);

function laLlamada(taller: Taller, desde: number): { nombre: string; dados: readonly Argumento[] } {
  const [sentencia, otra] = taller.analisis.sentencias.filter((una) => una.desde > desde);
  if (otra !== undefined) throw new Queja('Escribe una sola llamada.');
  if (sentencia?.clase !== 'expresion' || sentencia.expresion.clase !== 'llamada')
    throw new Queja('La última línea tiene que ser una llamada, como `f(1);`.');
  const { funcion, argumentos } = sentencia.expresion;
  if (funcion.clase !== 'nombre') throw new Queja('La última línea tiene que ser una llamada, como `f(1);`.');
  if (desglosar(funcion.nombre) !== null)
    throw new Queja('Aquí los huecos de una plantilla se deducen. No escribas nada entre `<` y `>`.');
  return { nombre: funcion.nombre, dados: argumentos.map((uno) => dado(uno, taller)) };
}

function dado(expresion: Expresion, taller: Taller): Argumento {
  const leido = leerArgumentoDado(expresion, taller);
  if (!leido.ok) throw new Queja(leido.fallo.mensaje);
  if (leido.argumento.operando === null) throw new Queja('Aquí no se le puede dar una lista entre llaves.');
  return leido.argumento;
}

function lasFunciones(taller: Taller): readonly { readonly firma: string; readonly molde: Molde }[] {
  const escritas: { firma: string; molde: Molde }[] = [];
  for (const declarado of taller.significado.declarados) {
    if (declarado.que !== 'funcion' || declarado.ruta !== '') continue;
    const molde = moldeDe(declarado, taller);
    if (molde === null) throw new Queja(`Aquí no se sabe leer \`${declarado.nombre}\`.`);
    const firma = laFirma(declarado.sentencia, molde.nombre, taller);
    const repetida = escritas.find((otra) =>
      esLaMisma(sinLoQueDevuelve(otra.molde), sinLoQueDevuelve(molde), taller),
    );
    if (repetida !== undefined) throw new Queja(laMismaDosVeces(repetida.firma, firma));
    escritas.push({ firma, molde });
  }
  return escritas;
}

const sinConst = (firma: string): string => firma.replaceAll(/\bconst\b|\s/gu, '');

/** Dos funciones que son la misma pueden estar escritas distintas, y entonces hay que decir por qué lo son. */
function laMismaDosVeces(una: string, otra: string): string {
  if (una === otra)
    return `Hay dos \`${una}\`. Con los mismos parámetros es la misma función escrita dos veces.`;
  const son = `\`${una}\` y \`${otra}\` son la misma función, escrita dos veces`;
  return sinConst(una) === sinConst(otra)
    ? `${son}. El \`const\` de un parámetro que se copia no cuenta.`
    : `${son}, porque reciben lo mismo.`;
}

/** Dos funciones corrientes no se pueden distinguir solo en lo que devuelven. Dos plantillas, sí. */
const sinLoQueDevuelve = (molde: Molde): Molde =>
  molde.huecos.length === 0 ? { ...molde, devuelve: null } : molde;

/** El nombre y lo que hay entre sus paréntesis, tal como está escrito. */
function laFirma(nodo: string, nombre: string, { analisis }: Taller): string {
  const suya = analisis.sentencias.find(
    (una) => una.id === nodo || (una.clase === 'plantilla' && una.declaracion.id === nodo),
  );
  const texto =
    suya === undefined ? '' : analisis.texto.slice(suya.desde, suya.hasta).replaceAll(/\s+/gu, ' ');
  const empieza = new RegExp(`(?<![\\p{L}\\p{N}_])${nombre} ?\\(`, 'u').exec(texto);
  if (empieza === null) return nombre;
  const abre = empieza.index + empieza[0].length;
  let dentro = 1;
  let acaba = abre;
  while (acaba < texto.length && dentro > 0) {
    if (texto[acaba] === '(') dentro += 1;
    if (texto[acaba] === ')') dentro -= 1;
    acaba += 1;
  }
  return `${nombre}(${texto.slice(abre, acaba)}`;
}

const losHuecos = ({ rellenos }: Deduccion): string =>
  rellenos.map(({ hueco, valor }) => `${hueco.nombre} = ${escribir(escribirValor(valor))}`).join(', ');

function llegada(conversion: Conversion | null): Llegada {
  if (conversion === null) throw new Queja('Aquí no se le puede dar una lista entre llaves.');
  return { rango: conversion.rango, hacia: escribir(escribirTipo(conversion.hacia)) };
}

/** «falta uno», «sobran dos». */
function cuantosVan({ parametros }: Molde, dados: number): string {
  const obligados = parametros.filter(({ conOmision, paquete }) => !conOmision && !paquete).length;
  const [verbo, cuantos] =
    dados < obligados ? ['falta', obligados - dados] : ['sobra', dados - parametros.length];
  return `${verbo}${cuantos === 1 ? ' uno' : `n ${['dos', 'tres'][cuantos - 2] ?? cuantos}`}`;
}

function elFallo({ clase, mensaje }: FalloDeDeduccion, molde: Molde, dados: number): Funcion['fallo'] {
  if (clase === 'limite') throw new Queja(mensaje);
  return {
    corto: clase === 'cuantos' ? cuantosVan(molde, dados) : CORTO[clase],
    largo: escribirEnFrase(mensaje),
  };
}

interface Vale {
  readonly cual: number;
  readonly suya: Deduccion;
}

function duelo(una: Vale, otra: Vale, dados: readonly Argumento[], taller: Taller): Duelo {
  const eleccion = elegirMolde([una.suya, otra.suya], dados, taller);
  if (eleccion.clase === 'limite') throw new Queja(eleccion.mensaje);
  return {
    una: una.cual,
    otra: otra.cual,
    gana: eleccion.clase === 'una' ? (eleccion.cual === 0 ? una.cual : otra.cual) : null,
    porque: eleccion.clase === 'ninguna' ? '' : escribirEnFrase(eleccion.porque),
    enCada: una.suya.llegadas.map((suya, i) => {
      const rival = otra.suya.llegadas[i] ?? null;
      return suya === null || rival === null ? 0 : Math.sign(comparar(suya, rival));
    }),
  };
}
