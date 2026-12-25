/** Lo que ocupa cada celda, contra lo que imprime `tamanos.rs`, y lo que se ve al ir pidiendo lo de dentro. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-familia-de-celdas/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-familia-de-celdas/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-familia-de-celdas/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const PIEZAS = ['cell', 'oncecell', 'refcell', 'mutex', 'unsafecell'] as const;
type Pieza = (typeof PIEZAS)[number];
const en = (pieza: Pieza): Estado => estadoDelPaso('quien-comprueba', PIEZAS.indexOf(pieza));
const los = (empieza: string, estado: Estado): readonly Solido[] =>
  montaje(estado).solidos.filter(({ id }) => id.startsWith(empieza));
const textos = (empieza: string, estado: Estado): readonly string[] =>
  los(empieza, estado).flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));

/** «Mutex     12», de lo que imprime el programa. */
const TAMANOS = [
  ...readFileSync('ejemplos/mutabilidad-interior/hilos/resultados.json', 'utf8')
    .replaceAll('\\n', '\n')
    .matchAll(/^(\w+) +(\d+)$/gmu),
].map(([, tipo = '', bytes]) => ({ tipo, bytes: Number(bytes) }));

describe('en el papel', () => {
  it('cada celda tiene un cuadro por cada 4 bytes de los que ocupa', () => {
    const celdas = TAMANOS.filter(({ tipo }) => tipo !== 'u32');
    expect(celdas).toHaveLength(7);
    for (const { tipo, bytes } of celdas) {
      const id = tipo === 'AtomicU32' ? 'atomico' : tipo.toLowerCase();
      expect(textos(`${id}/nombre`, REPOSO), tipo).toEqual([tipo]);
      expect(los(`${id}/cuadro`, REPOSO), tipo).toHaveLength(bytes / 4);
    }
  });

  it('en todas hay un cuadro, y solo uno, que es de la base', () => {
    const valores = montaje(REPOSO).solidos.filter(
      ({ id, pieza }) => id.includes('/cuadro') && pieza === 'unsafecell',
    );
    expect(valores).toHaveLength(7);
    expect(new Set(valores.map(({ id }) => id.split('/')[0])).size).toBe(7);
  });

  it('un cuadro suelto dice cuánto ocupa, y es igual que los de las celdas', () => {
    const medidas = (empieza: string) =>
      los(empieza, REPOSO).map((solido) => ('mide' in solido ? solido.mide : undefined));
    const suelto = medidas('escala/cuadro');
    expect(suelto).toHaveLength(1);
    expect(suelto[0]).toBeDefined();
    for (const cuadro of medidas('refcell/cuadro')) expect(cuadro).toEqual(suelto[0]);
    expect(textos('escala', REPOSO)).toEqual(['4 bytes']);
  });
});

describe('paso a paso', () => {
  it('en `Cell` entra un valor y sale el que había', () => {
    expect(textos('cell/cuadro', REPOSO)).toEqual(['7']);
    expect(textos('cell/cuadro', en('cell'))).toEqual(['8']);
    expect(textos('cell/sale', en('cell'))).toEqual(['7']);
  });

  it('en `RefCell` hay dos leyendo, y quien quiere escribir se queda fuera', () => {
    expect(textos('refcell/presta', en('refcell'))).toEqual(['&', '&']);
    expect(textos('refcell/pide', en('refcell'))).toEqual(['&mut']);
    expect(textos('refcell/pide', REPOSO)).toEqual([]);
    // Fuera también espera el hilo de `Mutex`, y no se pone delante.
    const [pide] = los('refcell/pide', en('refcell'));
    const [espera] = los('mutex/hilo-espera', en('refcell'));
    expect((espera?.en[0] ?? 0) - (pide?.en[0] ?? 0)).toBeGreaterThan(3);
  });

  it('en `Mutex` hay un hilo dentro y otro que espera fuera, delante de la celda', () => {
    const [dentro] = los('mutex/hilo-dentro', en('mutex'));
    const [espera] = los('mutex/hilo-espera', en('mutex'));
    const [celda] = los('varios-hilos', en('mutex'));
    expect(dentro?.en[1]).toBeGreaterThan(celda?.en[1] ?? NaN);
    expect(espera?.en[1]).toBe(celda?.en[1]);
    expect(espera?.en[2]).toBeGreaterThan(dentro?.en[2] ?? NaN);
  });

  it('al llegar a la base, se levanta todo lo que comprueba y los valores no se mueven', () => {
    for (const estado of [en('mutex'), en('unsafecell')])
      expect(los('refcell/presta', estado)).toHaveLength(2);
    const alto = (id: string, estado: Estado): number => los(id, estado)[0]?.en[1] ?? NaN;
    expect(alto('refcell/presta', en('unsafecell'))).toBeGreaterThan(alto('refcell/presta', REPOSO) + 1);
    const valores = (estado: Estado) =>
      montaje(estado).solidos.flatMap(({ id, pieza, en: donde }) =>
        id.includes('/cuadro') && pieza === 'unsafecell' ? [{ id, donde }] : [],
      );
    expect(valores(en('unsafecell'))).toEqual(valores(REPOSO));
  });

  it('en cada paso se enciende la pieza de la que se habla', () => {
    const encendidas = lamina.recorridos[0]?.pasos.map(({ pieza }) => {
      const suya = PIEZAS.find((una) => una === pieza) ?? 'cell';
      const suyas = montaje(en(suya)).solidos.filter(({ luz = 0 }) => luz > 0.6);
      return [...new Set(suyas.map((solido) => solido.pieza))];
    });
    expect(encendidas).toEqual(PIEZAS.map((pieza) => [pieza]));
  });
});
