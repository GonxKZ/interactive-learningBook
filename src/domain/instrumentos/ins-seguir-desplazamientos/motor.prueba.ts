/** Los bytes de los dos mensajes y lo que se lee en ellos, contra lo que imprime el ejemplo del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CAMPOS } from './mensajes.ts';
import type { Campo, Formato, Masa, Trozo } from './mensajes.ts';
import { motor } from './motor.ts';
import type { Estado } from './motor.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/serializacion/formatos/resultados.json', 'utf8')),
);
const salidaDe = (paso: string): string => pasos.find(({ id }) => id === paso)?.salida ?? '';

const hexadecimal = (bytes: readonly number[]): string =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' ');
const bytesDe = (trozos: readonly Trozo[]): readonly number[] => trozos.flatMap(({ bytes }) => bytes);

function leer(
  formato: Formato,
  campo: Campo,
  masa: Masa = 'sin',
): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar({ formato, campo, masa });
  const dicho: string[] = [];
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, toca);
    dicho.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  return { estado, dicho };
}

describe('los mensajes', () => {
  it.each(['flat', 'capn'] as const)(
    'el de %s es byte a byte el del capítulo, y está partido igual',
    (formato) => {
      const renglones = [...salidaDe(formato).matchAll(/^ +(\d+) {2}((?:[0-9a-f]{2} ?)+)/gmu)];
      expect(renglones.length).toBeGreaterThan(10);
      expect(
        motor
          .iniciar({ formato, campo: 'edad', masa: 'sin' })
          .trozos.map(({ desde, bytes }) => [desde, hexadecimal(bytes)]),
      ).toEqual(renglones.map(([, desde = '', bytes = '']) => [Number(desde), bytes.trim()]));
    },
  );

  it('con la masa miden y guardan lo mismo que en el capítulo', () => {
    const masas: readonly Masa[] = ['sin', '1', '2.5'];
    const flat = masas.map((masa) => bytesDe(leer('flat', 'masa', masa).estado.trozos));
    const capn = masas.map((masa) => bytesDe(leer('capn', 'masa', masa).estado.trozos));
    expect(flat.map(({ length }) => length)).toEqual(
      [...salidaDe('masa-flat').matchAll(/(\d+) bytes/gu)].map(([, cuantos]) => Number(cuantos)),
    );
    expect(capn.map((bytes) => hexadecimal(bytes.slice(44)))).toEqual(
      [...salidaDe('masa-capn').matchAll(/guarda ((?:[0-9a-f]{2} ?)+)/gu)].map(([, bytes = '']) =>
        bytes.trim(),
      ),
    );
    // Un 1 puesto a propósito y un programa que no conoce la masa escriben lo mismo.
    expect(flat[1]).toEqual(flat[0]);
    expect(capn[1]).toEqual(capn[0]);
  });
});

describe('las lecturas', () => {
  it('en FlatBuffers son cinco, y si el campo no está se sabe antes', () => {
    const cuantas = CAMPOS.map(({ campo }) => [campo, leer('flat', campo).estado.hechas]);
    expect(Object.fromEntries(cuantas)).toEqual({
      id: 5,
      x: 5,
      y: 5,
      vx: 5,
      vy: 4,
      color: 5,
      edad: 5,
      masa: 3,
    });
  });

  it('en Cap’n Proto son siempre tres', () => {
    expect(new Set(CAMPOS.map(({ campo }) => leer('capn', campo).estado.hechas))).toEqual(new Set([3]));
  });

  it('en los dos sale lo que se escribió', () => {
    for (const formato of ['flat', 'capn'] as const) {
      const salen = CAMPOS.map(({ campo }) => leer(formato, campo).estado.sale?.valor);
      expect(salen).toEqual([7, 1.5, -2.25, 0.5, 0, 0xffff8000, 300, 1]);
      expect(leer(formato, 'masa', '2.5').estado.sale?.valor).toBe(2.5);
    }
  });
});

describe('lo que se cuenta', () => {
  it('el camino hasta la edad', () => {
    expect(leer('flat', 'edad').dicho).toEqual([
      'Los cuatro primeros bytes dicen 24. La tabla empieza 24 más allá, en el 24.',
      'La tabla empieza por lo que hay que retroceder para llegar a su lista, 18. Está en el 6.',
      'La lista mide 18 bytes. A la edad le toca el puesto que hay a 16 de su principio, y llega. Está en el 22.',
      'Dice que la edad está a 24 del principio de la tabla, en el 48.',
      'Estos cuatro bytes son la edad, 300.',
    ]);
  });

  it('en qué se nota que un campo no está', () => {
    expect(leer('flat', 'vy').dicho.at(-1)).toBe(
      'Hay un 0, así que no está. Quien lo escribió conocía la velocidad en y, y o no la puso o puso un 0, que es lo que dice el esquema.',
    );
    expect(leer('flat', 'masa').dicho.at(-1)).toBe(
      'La lista mide 18 bytes, y el puesto de la masa tendría que estar a 18. No llega. Quien lo escribió no la conocía, y vale lo que dice el esquema, 1.',
    );
    expect(leer('capn', 'vy').dicho.at(-1)).toBe(
      'Estos cuatro bytes son la velocidad en y, 0. Está escrita.',
    );
    expect(leer('capn', 'masa').dicho.at(-1)).toBe(
      'Hay cuatro ceros. Con el XOR sale un 1, lo que dice el esquema. No se entera de que la masa no está.',
    );
  });

  it('una masa de 1 no se guarda, y no se le echa la culpa a quien escribió', () => {
    expect(leer('flat', 'masa', '1').dicho.at(-1)).toBe(
      'La lista mide 18 bytes, y el puesto de la masa tendría que estar a 18. No llega. Quien lo escribió puso un 1, y como es lo que dice el esquema no se guardó. Son los mismos bytes que si no la conociera.',
    );
  });

  it('lo que sale no dice que esté en el mensaje si no se puede saber', () => {
    const queDice = (formato: Formato, campo: Campo, masa: Masa): string | undefined =>
      motor.examinar(leer(formato, campo, masa).estado, 'sale')?.explicacion;
    const deCeros = 'Sale de cuatro ceros. Con ellos no se sabe si alguien puso un 1 o si no la puso nadie.';
    expect([queDice('capn', 'masa', 'sin'), queDice('capn', 'masa', '1')]).toEqual([deCeros, deCeros]);
    const noEsta = 'No está en el mensaje, y se da lo que dice el esquema.';
    expect([
      queDice('flat', 'masa', 'sin'),
      queDice('flat', 'masa', '1'),
      queDice('flat', 'vy', 'sin'),
    ]).toEqual([noEsta, noEsta, noEsta]);
    expect(queDice('capn', 'masa', '2.5')).toBe('Es lo que hay en el mensaje.');
  });

  it('una masa que sí está', () => {
    expect(leer('capn', 'masa', '1').dicho.at(-1)).toBe(
      'Hay cuatro ceros. Con el XOR sale un 1. Son los mismos bytes que si no la hubieran puesto.',
    );
    expect(leer('capn', 'masa', '2.5').dicho.at(-1)).toBe(
      'Pone `00 00 a0 7f`, que no es la masa. Con el XOR sale, y es 2,5.',
    );
    expect(leer('flat', 'masa', '2.5').dicho.at(-1)).toBe('Estos cuatro bytes son la masa, 2,5.');
  });
});

it('cuando ya se sabe el valor no queda nada que leer', () => {
  const { estado } = leer('flat', 'masa');
  const intento = motor.reducir(estado, { tipo: 'leer' });
  expect(intento.estado).toBe(estado);
  expect(intento.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['Ya se sabe cuánto vale.']);
});
