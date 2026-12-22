/** Lo que se levanta del papel en «Tres colas, una encima de otra, y un solo procesador». */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-colas-de-mlfq/lamina.ts';
import { INICIAL, montaje } from '#contenido/laminas/lam-colas-de-mlfq/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-colas-de-mlfq/montaje.ts';

const ESTADOS: readonly Estado[] = [
  INICIAL,
  ...lamina.recorridos.flatMap(({ id, pasos }) => pasos.map((_, paso): Estado => ({ recorrido: id, paso }))),
];
const solido = (estado: Estado, id: string) => montaje(estado).solidos.find((uno) => uno.id === id);

const NOMBRE_POR_ALTURA = new Map([
  [8.8, 'alta'],
  [4.8, 'media'],
  [0.8, 'baja'],
  [1.4, 'corre'],
  [3, 'disco'],
  [0, 'fuera'],
]);
const donde = (estado: Estado, quien: string): string =>
  NOMBRE_POR_ALTURA.get(Number(solido(estado, `trabajo-${quien}`)?.en[1].toFixed(1))) ?? '?';
const historia = (recorrido: string, quien: string): readonly string[] =>
  (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, paso) =>
    donde({ recorrido, paso }, quien),
  );

describe.each(ESTADOS)('el montaje con %j', (estado) => {
  const { solidos } = montaje(estado);

  it('no repite ningún sólido', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('levanta todas las piezas de la lámina y ninguna otra', () => {
    const levantadas = new Set(solidos.map(({ pieza }) => pieza));
    expect([...levantadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('ilumina la pieza de la que se está hablando', () => {
    const { recorrido, paso } = estado;
    const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
    const pieza = paso === null ? undefined : pasos[paso]?.pieza;
    const encendidas = new Set(solidos.filter(({ luz }) => luz === 1).map((uno) => uno.pieza));
    expect([...encendidas]).toEqual(pieza === undefined ? [] : [pieza]);
  });

  it('en el procesador no hay más de uno', () => {
    expect(['a', 'b', 'c'].filter((quien) => donde(estado, quien) === 'corre').length).toBeLessThanOrEqual(1);
  });
});

describe('lo que hace cada trabajo', () => {
  it('el largo baja los tres escalones', () => {
    expect(historia('uno-largo-baja', 'a')).toEqual(['alta', 'corre', 'corre', 'media', 'baja']);
  });

  it('el corto entra, corre y se va', () => {
    expect(historia('uno-corto-adelanta', 'b')).toEqual(['fuera', 'alta', 'corre', 'fuera', 'fuera']);
    expect(historia('uno-corto-adelanta', 'a')).toEqual(['corre', 'corre', 'baja', 'baja', 'corre']);
  });

  it('el tramposo se duerme con la cuenta casi llena, y le sigue contando', () => {
    expect(historia('uno-hace-trampa', 'c')).toEqual(['corre', 'disco', 'alta', 'corre', 'media']);
    const cuenta = [0, 1, 2, 3, 4].map((paso) => {
      const tubo = solido({ recorrido: 'uno-hace-trampa', paso }, 'trabajo-c-gastado');
      return tubo?.forma === 'vaso' ? tubo.lleno : undefined;
    });
    expect(cuenta).toEqual([0.9, 0.9, 0.9, 1, 0]);
  });

  it('el impulso los sube a todos cuando el reloj completa la vuelta', () => {
    expect(historia('suben-todos', 'a')).toEqual(['baja', 'baja', 'alta', 'corre']);
    const [antes, cumplido] = [0, 1].map((paso) =>
      solido({ recorrido: 'suben-todos', paso }, 'aguja-del-reloj'),
    );
    expect(antes?.en[0]).toBeLessThan(cumplido?.en[0] ?? 0);
    expect(cumplido?.en[0]).toBeCloseTo(-22);
    expect(cumplido?.en[2]).toBeCloseTo(-9.6);
  });
});
