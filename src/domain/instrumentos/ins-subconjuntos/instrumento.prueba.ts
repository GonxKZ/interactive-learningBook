import { describe, expect, it } from 'vitest';
import {
  CLIENTES,
  COMO_MUCHO,
  CUANTOS,
  elQueMas,
  lasCargas,
  mesaDeSubconjuntos,
  SE_APAGAN,
  sinNadie,
} from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDeSubconjuntos;
const configuracionDe = (id: string): Configuracion =>
  (escenarios.find((una) => una.id === id) ?? escenarios[0]).configuracion;
const hacer = (desde: Estado, ...acciones: readonly Accion[]) => {
  let estado = desde;
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const SIGUE: Accion = { tipo: 'sigue' };
const pasos = (cuantos: number): readonly Accion[] => Array.from({ length: cuantos }, () => SIGUE);

describe('por rondas y barajando', () => {
  const { estado, textos } = hacer(motor.iniciar(configuracionDe('por-rondas')), ...pasos(CLIENTES + 3));
  it('cada ronda gasta la lista entera', () => {
    expect(textos[0]).toMatch(
      /^Empieza la ronda 0, con otra baraja\. Al cliente 0 le toca el primer trozo, /u,
    );
    expect(textos[3]).toMatch(/Se acaba la ronda, y todos los servidores tienen 1\.$/u);
    expect(textos[19]).toMatch(/Se acaba la ronda, y todos los servidores tienen 5\.$/u);
  });
  it('al apagar tres, nadie llega al doble y nadie se queda sin servidor', () => {
    expect(textos[20]).toBe(
      'Se apaga el 0. Sus 5 clientes reparten lo mismo entre los que les quedan. El que más recibe es el 7, 1,3 veces lo normal.',
    );
    expect(elQueMas(estado).carga).toBeLessThan((2 * CLIENTES) / 12);
    expect(sinNadie(estado)).toEqual([]);
  });
});

it('sin barajar, el 2 recibe el triple, y al apagarlo se quedan cinco sin nadie', () => {
  const { textos } = hacer(motor.iniciar(configuracionDe('sin-barajar')), ...pasos(CLIENTES + 3));
  expect(textos[CLIENTES + 1]).toBe(
    'Se apaga el 1. Sus 5 clientes reparten lo mismo entre los que les quedan. El que más recibe es el 2, el triple.',
  );
  expect(textos[CLIENTES + 2]).toBe(
    'Se apaga el 2. Sus 5 clientes reparten lo mismo entre los que les quedan. El que más recibe es el 3, lo normal. Hay 5 clientes sin ningún servidor.',
  );
});

it('sin barajar y con cuatro para cada uno, los del 0 acaban todos con el 3', () => {
  const { textos } = hacer(
    motor.iniciar(configuracionDe('a-tu-manera')),
    ...pasos(CLIENTES),
    ...Array.from({ length: 3 }, (): Accion => ({ tipo: 'apaga' })),
  );
  expect(textos.at(-1)).toBe(
    'Se apaga el 2. Sus 7 clientes reparten lo mismo entre los que les quedan. El que más recibe es el 3, 4,2 veces lo normal.',
  );
});

it('al azar, unos tienen siete y otros, uno', () => {
  const { estado, textos } = hacer(motor.iniciar(configuracionDe('al-azar')), ...pasos(CLIENTES));
  const tienen = lasCargas(estado).map((suyos) => suyos.length);
  expect([Math.min(...tienen), Math.max(...tienen)]).toEqual([1, 7]);
  expect(textos[0]).toMatch(
    /^El cliente 0 baraja la lista y se queda con los primeros, el \d+, el \d+ y el \d+\.$/u,
  );
});

it('no se apaga nada hasta que han llegado todos, y se pueden volver a encender', () => {
  const nuevo = motor.iniciar(configuracionDe('al-azar'));
  expect(hacer(nuevo, { tipo: 'apaga' }).textos).toEqual(['Aquí eso no cambia nada.']);
  const { estado } = hacer(
    nuevo,
    ...pasos(CLIENTES),
    { tipo: 'apaga' },
    { tipo: 'apaga' },
    { tipo: 'enciende' },
  );
  expect(estado.apagados).toBe(0);
  expect(motor.siguiente(estado)).toBeNull();
});

it.each(
  CUANTOS.flatMap((cuantos) => (['azar', 'rondas', 'orden'] as const).map((manera) => ({ cuantos, manera }))),
)('las barras caben con $cuantos cada uno, $manera', ({ cuantos, manera }) => {
  for (let apagados = 0; apagados <= SE_APAGAN; apagados += 1) {
    const estado: Estado = { manera, cuantos, apagan: 0, llegados: CLIENTES, apagados };
    expect(elQueMas(estado).carga).toBeLessThanOrEqual(COMO_MUCHO[cuantos] + 1e-9);
  }
});
