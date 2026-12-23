import { describe, expect, it } from 'vitest';
import { mesaDelContador } from '#dominio/instrumentos/ins-contador-de-pasos/instrumento.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-contador-de-pasos/motor.ts';
import { acciones, filasDe, listaDeMuestra } from './geometria.ts';
import { viajes } from './viajes.ts';

const { motor, escenarios } = mesaDelContador;

function lasDos(escena: string): readonly [Configuracion, Configuracion] {
  const buscada = escenarios.find(({ id }) => id === escena);
  if (buscada?.comparar === undefined) throw new Error(`No hay dos historias en «${escena}»`);
  return [buscada.configuracion, buscada.comparar.configuracion];
}

const PROBAR: Accion = { tipo: 'probar' };

function trasProbar(configuracion: Configuracion, veces: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < veces; i += 1) ({ estado } = motor.reducir(estado, PROBAR));
  return estado;
}

const [insercion, mezcla] = lasDos('insercion-contra-mezcla');

describe('las barras de la tabla', () => {
  it('sin filas no hay barras', () => {
    expect(filasDe(motor.iniciar(insercion), 'insercion-contra-mezcla')).toEqual([]);
  });

  it('las dos historias se miden con la misma regla: la mayor cuenta de las dos', () => {
    const unas = filasDe(trasProbar(insercion, 5), 'insercion-contra-mezcla');
    const otras = filasDe(trasProbar(mezcla, 5), 'insercion-contra-mezcla');
    const mayor = unas.at(-1)?.pasos ?? 0;
    expect(unas.at(-1)?.parte).toBe(1);
    for (const { pasos, parte } of [...unas, ...otras]) expect(parte).toBeCloseTo(pasos / mayor, 12);
    expect(otras.at(-1)?.parte).toBeLessThan(0.05);
  });

  it('en una escena que no está en el libro, la mayor cuenta es la suya', () => {
    expect(filasDe(trasProbar(mezcla, 3), 'otra').at(-1)?.parte).toBe(1);
  });

  it('cada fila dice cuántas veces es la de encima, y la primera no dice nada', () => {
    const [primera, segunda] = filasDe(trasProbar(insercion, 2), 'insercion-contra-mezcla');
    expect(primera?.salto).toBeNull();
    expect(segunda?.id).toBe('tabla/250');
    expect(segunda?.salto?.veces).toBeCloseTo((segunda?.pasos ?? 0) / (primera?.pasos ?? 1), 12);
    expect(segunda?.salto?.escrito).toBe('4,02');
  });
});

describe('la lista que se dibuja al lado', () => {
  it('tiene los mismos números en cualquier orden, y ninguno se sale', () => {
    const enOrden = Array.from({ length: 24 }, (_, i) => (i + 1) / 24);
    expect(listaDeMuestra({ ...insercion, entrada: 'en-orden' })).toEqual(enOrden);
    expect(listaDeMuestra({ ...insercion, entrada: 'al-reves' })).toEqual(enOrden.toReversed());
    const alAzar = listaDeMuestra({ ...insercion, entrada: 'al-azar' }) ?? [];
    expect(alAzar).not.toEqual(enOrden);
    expect(alAzar.toSorted((una, otra) => una - otra)).toEqual(enOrden);
  });

  it('para buscar va siempre en orden, y Fibonacci no tiene lista', () => {
    const [deUnoEnUno] = lasDos('buscar-doblando');
    const lista = listaDeMuestra({ ...deUnoEnUno, entrada: 'al-reves' }) ?? [];
    expect(lista).toEqual(lista.toSorted((una, otra) => una - otra));
    for (const configuracion of lasDos('fib-uno-a-uno')) expect(listaDeMuestra(configuracion)).toBeNull();
  });
});

describe('los tamaños que se ofrecen', () => {
  it('uno entre los dos últimos y el mayor de la escena', () => {
    expect(acciones(trasProbar(insercion, 2))).toEqual([
      { tipo: 'probar-con', n: 187 },
      { tipo: 'probar-con', n: insercion.hasta },
    ]);
  });

  it('ninguno que ya esté en la tabla ni que no quepa', () => {
    const [porDefinicion] = lasDos('fib-uno-a-uno');
    const llena = trasProbar(porDefinicion, 60);
    expect(motor.siguiente(llena)).toBeNull();
    expect(acciones(llena)).toEqual([]);
  });
});

describe('lo que viaja', () => {
  it('los datos entran en el algoritmo y la cuenta baja a su fila', () => {
    const { sucesos } = motor.reducir(motor.iniciar(insercion), PROBAR);
    expect(viajes({ sucesos })).toEqual([
      { desde: 'entrada', hacia: 'algoritmo', que: 'n = 125', tramo: [0, 0.4] },
      { desde: 'algoritmo', hacia: 'tabla/125', que: '3961 comparaciones', tramo: [0.4, 1] },
    ]);
  });

  it('nada, si ese tamaño ya estaba', () => {
    const { sucesos } = motor.reducir(trasProbar(insercion, 1), { tipo: 'probar-con', n: 125 });
    expect(viajes({ sucesos })).toEqual([]);
  });
});
