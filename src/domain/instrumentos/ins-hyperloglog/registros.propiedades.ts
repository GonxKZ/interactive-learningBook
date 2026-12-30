import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { juntar, pasan, vacios } from './registros.ts';

const visitantes = fc.array(fc.nat(5000), { maxLength: 120 });
const bits = fc.constantFrom(4, 6);

test.prop([bits, visitantes, visitantes])(
  'juntar dos es lo mismo que verlos pasar a todos, en cualquier orden y con repetidos',
  (cuantos, unos, otros) => {
    const [de, a] = [pasan(vacios(cuantos), unos), pasan(vacios(cuantos), otros)];
    const todos = pasan(vacios(cuantos), [...unos, ...otros]);
    expect(juntar(de, a)).toEqual(todos);
    expect(juntar(a, de)).toEqual(todos);
    expect(juntar(todos, de)).toEqual(todos);
  },
);

test.prop([bits, visitantes, visitantes])(
  'un registro nunca baja, y volver a pasar no lo cambia',
  (cuantos, unos, otros) => {
    const antes = pasan(vacios(cuantos), unos);
    const despues = pasan(antes, otros);
    expect(despues.every((apunta, cual) => apunta >= (antes[cual] ?? 0))).toBe(true);
    expect(pasan(despues, unos)).toEqual(despues);
  },
);
