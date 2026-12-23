/** Los circuitos de la v1k, con la salida de vuelta en la entrada, puestos en la mesa: se dibujan y recuerdan. */
import { describe, expect, it } from 'vitest';
import { BIBLIOTECA, tablero } from '#dominio/circuitos/biblioteca.ts';
import type { Tablero } from '#dominio/circuitos/red.ts';
import { mesaDePuertas } from '#dominio/instrumentos/ins-mesa-de-puertas/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-mesa-de-puertas/tipos.ts';
import { componer } from './geometria.ts';
import { bitEn, mirar, nodoEn } from './mirada.ts';

const CRUZADAS = ['q arriba/s abajo/a', 'q-barra abajo/s arriba/b'];
const sr = tablero('pone quita → q q-barra', { arriba: ['nand', 2, 1], abajo: ['nand', 2, 3] }, [
  'pone arriba/a',
  'quita abajo/b',
  ...CRUZADAS,
]);
const latch = tablero(
  'dato permiso → q q-barra',
  { pone: ['nand', 2, 1], quita: ['nand', 2, 3], arriba: ['nand', 4, 1], abajo: ['nand', 4, 3] },
  ['dato pone/a', 'permiso pone/b quita/b', 'pone/s quita/a arriba/a', 'quita/s abajo/b', ...CRUZADAS],
);

const { motor } = mesaDePuertas;
type Entradas = Readonly<Record<string, 0 | 1>>;

const montar = (circuito: Tablero, entradas: Entradas): Estado =>
  motor.reducir(
    motor.iniciar({ tablero: circuito, cajas: [], entradas, averias: {}, guion: [], filas: [] }),
    { tipo: 'asienta' },
  ).estado;

const poner = (estado: Estado, entrada: string, bit: 0 | 1): Estado =>
  motor.reducir(motor.reducir(estado, { tipo: 'entrada', entrada, mv: bit * 3300 }).estado, {
    tipo: 'asienta',
  }).estado;

function leer(estado: Estado): readonly (0 | 1 | null)[] {
  const mirada = mirar(estado, null);
  return ['q', 'q-barra'].map((salida) => bitEn(mirada, nodoEn(mirada, '', salida)));
}

it.each([
  ['las dos NAND cruzadas', sr],
  ['el latch', latch],
])('%s caben sin forzar ningún cable', (_, circuito) => {
  const { ramales } = componer(circuito, BIBLIOTECA, { bordes: 'mandos' });
  expect(ramales.filter(({ aLaFuerza }) => aLaFuerza)).toEqual([]);
});

describe('en la mesa', () => {
  it('las dos NAND cruzadas recuerdan cuál de sus mandos bajó el último', () => {
    let estado = montar(sr, { pone: 0, quita: 1 });
    expect(leer(estado)).toEqual([1, 0]);
    estado = poner(estado, 'pone', 1);
    expect(leer(estado)).toEqual([1, 0]);
    estado = poner(estado, 'quita', 0);
    expect(leer(estado)).toEqual([0, 1]);
    estado = poner(estado, 'quita', 1);
    expect(leer(estado)).toEqual([0, 1]);
  });

  it('el latch copia el dato con el permiso a 1 y lo guarda con el permiso a 0', () => {
    let estado = montar(latch, { dato: 1, permiso: 1 });
    expect(leer(estado)).toEqual([1, 0]);
    estado = poner(poner(estado, 'permiso', 0), 'dato', 0);
    expect(leer(estado)).toEqual([1, 0]);
    estado = poner(estado, 'permiso', 1);
    expect(leer(estado)).toEqual([0, 1]);
  });
});
