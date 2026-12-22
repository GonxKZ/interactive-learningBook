/** Lo que se levanta del papel en «El programa `cuenta`, a mitad de dos sumas». */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-un-proceso-con-tres-hilos/lamina.ts';
import { INICIAL, montaje } from '#contenido/laminas/lam-un-proceso-con-tres-hilos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-un-proceso-con-tres-hilos/montaje.ts';

const ESTADOS: readonly Estado[] = [
  INICIAL,
  ...lamina.recorridos.flatMap(({ id, pasos }) => pasos.map((_, paso): Estado => ({ recorrido: id, paso }))),
];

const solido = (estado: Estado, id: string) => montaje(estado).solidos.find((uno) => uno.id === id);
const escrito = (estado: Estado, id: string): string | undefined => solido(estado, id)?.impresos?.[0]?.texto;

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
});

describe('una suma que se pierde', () => {
  const pasos = [0, 1, 2, 3, 4, 5].map((paso): Estado => ({ recorrido: 'una-suma-perdida', paso }));

  it('los dos leen un 41, guardan un 42 y el contador sube una vez', () => {
    expect(
      pasos.map((estado) => ['contador', 'eax-a', 'eax-b'].map((id) => escrito(estado, id)).join(' ')),
    ).toEqual(['41 eax eax', '41 41 eax', '41 41 41', '42 42 41', '42 42 42', '42 42 42']);
  });

  it('lo leído sale de encima del contador y llega al registro', () => {
    const [antes, despues] = pasos.map((estado) => solido(estado, 'leido-a'));
    expect(antes?.pieza).toBe('memoria/contador');
    expect(despues?.pieza).toBe('procesador-1/eax');
    expect(antes?.en[2]).toBeLessThan(5);
    expect(despues?.en[2]).toBeGreaterThan(10);
  });
});

describe('cuando A deja el procesador', () => {
  const enElPaso = (paso: number): Estado => ({ recorrido: 'si-a-deja-el-procesador', paso });
  const delante = (estado: Estado, id: string): boolean => (solido(estado, id)?.en[2] ?? 0) > 0;

  it('sus registros se van a su ficha y después llegan los de main', () => {
    const quien = ['eax-a', 'siguiente-a', 'pila-a', 'registros-de-main'];
    expect(quien.map((id) => delante(INICIAL, id))).toEqual([true, true, true, false]);
    expect(quien.map((id) => delante(enElPaso(0), id))).toEqual([false, false, false, false]);
    expect(quien.map((id) => delante(enElPaso(1), id))).toEqual([false, false, false, true]);
  });

  it('en la memoria no se mueve nada', () => {
    const memoria = (estado: Estado) =>
      montaje(estado)
        .solidos.filter(({ pieza, id }) => pieza?.startsWith('memoria') === true && !id.startsWith('leido'))
        .map(({ id, en }) => ({ id, en }));
    expect(memoria(enElPaso(4))).toEqual(memoria(INICIAL));
  });
});
