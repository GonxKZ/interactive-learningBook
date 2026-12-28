import { describe, expect, it } from 'vitest';
import { comparado, mesaDePatrones } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor } = mesaDePatrones;
const SIGUE: Accion = { tipo: 'sigue' };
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
const veces = (cuantas: number): readonly Accion[] => Array.from({ length: cuantas }, () => SIGUE);
const valor = (estado: Estado, id: string) => motor.examinar(estado, id)?.valor;

describe('ordenar con cuatro hilos', () => {
  const { estado, textos } = hacer({ patron: 'mitades', hilos: 4 }, ...veces(9));

  it('trabajan los cuatro al principio y uno al final', () => {
    expect(textos).toEqual([
      'Siguen 4 hilos con lo suyo.',
      'Siguen 4 hilos con lo suyo.',
      'Se acaban 4 trabajos.',
      'Siguen 2 hilos con lo suyo. Hay 2 hilos parados, porque lo que queda espera a otros.',
      'Se acaban 2 trabajos. Hay 2 hilos parados, porque lo que queda espera a otros.',
      'Sigue un hilo con lo suyo. Hay 3 hilos parados, porque ya no queda nada por empezar.',
      'Sigue un hilo con lo suyo. Hay 3 hilos parados, porque ya no queda nada por empezar.',
      'Sigue un hilo con lo suyo. Hay 3 hilos parados, porque ya no queda nada por empezar.',
      'Se acaba de mezclar las dos mitades. Acaba en 9, y uno solo tardaría 20.',
    ]);
    expect(motor.siguiente(estado)).toBeNull();
  });
  it('acaba tan pronto como deja la cadena más larga', () => {
    expect([valor(estado, 'tiempo'), valor(estado, 'cadena')]).toEqual(['acaba en 9', '9 momentos']);
  });
});

it('un trabajo espera, se puede hacer, está en marcha y acaba', () => {
  const van = [0, 3, 4, 5].map((n) =>
    valor(hacer({ patron: 'mitades', hilos: 4 }, ...veces(n)).estado, 'trabajo/mezclar-1'),
  );
  expect(van).toEqual(['espera a otros', 'ya se puede hacer', 'en marcha', 'acabado']);
});

it('por eventos, un trabajo no está hasta que algo lo pone en marcha', () => {
  const tras = (n: number) => hacer({ patron: 'eventos', hilos: 2 }, ...veces(n)).estado;
  expect(motor.examinar(tras(1), 'trabajo/avisar')).toBeNull();
  expect(valor(tras(1), 'trabajos')).toBe('0 de 2 trabajos hechos');
  expect(valor(tras(1), 'cadena')).toBe('aún no se sabe');
  expect(valor(tras(2), 'trabajo/avisar')).toBe('ya se puede hacer');
  expect(valor(tras(2), 'trabajos')).toBe('1 de 4 trabajos hechos');
  expect(valor(tras(10), 'cadena')).toBe('9 momentos');
});

it('al cambiar los hilos se empieza otra vez, y nunca son menos de uno ni más de ocho', () => {
  const { estado, textos } = hacer({ patron: 'tareas', hilos: 2 }, SIGUE, { tipo: 'hilos', hilos: 3 });
  expect(estado).toEqual({ patron: 'tareas', hilos: 3, momento: 0 });
  expect(textos.at(-1)).toBe('Lo mismo con 3 hilos. Se empieza otra vez.');
  expect(hacer({ patron: 'tareas', hilos: 1 }, { tipo: 'hilos', hilos: 0 }).estado.hilos).toBe(1);
  expect(hacer({ patron: 'tareas', hilos: 8 }, { tipo: 'hilos', hilos: 9 }).estado.hilos).toBe(8);
});

it('dice cuántas veces antes acaban, o si acaban después', () => {
  expect(comparado({ patron: 'mitades', hilos: 4 })).toBe('2,2 veces antes que uno solo');
  expect(comparado({ patron: 'tareas', hilos: 8 })).toBe('8 veces antes que uno solo');
  expect(comparado({ patron: 'tareas', hilos: 1 })).toBe('a la vez que uno solo');
  expect(comparado({ patron: 'saltos', hilos: 2 })).toBe('después que uno solo');
});
