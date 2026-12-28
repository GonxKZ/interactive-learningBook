/** Lo que se cuenta de cada trozo que se corta y de cada byte que se lee. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { enHexadecimal, pendientes, sigue } from './motor.ts';
import type { Accion, Estado, Suceso } from './motor.ts';

export const escrito = (numero: string): string => numeroEscrito(BigInt(numero));

function corta({ lugar, trozo, byte, quedan }: Extract<Suceso, { tipo: 'corta' }>): string {
  const sale = `sale \`${enHexadecimal(byte)}\``;
  if (quedan !== '')
    return `Los siete bits de abajo${lugar === 0 ? '' : ' de lo que queda'} son \`${trozo}\`. Hay más, así que delante va un 1 y ${sale}.`;
  return `${lugar === 0 ? 'Todo cabe en siete bits' : `Queda \`${trozo}\`, que cabe en siete bits`}. Delante va un 0 y ${sale}, que es el último.`;
}

/** Cómo se llega del número que ha viajado al de verdad, si no son el mismo. */
function deVuelta({ suma, como, numero }: Extract<Suceso, { tipo: 'lee' }>): string {
  if (numero === null || numero === suma) return '';
  return como === 'sint32'
    ? `, que en ZigZag es el ${escrito(numero)}`
    : `, que visto con signo es el ${escrito(numero)}`;
}

function lee(suceso: Extract<Suceso, { tipo: 'lee' }>): string {
  const { lugar, byte, suma } = suceso;
  const donde = lugar === 0 ? 'son los de abajo del todo' : `van ${String(7 * lugar)} sitios más arriba`;
  const cual = `\`${enHexadecimal(byte)}\``;
  if (sigue(byte))
    return `${cual} empieza por un 1, y hay que seguir. Sus otros siete bits ${donde}. De momento, ${escrito(suma)}.`;
  return `${cual} empieza por un 0, y aquí acaba. Sus bits ${donde}. Sale ${escrito(suma)}${deVuelta(suceso)}.`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'corta':
      return {
        texto: corta(suceso),
        piezas: [`trozo/${String(suceso.lugar)}`, `byte/${String(suceso.lugar)}`, 'mensaje'],
      };
    case 'lee':
      return { texto: lee(suceso), piezas: [`byte/${String(suceso.lugar)}`, 'leido'] };
    case 'no-procede':
      return {
        texto:
          suceso.motivo === 'todo-escrito'
            ? 'Ya no queda ningún bit por mandar.'
            : 'No hay ningún byte por leer.',
        piezas: ['mensaje'],
      };
  }
}

export function describir({ tipo }: Accion, estado: Estado): string {
  if (tipo === 'cortar')
    return pendientes(estado) === '' ? 'No queda nada que cortar' : 'Cortar los siete bits de abajo';
  const byte = pendientes(estado) === '' ? estado.bytes[estado.leidos] : undefined;
  return byte === undefined ? 'No hay nada que leer' : `Leer el byte \`${enHexadecimal(byte)}\``;
}
