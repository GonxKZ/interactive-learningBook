/** Lo que se cuenta de cada paso, y cómo se escribe cada valor. */
import { mostrarValor, preparar } from '#dominio/lenguaje-l/index.ts';
import type { ProgramaPreparado, Valor } from '#dominio/lenguaje-l/index.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { quienEs } from './ejecucion.ts';
import type { Enlazada, Hecho, Llevada, Quien } from './ejecucion.ts';

const ORDINALES = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta'] as const;
const enumerar = new Intl.ListFormat('es', { type: 'conjunction' });

/** Los enlaces se cuentan desde el uno, que es como los ve el lector. */
export const deEnlace = (enlace: number): number => enlace + 1;
export const enCodigo = (texto: string): string => `\`${texto.replaceAll('`', 'ˋ')}\``;
const alEmpezar = (frase: string): string => frase.charAt(0).toUpperCase() + frase.slice(1);

export function nombrar({ nombre, linea, cual }: Quien): string {
  if (nombre !== '') return enCodigo(nombre);
  if (cual === null) return `la función de la línea ${linea}`;
  return `la ${ORDINALES[cual] ?? 'última'} función de la línea ${linea}`;
}

/** Un valor dentro de una frase: «un 0», «la función de la línea 5», «un `Par`». */
export function decir(preparado: ProgramaPreparado, valor: Valor): string {
  if (typeof valor === 'bigint') return `un ${numeroEscrito(valor)}`;
  if (typeof valor !== 'object' || valor === null) return enCodigo(mostrarValor(valor));
  if (valor.clase === 'clausura') return nombrar(quienEs(preparado, valor.funcion));
  return valor.clase === 'estructura' ? `un ${enCodigo(valor.nombre)}` : enCodigo(mostrarValor(valor));
}

/** El programa que ha escrito el lector, o en qué línea está mal. */
export function leer(fuente: string): { readonly fuente: string } | { readonly error: string } {
  const { analisis } = preparar(fuente);
  const [error] = analisis.errores;
  if (error !== undefined) return { error: `Línea ${error.tramo.inicio.linea}. ${error.mensaje}` };
  const empieza = analisis.programa.declaraciones.some(
    (una) => una.clase === 'funcion' && una.nombre === 'principal',
  );
  return empieza ? { fuente } : { error: 'Falta una función `principal`, que es por donde empieza.' };
}

function comoSeLleva({ enlace, como, ranura }: Llevada): string {
  const cual = deEnlace(enlace);
  if (como === 'nuevo') return `Se lleva un enlace nuevo, el ${cual}, que mira la ranura ${ranura ?? ''}.`;
  return como === 'compartido'
    ? `Esa ranura ya tiene un enlace, el ${cual}, y se lleva el mismo.`
    : `Se lleva el enlace ${cual}, el que ya tenía la que la crea.`;
}

function crea({ quien, lleva }: Extract<Hecho, { tipo: 'crea' }>): string {
  const cual = `Se crea ${nombrar(quien)}`;
  const [una, ...mas] = lleva;
  if (una === undefined) return `${cual}, que no usa nada de fuera.`;
  if (mas.length === 0) return `${cual}, que usa ${enCodigo(una.nombre)}. ${comoSeLleva(una)}`;
  const cada = lleva.map(({ nombre, enlace, como }) => {
    const suyo =
      como === 'nuevo'
        ? `un enlace nuevo, el ${deEnlace(enlace)}`
        : `el enlace ${deEnlace(enlace)}, que ya estaba`;
    return `Para ${enCodigo(nombre)} se lleva ${suyo}.`;
  });
  return `${cual}, que usa ${enumerar.format(lleva.map(({ nombre }) => enCodigo(nombre)))}. ${cada.join(' ')}`;
}

function copian(muda: readonly Enlazada[]): string {
  const nombres = enumerar.format(muda.map(({ nombre }) => enCodigo(nombre)));
  const enlaces = enumerar.format(muda.map(({ enlace }) => String(deEnlace(enlace))));
  return muda.length === 1
    ? `${nombres} se copia en el enlace ${enlaces}`
    : `${nombres} se copian en los enlaces ${enlaces}`;
}

function vuelve(
  preparado: ProgramaPreparado,
  { quien, valor, leidas, muda, para, acaba }: Extract<Hecho, { tipo: 'vuelve' }>,
): string {
  const conQue = valor === null || para !== null || acaba ? '' : ` con ${decir(preparado, valor)}`;
  const seQuita = muda.length === 0 ? '' : ', y su marco se quita de la pila';
  const frases = [
    `${alEmpezar(nombrar(quien))} vuelve${conQue}${acaba ? ', y el programa acaba' : seQuita}.`,
  ];
  if (muda.length > 0) frases.push(`Antes, ${copian(muda)}.`);
  if (leidas.length > 0)
    frases.push(
      ...leidas.map(
        ({ nombre, enlace }) => `Ha leído ${enCodigo(nombre)} por el enlace ${deEnlace(enlace)}.`,
      ),
    );
  if (para !== null) frases.push(`Lo que devuelve es el valor de ${enCodigo(para)}.`);
  return frases.join(' ');
}

function cambia(
  preparado: ProgramaPreparado,
  { nombre, valor, por, miradaPor }: Extract<Hecho, { tipo: 'cambia' }>,
): string {
  const que = decir(preparado, valor);
  if (por === null) {
    const queda =
      typeof valor === 'object' && valor !== null
        ? `${enCodigo(nombre)} pasa a ser ${que}`
        : `${enCodigo(nombre)} pasa a valer ${que.replace(/^un /u, '')} en su ranura`;
    return miradaPor === null
      ? `${queda}.`
      : `${queda}. Quien la busque por el enlace ${deEnlace(miradaPor)} la verá cambiada.`;
  }
  const donde =
    por.ranura === null
      ? 'que la tiene dentro. Ahora hay'
      : `que mira la ranura ${por.ranura}. Ahí hay ahora`;
  return `Cambia ${enCodigo(nombre)} por el enlace ${deEnlace(por.enlace)}, ${donde} ${que}.`;
}

function llama(
  preparado: ProgramaPreparado,
  { como, quien, argumentos }: Extract<Hecho, { tipo: 'llama' }>,
): string {
  const con =
    argumentos.length === 0
      ? ''
      : ` con ${enumerar.format(argumentos.map((valor) => decir(preparado, valor)))}`;
  if (quien.nombre !== '') return `Llama a ${enCodigo(quien.nombre)}${con}, y su marco se pone en la pila.`;
  // Una llamada larga, o partida en varias líneas, no ayuda a saber a quién se llama.
  const larga = como === '' || como.length > 24 || como.includes('\n');
  if (larga) return `Llama a ${nombrar(quien)}${con}.`;
  return `Llama a ${enCodigo(como)}, ${nombrar(quien)}${con === '' ? '' : `,${con}`}.`;
}

export function contar(preparado: ProgramaPreparado, hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'llama':
      return llama(preparado, hecho);
    case 'nace':
      return `${enCodigo(hecho.nombre)} nace en la ranura ${hecho.ranura} de la pila, con ${decir(preparado, hecho.valor)}.`;
    case 'crea':
      return crea(hecho);
    case 'cambia':
      return cambia(preparado, hecho);
    case 'vuelve':
      return vuelve(preparado, hecho);
    case 'sale':
      return `Se acaba el bloque de ${enumerar.format(hecho.muda.map(({ nombre }) => enCodigo(nombre)))}, y antes ${
        hecho.muda.length === 1
          ? `se copia en el enlace ${deEnlace(hecho.muda[0]?.enlace ?? 0)}`
          : `se copian en los enlaces ${enumerar.format(hecho.muda.map(({ enlace }) => String(deEnlace(enlace))))}`
      }.`;
    case 'escribe':
      return `Escribe ${enCodigo(hecho.texto)}.`;
    case 'falla':
      return `El programa se para en la línea ${hecho.linea}. ${hecho.porque}`;
  }
}
