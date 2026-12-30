/** Lo que se puede tocar: la partida, cada capa con la que lleva dentro, el disco y la cuenta de llamadas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { INSTRUCCIONES, SIN_CAPAS } from './capas.ts';
import type { Capa, Clase } from './capas.ts';
import type { Estado } from './cadena.ts';

export const idDeCapa = (cual: number): IdPieza => `cadena/capa-${cual + 1}`;
export const EL_DISCO: IdPieza = 'cadena/disco';
/** A quién se llama con ese número: una capa, o el disco si es una más que la última. */
export const quienEs = ({ capas }: Pick<Estado, 'capas'>, cual: number): IdPieza =>
  cual < capas.length ? idDeCapa(cual) : EL_DISCO;
export const piezas = (estado: Estado): readonly IdPieza[] => ['entrada', quienEs(estado, 0), 'llamadas'];

/** Se llaman como sus clases en los dos ejemplos. */
export const NOMBRE: Readonly<Record<Clase, string>> = {
  comprime: 'Comprime',
  cifra: 'Cifra',
  clave: 'ConClave',
  suma: 'ConSuma',
  cuenta: 'ConCuenta',
};
const QUE_HACE: Readonly<Record<Clase, string>> = {
  comprime:
    'Cuenta los que van iguales seguidos y manda cuántos son y cuál. Mientras no cambien no sabe cuántos serán, y espera.',
  cifra: 'Mezcla cada byte con otro de una clave que parece al azar. Dos iguales salen distintos.',
  clave: 'Cambia siempre los mismos bits. Dos iguales siguen saliendo iguales.',
  suma: 'Los va sumando para comprobar después que el archivo está bien, y los pasa como llegan.',
  cuenta: 'Suma cuántos han pasado, y los pasa como llegan.',
};

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
export const cuantos = (cuenta: number, uno: string, varios: string): string =>
  `${cuenta} ${cuenta === 1 ? uno : varios}`;
/** Como en un volcado, con dos cifras. */
export const enHexadecimal = (bytes: readonly number[]): string =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' ');

/** Lo que recuerda entre una llamada y otra. */
export function loQueLleva({ clase, lleva, seguidos }: Capa): string {
  switch (clase) {
    case 'comprime':
      return seguidos === null ? 'no guarda nada' : `lleva ${cuantos(seguidos.cuantos, 'igual', 'iguales')}`;
    case 'cifra':
      return `va por el ${lleva} de su clave`;
    case 'clave':
      return 'no recuerda nada';
    case 'suma':
      return `la suma vale ${numeroEscrito(lleva)}`;
    case 'cuenta':
      return `van ${lleva}`;
  }
}

/** Las instrucciones por byte de esta cadena, si están medidas: de uno en uno y solo con las capas de C++. */
export function instruccionesPorByte({ capas, bloque }: Pick<Estado, 'capas' | 'bloque'>): number | null {
  if (bloque !== 1) return null;
  let suma = SIN_CAPAS;
  for (const { clase } of capas) {
    const suyas = INSTRUCCIONES[clase];
    if (suyas === undefined) return null;
    suma += suyas;
  }
  return suma;
}

function deLaCapa(estado: Estado, cual: number, capa: Capa): PiezaViva {
  const { clase } = capa;
  const paso = estado.pasaron[cual] ?? [];
  const dentro = quienEs(estado, cual + 1);
  const medidas = INSTRUCCIONES[clase];
  return {
    id: idDeCapa(cual),
    padre: cual === 0 ? null : idDeCapa(cual - 1),
    nombre: `La capa \`${NOMBRE[clase]}\``,
    valor: loQueLleva(capa),
    explicacion: QUE_HACE[clase],
    cifras: [
      cifra('Lo último que ha pasado', paso.length === 0 ? 'nada' : enHexadecimal(paso)),
      ...(medidas === undefined ? [] : [cifra('Medidas de uno en uno', `${medidas} instrucciones por byte`)]),
    ],
    partes: [dentro],
    relaciones: [
      { tipo: 'apunta', hacia: dentro, explicacion: 'Guarda la siguiente, y le pasa lo que sale.' },
    ],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { capas, datos, mandados, disco, llamadas, bloque } = estado;
  if (id === 'entrada')
    return {
      id,
      padre: null,
      nombre: 'La partida',
      valor: `${mandados} de ${datos.length} bytes mandados`,
      explicacion: `Se manda ${bloque === 1 ? 'byte a byte' : `en bloques de ${bloque}`}. Quien la guarda llama siempre igual, y no sabe qué capas hay.`,
      cifras: [cifra('Son', enHexadecimal(datos))],
      partes: [],
      relaciones: [{ tipo: 'alimenta', hacia: quienEs(estado, 0), explicacion: 'Le llama con cada bloque.' }],
    };
  if (id === EL_DISCO)
    return {
      id,
      padre: capas.length === 0 ? null : idDeCapa(capas.length - 1),
      nombre: 'El disco',
      valor: `${disco.length} bytes`,
      explicacion: 'Tiene las mismas funciones que las capas, y es el último. No le pasa nada a nadie.',
      cifras: [cifra('Tiene', disco.length === 0 ? 'nada' : enHexadecimal(disco))],
      partes: [],
      relaciones: [],
    };
  if (id === 'llamadas') {
    const porByte = instruccionesPorByte(estado);
    return {
      id,
      padre: null,
      nombre: 'Las llamadas',
      valor: String(llamadas),
      explicacion:
        'Cada una lee dónde está la siguiente, lee la dirección de su tabla y salta. Por bloques el salto es el mismo, y se reparte.',
      cifras: porByte === null ? [] : [cifra('Medidas en el capítulo', `${porByte} instrucciones por byte`)],
      partes: [],
      relaciones: [],
    };
  }
  const cual = capas.findIndex((_, lugar) => idDeCapa(lugar) === id);
  const capa = capas[cual];
  return capa === undefined ? null : deLaCapa(estado, cual, capa);
}
