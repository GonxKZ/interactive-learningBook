import { expect, it } from 'vitest';
import { cuantosArboles, leerFrase, vale } from './cuentas.ts';
import { cuantosHay, motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const con = (texto: string): Estado => {
  const frase = leerFrase(texto);
  if ('error' in frase) throw new Error(frase.error);
  return motor.iniciar({ frase });
};
const parte = (operador: number): Accion => ({ tipo: 'parte', operador });
const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((va, accion) => motor.reducir(va, accion).estado, estado);
const cuenta = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

function solo(estado: Estado): Estado {
  let va = estado;
  for (let paso = 0; paso < 200; paso += 1) {
    const accion = motor.siguiente(va);
    if (accion === null) return va;
    va = motor.reducir(va, accion).estado;
  }
  throw new Error('no acaba');
}

it.each([
  ['10 - 2 * 5', ['0', '40']],
  ['1 + 2 + 3 + 4', ['10', '10', '10', '10', '10']],
  ['8 / 4 / 2', ['4', '1']],
])('si nadie toca nada, en `%s` salen todos, y valen %j', (texto, valen) => {
  const final = solo(con(texto));
  expect(final.hechos.map((arbol) => vale(final.frase, arbol))).toEqual(valen);
});

it('con cuatro operadores salen los catorce', () => {
  const final = solo(con('1 - 2 - 3 - 4 - 5'));
  expect(final.hechos).toHaveLength(cuantosArboles(4));
  expect(cuantosHay(final)).toBe(14);
});

it('cuenta qué trozo se parte y cuánto vale al acabar', () => {
  const inicio = con('10 - 2 * 5');
  expect(cuenta(inicio, parte(1))).toEqual([
    'En `10 - 2 * 5`, el `*` se hace el último. Queda `(10 - 2) * 5`.',
  ]);
  expect(cuenta(tras(inicio, parte(1)), parte(0))).toEqual([
    'En `10 - 2`, el `-` se hace el último. Queda `(10 - 2) * 5`.',
    'Ya está entero, y vale 40.',
  ]);
});

it('el que ya había salido no se apunta otra vez', () => {
  const dos = tras(con('10 - 2 * 5'), parte(0), parte(1), { tipo: 'otro' }, parte(0));
  expect(cuenta(dos, parte(1)).at(-1)).toBe('Este ya había salido: `10 - (2 * 5)`, que vale 0.');
  expect(tras(dos, parte(1)).hechos).toHaveLength(1);
});

it('un operador que ya tiene su sitio no se puede volver a poner, ni tocar un árbol entero', () => {
  const uno = tras(con('10 - 2 * 5'), parte(0));
  expect(cuenta(uno, parte(0))).toEqual(['Ese operador ya tiene su sitio en el árbol.']);
  expect(cuenta(tras(uno, parte(1)), parte(1))).toEqual(['Este árbol ya está entero. Empieza otro.']);
});

it('empezar otro deja el que estaba a medias y no pierde los que ya han salido', () => {
  const uno = tras(con('10 - 2 * 5'), parte(0), parte(1), { tipo: 'otro' }, parte(1), { tipo: 'otro' });
  expect(uno.arbol).toEqual({ clase: 'abierto', desde: 0, hasta: 2 });
  expect(uno.hechos).toHaveLength(1);
});

it('cada cuenta dice qué necesita, y dividir entre cero no vale nada', () => {
  const estado = tras(con('1 / 0 + 1'), parte(1), parte(0));
  expect(motor.examinar(estado, 'arbol/cuenta-1')?.relaciones.map(({ hacia }) => hacia)).toEqual([
    'arbol/cuenta-0',
    'frase/numero-2',
  ]);
  expect(motor.examinar(estado, 'arboles/0')?.valor).toBe('nada');
  expect(cuenta(tras(con('1 / 0 + 1'), parte(1)), parte(0)).at(-1)).toBe(
    'Ya está entero, y divide entre cero.',
  );
});
