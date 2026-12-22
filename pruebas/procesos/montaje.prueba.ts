/** Lo que se levanta del papel en «El proceso hola, un instante antes de fork». */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-anatomia-de-un-proceso/lamina.ts';
import { INICIAL, montaje } from '#contenido/laminas/lam-anatomia-de-un-proceso/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-anatomia-de-un-proceso/montaje.ts';

const pasosDe = (recorrido: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, paso) => ({ recorrido, paso }));
const ESTADOS: readonly Estado[] = [INICIAL, ...lamina.recorridos.flatMap(({ id }) => pasosDe(id))];

const solido = (estado: Estado, id: string) => montaje(estado).solidos.find((uno) => uno.id === id);
const escrito = (estado: Estado, id: string): readonly string[] =>
  (solido(estado, id)?.impresos ?? []).map(({ texto }) => texto);

describe.each(ESTADOS)('el montaje con %j', (estado) => {
  const { solidos } = montaje(estado);

  it('no repite ningún sólido', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('levanta todas las piezas de la lámina y ninguna otra', () => {
    const levantadas = new Set(solidos.map(({ pieza }) => pieza));
    expect([...levantadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('ilumina la pieza de la que se está hablando, y la palabra', () => {
    const { recorrido, paso } = estado;
    const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
    const pieza = paso === null ? undefined : pasos[paso]?.pieza;
    const encendidas = new Set(
      solidos.filter(({ luz, material }) => luz === 1 && material !== 'dato').map((uno) => uno.pieza),
    );
    expect([...encendidas]).toEqual(pieza === undefined ? [] : [pieza]);
  });

  it('lo del núcleo está debajo del cristal, menos lo que se ha copiado', () => {
    const cristal = solidos.find(({ id }) => id === 'cristal');
    const debajo = solidos.filter(
      ({ id, pieza }) => pieza?.startsWith('ficha') === true && !id.includes('copia'),
    );
    for (const { en } of debajo) expect(en[1]).toBeLessThan(cristal?.en[1] ?? 0);
  });
});

describe('el viaje de la palabra', () => {
  const viaje = pasosDe('el-viaje-de-la-palabra');

  it('va pasando por las piezas de las que se habla', () => {
    expect(viaje.map((estado) => solido(estado, 'palabra')?.pieza)).toEqual([
      'memoria/instrucciones',
      'memoria/biblioteca',
      'memoria/monton/bufer',
      'ficha/descriptores/1',
      'archivo-abierto/posicion',
      'archivo',
    ]);
  });

  it('cruza al núcleo cuando termina el programa, y la posición pasa de 0 a 5', () => {
    const alturas = viaje.map((estado) => solido(estado, 'palabra')?.en[1] ?? 0);
    expect(alturas.map((altura) => altura > 5)).toEqual([true, true, true, false, false, false]);
    expect(viaje.map((estado) => escrito(estado, 'posicion')[0])).toEqual(['0', '0', '0', '0', '5', '5']);
    expect(viaje.map((estado) => escrito(estado, 'archivo').length)).toEqual([0, 0, 0, 0, 0, 1]);
  });
});

describe('fork', () => {
  const pasos = pasosDe('lo-que-copia-fork');
  const copias = (estado: Estado): readonly string[] =>
    montaje(estado)
      .solidos.map(({ id }) => id)
      .filter((id) => id.includes('copia'));

  it('va copiando una cosa detrás de otra, y el archivo abierto no', () => {
    expect(pasos.map((estado) => copias(estado).length)).toEqual([1, 2, 4, 6, 6, 5]);
    expect(
      montaje(pasos[4] ?? INICIAL).solidos.filter(({ pieza }) => pieza === 'archivo-abierto'),
    ).toHaveLength(1);
  });

  it('los dos descriptores llevan a la misma ficha', () => {
    const [suyo, copia] = ['hilo-del-1', 'hilo-de-la-copia'].map((id) => solido(pasos[3] ?? INICIAL, id));
    expect(suyo?.forma === 'hilo' && copia?.forma === 'hilo' ? suyo.hasta : 'no es un hilo').toEqual(
      copia?.forma === 'hilo' ? copia.hasta : undefined,
    );
  });

  it('acaban los dos y quedan dos líneas', () => {
    expect(escrito(pasos[5] ?? INICIAL, 'archivo')).toEqual(['hola', 'hola']);
    expect(escrito(pasos[5] ?? INICIAL, 'posicion')).toEqual(['10']);
    expect(solido(pasos[5] ?? INICIAL, 'palabra')).toBeUndefined();
  });
});

describe('exec', () => {
  const pasos = pasosDe('lo-que-tira-exec');

  it('cambia el programa, pierde la palabra y olvida los manejadores, y deja el número', () => {
    expect(pasos.map((estado) => escrito(estado, 'instrucciones')[0])).toEqual(Array(5).fill('otro'));
    expect(pasos.map((estado) => solido(estado, 'palabra') !== undefined)).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(pasos.map((estado) => escrito(estado, 'ficha-senales')[0])).toEqual([
      'SIG',
      'SIG',
      'nada',
      'nada',
      'nada',
    ]);
    expect(pasos.map((estado) => escrito(estado, 'ficha-numero')[0])).toEqual(Array(5).fill('PID'));
  });
});
