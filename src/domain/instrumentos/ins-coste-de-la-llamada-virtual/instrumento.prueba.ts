import { describe, expect, test } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { TODAS } from './apostar.ts';
import type { Clase } from './apostar.ts';
import { apuestaDe, CUANTOS, fallosDe, llamadaVirtual } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';
import { poner } from './ordenes.ts';

const { motor, escenarios } = llamadaVirtual;
probarMesa(llamadaVirtual);

const LLAMAR: Accion = { tipo: 'llamar' };
const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const veces = (cuantas: number): readonly Accion[] => Array.from({ length: cuantas }, () => LLAMAR);
const fallosAlAcabar = (configuracion: Configuracion): number =>
  fallosDe(terminar(motor, motor.iniciar(configuracion)));
/** Una lista puesta a mano. */
const con = (fila: readonly Clase[], apuesta: Configuracion['apuesta']): Estado => ({
  ...motor.iniciar({ orden: 'al-azar', apuesta }),
  fila,
});

describe('la lista', () => {
  test.each(['al-azar', 'juntas', 'por-turno'] as const)(
    '%s, son los mismos objetos: seis de cada clase',
    (orden) => {
      const { fila } = motor.iniciar({ orden, apuesta: 'la-ultima' });
      expect(fila).toHaveLength(CUANTOS);
      for (const clase of TODAS) expect(fila.filter((una) => una === clase)).toHaveLength(6);
    },
  );

  test('por turno, si de una clase quedan menos, se la salta', () => {
    expect(poner('por-turno', [0, 0, 0, 1, 3], 1)).toEqual([0, 1, 3, 0, 0]);
  });
});

describe('apostar por el último', () => {
  test('falla al empezar y en cada cambio', () => {
    const final = terminar(motor, con([0, 0, 1, 1, 0], 'la-ultima'));
    expect(final.llamadas).toEqual([
      { apostaba: null, acierta: false },
      { apostaba: 0, acierta: true },
      { apostaba: 0, acierta: false },
      { apostaba: 1, acierta: true },
      { apostaba: 1, acierta: false },
    ]);
  });

  test('con las clases mezcladas falla 18 de 24; juntas, 4, y por turno, todas', () => {
    const con = (orden: Configuracion['orden']) => fallosAlAcabar({ orden, apuesta: 'la-ultima' });
    expect([con('al-azar'), con('juntas'), con('por-turno')]).toEqual([18, 4, 24]);
  });
});

describe('recordar las parejas', () => {
  test('aprende un turno en cuanto ha visto la vuelta entera', () => {
    const final = terminar(motor, motor.iniciar({ orden: 'por-turno', apuesta: 'por-historia' }));
    expect(final.llamadas.map(({ acierta }) => acierta)).toEqual([
      ...Array.from({ length: 6 }, () => false),
      ...Array.from({ length: CUANTOS - 6 }, () => true),
    ]);
  });

  test('si no hay ningún orden que aprender, no le sirve de nada', () => {
    expect(fallosAlAcabar({ orden: 'al-azar', apuesta: 'por-historia' })).toBe(18);
  });

  test('mientras no ha visto dos, apuesta por el último', () => {
    const inicial = con([2, 2, 2], 'por-historia');
    expect([inicial, dar(inicial, LLAMAR), dar(inicial, LLAMAR, LLAMAR)].map(apuestaDe)).toEqual([
      null,
      2,
      2,
    ]);
  });
});

describe('lo que cambia el lector', () => {
  const inicial = motor.iniciar({ orden: 'juntas', apuesta: 'la-ultima' });

  test('un objeto pasa a la clase siguiente, y después de la última vuelve la primera', () => {
    const estado = dar(inicial, { tipo: 'cambiar', lugar: 0 }, { tipo: 'cambiar', lugar: 23 });
    expect([estado.fila[0], estado.fila[23]]).toEqual([1, 0]);
  });

  test('a los que ya se ha llamado no se les toca', () => {
    const estado = dar(inicial, LLAMAR, LLAMAR);
    const { estado: igual, sucesos } = motor.reducir(estado, { tipo: 'cambiar', lugar: 1 });
    expect(igual).toBe(estado);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'A ese objeto ya se le ha llamado. Cambia uno de los que quedan.',
    ]);
    const barajada = dar(estado, { tipo: 'ordenar', orden: 'al-azar' });
    expect(barajada.fila.slice(0, 2)).toEqual(estado.fila.slice(0, 2));
    expect([...barajada.fila].sort()).toEqual([...estado.fila].sort());
  });

  test('ordenar lo que ya está ordenado se dice', () => {
    const { sucesos } = motor.reducir(inicial, { tipo: 'ordenar', orden: 'juntas' });
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['Ya estaban así.']);
  });
});

test('cuenta por quién apostaba y quién era', () => {
  const estado = dar(con([0, 1, 1], 'la-ultima'), LLAMAR);
  const contar = (antes: Estado): string =>
    motor
      .reducir(antes, LLAMAR)
      .sucesos.map((suceso) => motor.narrar(suceso).texto)
      .join();
  expect(contar(estado)).toBe(
    'El objeto 2 es un `Mitad`, y el procesador había apostado por `Doble::valor`. Tira lo que llevaba adelantado y empieza por donde es.',
  );
  expect(contar(dar(estado, LLAMAR))).toBe(
    'El objeto 3 es un `Mitad`, y es por quien había apostado. Lo que llevaba adelantado vale.',
  );
});

test('las respuestas salen de las historias', () => {
  const final = (configuracion: Configuracion) => ({
    estado: terminar(motor, motor.iniciar(configuracion)),
    terminada: true,
  });
  const respuestas = escenarios.flatMap(({ configuracion, comparar, prediccion }) => {
    if (prediccion === undefined) return [];
    const uno = final(configuracion);
    if (prediccion.segun !== 'las-dos-historias') return [prediccion.opciones[prediccion.correcta([uno])]];
    return comparar === undefined
      ? []
      : [prediccion.opciones[prediccion.correcta([uno, final(comparar.configuracion)])]];
  });
  expect(respuestas).toEqual(['Tres de cada cuatro', 'Uno por clase', 'El que recuerda parejas']);
});
