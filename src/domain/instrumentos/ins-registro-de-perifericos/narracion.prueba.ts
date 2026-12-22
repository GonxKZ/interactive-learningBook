import { describe, expect, it } from 'vitest';
import type { Suceso } from './estado.ts';
import { narrar } from './narracion.ts';

type SinPiezas<Tipo> = Tipo extends unknown ? Omit<Tipo, 'piezas'> : never;
const contar = (suceso: SinPiezas<Suceso>): string => narrar({ ...suceso, piezas: [] }).texto;

const nada = { pone: 0, quita: 0, pisa: 0, siguen: 0, conCopia: false } as const;

describe('narrar', () => {
  it.each<[SinPiezas<Suceso>, string]>([
    [
      { tipo: 'lee', registro: 'PONER', valor: 0, habiaLetra: false },
      'El programa lee PONER y ve 0, porque en ese registro solo se escribe.',
    ],
    [{ tipo: 'lee', registro: 'LUCES', valor: 10, habiaLetra: false }, 'El programa lee LUCES y ve 0x0a.'],
    [
      { tipo: 'lee', registro: 'DATO', valor: 0x41, habiaLetra: false },
      'El programa lee DATO y no hay ninguna letra nueva. Ve lo último que había, 0x41.',
    ],
    [
      { tipo: 'lee', registro: 'DATO', valor: 0x07, habiaLetra: true },
      'El programa lee DATO y se lleva el byte 7. El bit 0 de ESTADO baja solo.',
    ],
    [
      { tipo: 'pregunta', registro: 'ESTADO', bits: 0, sale: false },
      'El programa lee ESTADO y no mira ningún bit, así que nunca encontrará un 1 y vuelve a leer.',
    ],
    [
      { tipo: 'pregunta', registro: 'ESTADO', bits: 1, sale: false },
      'El programa mira el bit 0 de ESTADO. Está a 0 y vuelve a mirar.',
    ],
    [
      { tipo: 'pregunta', registro: 'ESTADO', bits: 1, sale: true },
      'El programa mira el bit 0 de ESTADO. Está a 1 y sale del bucle.',
    ],
    [
      { tipo: 'pregunta', registro: 'LUCES', bits: 3, sale: false },
      'El programa mira los bits 0 y 1 de LUCES. Están a 0 y vuelve a mirar.',
    ],
    [
      { tipo: 'pregunta', registro: 'LUCES', bits: 3, sale: true },
      'El programa mira los bits 0 y 1 de LUCES. Hay alguno a 1 y sale del bucle.',
    ],
    [
      { tipo: 'decide', registro: 'ESTADO', valor: 0, sale: false, conCopia: false },
      'El compilador cuenta con que ESTADO vale 0 y no hace que se vuelva a leer. El bucle da vueltas para siempre.',
    ],
    [
      { tipo: 'decide', registro: 'ESTADO', valor: 1, sale: true, conCopia: false },
      'El compilador cuenta con que ESTADO vale 1 y no hace que se vuelva a leer. El programa sale del bucle.',
    ],
    [
      { tipo: 'decide', registro: 'ESTADO', valor: 0, sale: false, conCopia: true },
      'El compilador da por hecho que ESTADO no cambia y no hace que se vuelva a leer. La copia vale 0 y el bucle da vueltas para siempre.',
    ],
    [
      { tipo: 'decide', registro: 'LUCES', valor: 1, sale: true, conCopia: true },
      'El compilador da por hecho que LUCES no cambia y no hace que se vuelva a leer. La copia vale 0x01 y el programa sale del bucle.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'AVISOS', valor: 0, siguen: 1 },
      'El programa escribe 0x00 en AVISOS. Los ceros no tocan nada, así que los avisos siguen como estaban.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'AVISOS', valor: 4, pisa: 4, siguen: 1 },
      'El programa escribe 0x04 en AVISOS. Se lleva por delante el aviso de la pata 2, que nadie ha atendido. En ese número, el aviso de la pata 0 lleva un 0 y sigue pendiente.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'AVISOS', valor: 4, siguen: 3 },
      'El programa escribe 0x04 en AVISOS. En ese número, los avisos de las patas 0 y 1 llevan un 0 y siguen pendientes.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'LUCES', valor: 0 },
      'El programa escribe 0x00 en LUCES. Las luces se quedan como estaban.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'LUCES', valor: 4, quita: 1, pisa: 0b1010 },
      'El programa escribe 0x04 en LUCES. Apaga la luz azul. Apaga la luz verde y la luz 3, que se habían encendido mientras tanto.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'PONER', valor: 2, pone: 2 },
      'El programa escribe 0x02 en PONER. Enciende la luz verde.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'AVISOS', valor: 1 },
      'El programa escribe 0x01 en AVISOS. No había nada que borrar ahí.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'AVISOS', valor: 7, quita: 1 },
      'El programa escribe 0x07 en AVISOS. Borra el aviso de la pata 0.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'AVISOS', valor: 7, pisa: 6 },
      'El programa escribe 0x07 en AVISOS. Se lleva por delante los avisos de las patas 1 y 2, que nadie ha atendido.',
    ],
    [
      { ...nada, tipo: 'escribe', registro: 'DATO', valor: 0x42 },
      'El programa escribe 0x42 en DATO. Por el cable sale la letra «B».',
    ],
    [
      { tipo: 'ocurre', suceso: { tipo: 'enciende', bits: 6 }, cambia: true },
      'La otra parte del programa enciende la luz verde y la luz 2.',
    ],
    [
      { tipo: 'ocurre', suceso: { tipo: 'enciende', bits: 6 }, cambia: false },
      'La otra parte del programa enciende la luz verde y la luz 2, que ya estaban encendidas.',
    ],
    [
      { tipo: 'ocurre', suceso: { tipo: 'avisa', pata: 3 }, cambia: true },
      'Cambia la pata 3 y AVISOS lo apunta en el bit 3.',
    ],
    [
      { tipo: 'ocurre', suceso: { tipo: 'avisa', pata: 3 }, cambia: false },
      'Cambia la pata 3, que ya tenía un aviso pendiente. Los dos cambios quedan en uno.',
    ],
    [
      { tipo: 'ocurre', suceso: { tipo: 'letra', letra: 0x56 }, cambia: true },
      'Llega la letra «V». El bit 0 de ESTADO sube.',
    ],
    [{ tipo: 'atascado', registro: 'ESTADO' }, 'El programa sigue en el bucle y no vuelve a mirar ESTADO.'],
    [
      { tipo: 'imposible' },
      'Eso no puede ocurrir aquí. Hay ocho luces, ocho patas numeradas del 0 al 7 y letras de un byte.',
    ],
  ])('%o', (suceso, texto) => {
    expect(contar(suceso)).toBe(texto);
  });

  it('dice qué piezas han cambiado', () => {
    expect(narrar({ tipo: 'terminado', piezas: ['luces'] }).piezas).toEqual(['luces']);
  });
});
