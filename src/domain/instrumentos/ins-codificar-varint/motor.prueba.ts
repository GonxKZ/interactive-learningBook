/** Los bytes que salen, contra los que imprime el ejemplo del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { enHexadecimal, leerNumero, motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/serializacion/varint/resultados.json', 'utf8')),
);
const renglonesDe = (paso: string): readonly string[] =>
  (pasos.find(({ id }) => id === paso)?.salida ?? '').trimEnd().split('\n').slice(1);

function acabar(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado))
    estado = motor.reducir(estado, toca).estado;
  return estado;
}
const bytesDe = (numero: string, como: Configuracion['como']): string =>
  acabar({ numero, como }).bytes.map(enHexadecimal).join(' ');

describe('los bytes', () => {
  it.each(renglonesDe('tamanos').map((renglon) => renglon.trim().split(/\s{2,}/u)))(
    '%s ocupa %s: %s',
    (numero = '', cuantos = '', bytes = '') => {
      expect(bytesDe(numero, 'uint64')).toBe(bytes);
      expect(bytes.split(' ')).toHaveLength(Number(cuantos));
    },
  );

  it.each(renglonesDe('negativos').map((renglon) => renglon.trim().split(/\s{2,}/u)))(
    '%s es «%s» como int32 y «%s» como sint32',
    (numero = '', normal = '', zigzag = '') => {
      expect(bytesDe(numero, 'int32')).toBe(normal);
      expect(bytesDe(numero, 'sint32')).toBe(zigzag);
    },
  );
});

describe('lo que se escribe en el ajuste', () => {
  it('vale con espacios, con puntos y con el signo menos del libro', () => {
    expect(leerNumero(' 65 536 ', 'uint64')).toBe(65536n);
    expect(leerNumero('65.536', 'uint64')).toBe(65536n);
    expect(leerNumero('−2', 'sint32')).toBe(-2n);
  });

  it('no vale lo que no es un entero o no cabe', () => {
    for (const texto of ['', 'trescientos', '1,5', '-1', '18446744073709551616'])
      expect(leerNumero(texto, 'uint64')).toBeNull();
    expect(leerNumero('2147483648', 'int32')).toBeNull();
    expect(leerNumero('-2147483648', 'int32')).toBe(-(2n ** 31n));
  });
});

it('no se puede leer antes de que esté el último byte', () => {
  const { estado } = motor.reducir(motor.iniciar({ numero: '300', como: 'uint64' }), { tipo: 'cortar' });
  const intento = motor.reducir(estado, { tipo: 'leer' });
  expect(intento.estado).toBe(estado);
  expect(intento.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
    'No hay ningún byte por leer.',
  ]);
});

it('cuenta lo que pasa con las palabras del capítulo', () => {
  let estado = motor.iniciar({ numero: '300', como: 'uint64' });
  const dicho: string[] = [];
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, toca);
    dicho.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  expect(dicho).toEqual([
    'Los siete bits de abajo son `0101100`. Hay más, así que delante va un 1 y sale `ac`.',
    'Queda `10`, que cabe en siete bits. Delante va un 0 y sale `02`, que es el último.',
    '`ac` empieza por un 1, y hay que seguir. Sus otros siete bits son los de abajo del todo. De momento, 44.',
    '`02` empieza por un 0, y aquí acaba. Sus bits van 7 sitios más arriba. Sale 300.',
  ]);
});
