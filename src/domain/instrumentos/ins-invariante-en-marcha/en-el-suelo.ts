/** El bucle contado con baldosas, para quien todavía no ha leído lo que es un bucle ni una variable. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Ejecucion } from './bucle.ts';
import { cortarSuelo } from './suelo.ts';
import type { Corte, Suelo } from './suelo.ts';
import { dividir, suelta } from './texto.ts';

interface Medidas {
  readonly ancho: number;
  readonly alto: number;
}

/** La tira de la que sale un corte y la que deja. Se cuentan siempre a lo ancho y a lo alto. */
function tirasDe(suelo: Suelo, { x, y, lado, cuantos, hacia }: Corte): readonly [Medidas, Medidas] {
  const antes = { ancho: suelo.ancho - x, alto: suelo.alto - y };
  const largo = lado * cuantos;
  return [
    antes,
    hacia === 'derecha'
      ? { ancho: antes.ancho - largo, alto: antes.alto }
      : { ancho: antes.ancho, alto: antes.alto - largo },
  ];
}

const medir = ({ ancho, alto }: Medidas): string => `${ancho} por ${alto}`;
const noQueda = ({ ancho, alto }: Medidas): boolean => ancho === 0 || alto === 0;
const cuadrados = (cuantos: number): string => (cuantos === 1 ? '1 cuadrado' : `${cuantos} cuadrados`);
const veces = (cuantas: number): string => (cuantas === 1 ? '1 vez' : `${cuantas} veces`);

/** Lo que ha cortado la última vuelta, en una frase. */
export function contarCorte(suelo: Suelo, corte: Corte): string {
  const [antes, despues] = tirasDe(suelo, corte);
  const { lado, cuantos } = corte;
  if (cuantos === 0) return `En una tira de ${medir(antes)} no cabe ningún cuadrado de ${lado}.`;
  const caben = `En una tira de ${medir(antes)} ${cuantos === 1 ? 'cabe' : 'caben'} ${cuadrados(cuantos)} de ${lado}.`;
  return noQueda(despues) ? `${caben} No sobra nada.` : `${caben} Sobra otra de ${medir(despues)}.`;
}

function examinarCorte(suelo: Suelo, id: string): PiezaViva | null {
  const numero = Number(/^suelo\/corte-([1-9]\d*)$/u.exec(id)?.[1]);
  const corte = suelo.cortes[numero - 1];
  if (corte === undefined) return null;
  const { lado, cuantos } = corte;
  return suelta({
    id,
    padre: 'suelo',
    nombre: `Corte ${numero}`,
    valor: cuantos === 0 ? 'ningún cuadrado' : `${cuadrados(cuantos)} de ${lado}`,
    explicacion:
      cuantos === 0
        ? `${lado} no cabe en ${tirasDe(suelo, corte)[0].ancho}. La vuelta solo sirve para cambiarlos de sitio.`
        : contarCorte(suelo, corte),
  });
}

export function examinarSuelo(ejecucion: Ejecucion, id: string): PiezaViva | null {
  const suelo = cortarSuelo(ejecucion);
  if (suelo === null) return null;
  const { queda, cortes } = suelo;
  if (id === 'suelo') {
    return suelta({
      id,
      nombre: 'El suelo',
      valor: `${medir(suelo)} centímetros`,
      explicacion:
        queda === null
          ? 'Está cubierto entero. El último cuadrado, el más pequeño, cabe justo en todos los demás.'
          : `Falta por cubrir una tira de ${medir(queda)}.`,
      categoria: 'ilustracion',
      partes: [
        ...cortes.map((_, lugar) => `suelo/corte-${lugar + 1}`),
        ...(queda === null ? [] : ['suelo/queda']),
      ],
    });
  }
  if (id !== 'suelo/queda') return examinarCorte(suelo, id);
  return queda === null
    ? null
    : suelta({
        id,
        padre: 'suelo',
        nombre: 'Lo que queda',
        valor: medir(queda),
        explicacion: `Es lo que falta por cubrir. El cuadrado más grande que cabe es de ${Math.min(queda.ancho, queda.alto)}.`,
      });
}

/** La cuenta de una vuelta, como la escribe el lector en su tabla. */
export function examinarCuenta({ vueltas }: Ejecucion, id: string): PiezaViva | null {
  const numero = Number(/^vueltas\/vuelta-([1-9]\d*)$/u.exec(id)?.[1]);
  const vuelta = vueltas[numero - 1];
  if (vuelta === undefined) return null;
  const { a, b } = vuelta.antes;
  const caben = `${b} cabe ${veces(Math.floor(a / b))} en ${a}`;
  return suelta({
    id,
    padre: 'vueltas',
    nombre: `Vuelta ${numero}`,
    valor: dividir(vuelta.antes),
    explicacion:
      a % b === 0
        ? `${caben} y no sobra nada.`
        : `${caben} y sobran ${a % b}. La cuenta siguiente se hace con ${b} y ${a % b}.`,
  });
}

export function examinarBaldosa({ inicial: { a, b }, fin }: Ejecucion): PiezaViva {
  const lado = fin?.tipo === 'sale' ? fin.respuesta : null;
  return suelta({
    id: 'baldosa',
    nombre: 'La baldosa más grande',
    valor: lado === null ? 'todavía no se sabe' : `${lado} centímetros`,
    explicacion:
      lado === null
        ? 'Será el último cuadrado, el que llene la tira sin dejar nada.'
        : `Hacen falta ${a / lado} a lo largo y ${b / lado} a lo ancho, y ninguna se corta.`,
  });
}
