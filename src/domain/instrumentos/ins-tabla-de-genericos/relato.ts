/** Lo que se cuenta en cada paso, de los siete lenguajes a la vez. */
import { DE, LENGUAJES, cuales, esNumero, funcionesPara, laDeClase, nombrar } from './lenguajes.ts';
import type { Lenguaje, Pareja } from './lenguajes.ts';

export function contarLaMirada(): string {
  const con = (cual: string) => nombrar(cuales(({ mirada }) => mirada === cual));
  return `Antes de usar la pila, ${con('todo')} comprueban todo lo que hay dentro. ${con('a-medias')} deja para luego lo que depende del tipo, y ${con('nada')} no miran los tipos.`;
}

export function contarElCodigo(pareja: Pareja): string {
  const una = LENGUAJES.filter((lenguaje) => funcionesPara(lenguaje, pareja) === 1);
  const dos = LENGUAJES.filter((lenguaje) => funcionesPara(lenguaje, pareja) === 2);
  if (dos.length === 0) return 'Las dos pilas son del mismo tipo, y a los siete les basta con una función.';
  const clase = laDeClase(pareja);
  const porque = una.includes('csharp')
    ? ' En C#, los dos tipos son clases y la misma función sirve para las dos pilas.'
    : clase === null
      ? ''
      : ` En C#, la de \`${DE.csharp.tipos[clase]}\` vale para cualquier clase.`;
  return `${nombrar(dos)} hacen dos funciones \`meter\`, una para cada tipo. ${nombrar(una)}, una para las dos pilas.${porque}`;
}

export function contarLasPilas(): string {
  const con = (cual: string) => nombrar(cuales(({ rastro }) => rastro === cual));
  return `Con el programa en marcha, las pilas de ${con('en-el-codigo')} solo tienen sus datos, y el tipo está en el código que las usa. Las de ${con('en-la-pila')} saben de qué son. Las de ${con('en-una-nota')} llevan una nota que nadie lee, y las de ${con('en-ningun-sitio')}, nada.`;
}

export function contarLaAduana(): string {
  const con = (cual: string) => nombrar(cuales(({ aduana }) => aduana === cual));
  return `Se escribe una línea que mete el texto «nueve» en la pila de números. En ${con('no-pasa')} no compila. ${con('pasa-con-aviso')} se queja, y el JavaScript que ha escrito lo mete igual. ${con('pasa')} no dice nada.`;
}

/** Lo que sale al sumar 1 al último de la pila, cuando el texto ha entrado. */
export const AL_USARLO: Readonly<Partial<Record<Lenguaje, string>>> = {
  typescript: 'nueve1',
  python: 'TypeError',
};

export const contarElUso = (): string =>
  `Se saca el último y se le suma 1. JavaScript pega el 1 al texto y escribe «${AL_USARLO.typescript ?? ''}». Python se para con un \`${AL_USARLO.python ?? ''}\`, en la suma y no donde se metió el texto.`;

export const nombreDeLaPareja = ([primero, segundo]: Pareja, lenguaje: Lenguaje): string =>
  `\`${DE[lenguaje].tipos[primero]}\` y \`${DE[lenguaje].tipos[segundo]}\``;

export const SIN_NUMEROS = 'La primera pila tiene que ser de números para que un texto sobre en ella.';
export const cabeElIntruso = ([primero]: Pareja): boolean => esNumero(primero);
