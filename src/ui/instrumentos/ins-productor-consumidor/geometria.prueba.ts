import { expect, test } from 'vitest';
import { mesaDelProductor } from '#dominio/instrumentos/ins-productor-consumidor/instrumento.ts';
import type { Accion, Configuracion } from '#dominio/instrumentos/ins-productor-consumidor/motor.ts';
import { ANCHO, caboDe, cajaEn, eslabonesDe, HOJA, INICIO, listasDe, varillasDe } from './geometria.ts';

const { motor, escenarios } = mesaDelProductor;
const [ronda] = escenarios;

const traspasar = (configuracion: Configuracion, acciones: readonly Accion[]) =>
  acciones.reduce((estado, accion) => motor.reducir(estado, accion).estado, motor.iniciar(configuracion));

const PIDE_Y_LIBERA: readonly Accion[] = [
  { tipo: 'pedir', hilo: 1, cuantos: 4 },
  { tipo: 'liberar-todos', hilo: 2 },
];

test('la caja está en el lado de quien reparte sus huecos, y la de nadie, en medio', () => {
  expect(cajaEn(1)).toBe(INICIO);
  expect(cajaEn('global')).toBeCloseTo((cajaEn(1) + cajaEn(2)) / 2);
  const [, otra = 0] = HOJA.orillas.derecha;
  expect(cajaEn(2) + 4).toBeLessThan(HOJA.orillas.derecha[0] ?? 0);
  expect(otra).toBeLessThan(ANCHO);
});

test('hay una varilla por cada trozo que se llega a pedir', () => {
  expect(ronda).toBeDefined();
  if (ronda === undefined) return;
  expect(varillasDe(ronda.configuracion, 1)).toBe(6);
  expect(varillasDe({ ...ronda.configuracion, reparto: 'a-su-dueno' }, 1)).toBe(1);
  expect(varillasDe({ reparto: 'hoard', guion: [] }, 4)).toBe(4);
});

test('el hilo del que libera entra por el último bloque y cruza la caja del otro', () => {
  const estado = traspasar({ reparto: 'se-lo-queda', guion: [] }, [...PIDE_Y_LIBERA, ...PIDE_Y_LIBERA]);
  const suya = listasDe(estado).find(({ id }) => id === 'lista-2');
  expect(suya).toBeDefined();
  if (suya === undefined) return;
  const cadena = eslabonesDe(estado, suya, { fila: -1, x: ANCHO });
  expect(cadena.map(({ de, a }) => `${de} ${a}`)).toEqual([
    'lista-2 bloque-2-4',
    'bloque-2-4 bloque-2-3',
    'bloque-2-3 bloque-2-2',
    'bloque-2-2 bloque-2-1',
    'bloque-2-1 bloque-1-4',
    'bloque-1-4 bloque-1-3',
    'bloque-1-3 bloque-1-2',
    'bloque-1-2 bloque-1-1',
  ]);
  expect(cadena.map(({ alLado }) => alLado)).toEqual([false, true, true, true, false, true, true, true]);
  expect(caboDe(estado, { trozo: 2, lugar: 3 })).toEqual({ fila: 1, x: INICIO + 3.5 });
  // El que llega de la cabeza y el que sube a la caja de encima se cruzan en el mismo blanco, y no se tocan.
  const [llega, , , , sube] = cadena;
  expect(llega?.hacia.x).toBeGreaterThan(INICIO + 3.5);
  expect(sube?.hacia.x).toBeLessThan(INICIO + 3.5);
});

test('con Hoard no hay listas, y con buzones hay cuatro', () => {
  const vacio = (reparto: Configuracion['reparto']) => motor.iniciar({ reparto, guion: [] });
  expect(listasDe(vacio('hoard'))).toEqual([]);
  expect(listasDe(vacio('a-su-dueno')).map(({ id }) => id)).toEqual([
    'lista-1',
    'buzon-1',
    'lista-2',
    'buzon-2',
  ]);
});
