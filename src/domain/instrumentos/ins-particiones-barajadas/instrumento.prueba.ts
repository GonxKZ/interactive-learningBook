import { describe, expect, it } from 'vitest';
import { laCuenta, mesaDeParticiones, suPareja } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDeParticiones;
const configuracionDe = (id: string): Configuracion =>
  (escenarios.find((una) => una.id === id) ?? escenarios[0]).configuracion;
const hacer = (configuracion: Configuracion, ...acciones: readonly Accion[]) => {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const SIGUE: Accion = { tipo: 'sigue' };
const TODOS: readonly Accion[] = Array.from({ length: 7 }, () => SIGUE);

describe('ocho servidores', () => {
  it('barajadas: 46 lo pierden todo y a 423 les queda uno, como en el programa', () => {
    const { estado, textos } = hacer(configuracionDe('ocho-y-dos'), ...TODOS);
    expect(textos.slice(-2)).toEqual([
      'El cliente 0 manda algo que tumba lo que toca, y cae el 0. A 262 clientes les queda uno de los dos.',
      'Vuelve a intentarlo en el 4, y también cae. Se quedan 46 clientes sin ninguno, a 423 les queda uno y 530 ni se enteran.',
    ]);
    expect(motor.siguiente(estado)).toBeNull();
  });
  it('fijas: la cuarta parte lo pierde todo, y a nadie le queda uno', () => {
    const { estado, textos } = hacer(configuracionDe('cuatro-parejas-fijas'), ...TODOS);
    expect(laCuenta(estado)).toEqual({ sinNadie: 249, conUno: 0, enteros: 750 });
    expect(textos[4]).toBe(
      'Van 1000 clientes, en 4 parejas. En cada una hay 250. Ningún servidor está en dos parejas.',
    );
  });
});

it('con dieciséis se quedan sin ninguno siete', () => {
  expect(laCuenta(hacer(configuracionDe('dieciseis-y-dos'), ...TODOS).estado)).toMatchObject({
    sinNadie: 7,
    conUno: 239,
  });
});

it('al cambiar de manera o de malo se ve ya cómo acaba', () => {
  const { estado, textos } = hacer(
    configuracionDe('ocho-y-dos'),
    { tipo: 'manera', manera: 'fijas' },
    {
      tipo: 'otro',
    },
  );
  expect(textos[0]).toBe(
    'Ahora hay 4 parejas fijas. Al caer sus dos servidores se quedan 249 sin ninguno y 0 con uno.',
  );
  expect(textos[1]).toMatch(/^Ahora el malo es el cliente 1, que tiene el 2 y el 3\./u);
  expect(suPareja(estado, estado.malo)).toEqual([2, 3]);
});
