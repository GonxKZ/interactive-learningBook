/** Las regiones de `lam-pila-de-regiones`: las del ML Kit se van enteras, y las de Rust son líneas de un programa. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-pila-de-regiones/lamina.ts';
import { estadoDelPaso, LINEAS, montaje, REPOSO } from '#contenido/laminas/lam-pila-de-regiones/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-pila-de-regiones/montaje.ts';
import type { V3 } from '#dominio/montaje/montaje.ts';

const PIEZAS = ['inferencia', 'region', 'cima', 'duena', 'nombre'];
const enElPaso = (pieza: string): Estado => estadoDelPaso('quien-decide', PIEZAS.indexOf(pieza));
const solidosDe = (estado: Estado) => montaje(estado).solidos;
/** Lo que se lee, en orden, en los sólidos cuyo nombre empieza así. */
const textos = (estado: Estado, empieza = ''): readonly string[] =>
  solidosDe(estado).flatMap(({ id, impresos = [] }) =>
    id.startsWith(empieza) ? impresos.map(({ texto }) => texto) : [],
  );
const sitio = (id: string, estado: Estado): V3 | undefined =>
  solidosDe(estado).find((solido) => solido.id === id)?.en;
/** De dónde a dónde llega algo a lo ancho. */
const extremos = (id: string, estado: Estado = REPOSO): readonly [desde: number, hasta: number] => {
  const solido = solidosDe(estado).find((uno) => uno.id === id);
  if (solido === undefined || !('mide' in solido)) throw new RangeError(`No hay ningún «${id}»`);
  return [solido.en[0] - solido.mide[0] / 2, solido.en[0] + solido.mide[0] / 2];
};

describe('las líneas del programa', () => {
  const programa = readFileSync('ejemplos/lifetimes/firmas/larga-fuera.rs', 'utf8').split('\n');
  const linea = (trozo: string, desde = 0): number =>
    programa.findIndex((texto, i) => i >= desde && texto.includes(trozo)) + 1;

  it('cada dueña va desde su `let` hasta el final de su bloque', () => {
    expect(LINEAS.una).toEqual([linea('let una'), programa.lastIndexOf('}') + 1]);
    expect(LINEAS.otra).toEqual([linea('let otra'), linea('    }', linea('let otra'))]);
  });

  it("`'a` va desde que se presta hasta que se lee el resultado", () => {
    expect(LINEAS.nombre).toEqual([linea('la_larga(&una, &otra)'), linea('println!')]);
  });

  it('los valores son los que lleva cada una', () => {
    for (const cual of ['una', 'otra'])
      expect(textos(REPOSO)).toContain(
        /from\("(\p{L}+)"\)/u.exec(programa[linea(`let ${cual}`) - 1] ?? '')?.[1],
      );
  });
});

describe('en el papel', () => {
  it("`'a` se sale de la vida de `otra`, y no de la de `una`", () => {
    expect(extremos('nombre/sobra')[1]).toBeGreaterThan(extremos('otra')[1]);
    expect(extremos('nombre/sobra')[1]).toBeLessThan(extremos('una')[1]);
    expect(extremos('nombre')[0]).toBeGreaterThan(extremos('otra')[0]);
  });
});

describe('paso a paso', () => {
  it('el par llega a su región cuando se crea, y no antes', () => {
    expect(textos(enElPaso('inferencia'), 'r9')).toEqual(['r9']);
    expect(textos(enElPaso('region'), 'r9')).toEqual(['r9', '7', '9']);
  });

  it('en la cartela la región se abre y se cierra como en el capítulo', () => {
    const programa = solidosDe(REPOSO).find(({ id }) => id === 'programa')?.impresos ?? [];
    expect(programa.map(({ texto }) => texto).join(' ')).toMatch(/^let region r9 in .* end$/u);
  });

  it('la región de arriba se va entera, y las otras no se mueven', () => {
    const [antes, despues] = [enElPaso('region'), enElPaso('cima')];
    const suyos = solidosDe(antes).filter(({ id }) => id.startsWith('r9'));
    const corre = suyos.map(({ id, en }) => sitio(id, despues)?.map((donde, eje) => donde - (en[eje] ?? 0)));
    expect(suyos.length).toBeGreaterThan(3);
    for (const uno of corre)
      uno?.forEach((cuanto, eje) => expect(cuanto).toBeCloseTo(corre[0]?.[eje] ?? NaN, 6));
    expect(corre[0]?.[1]).toBeGreaterThan(1);
    for (const { id, en } of solidosDe(antes).filter(({ id: uno }) => /^r[01]/u.test(uno)))
      expect(sitio(id, despues)).toEqual(en);
  });

  it('en cada paso se enciende la pieza de la que se habla', () => {
    const encendidas = lamina.recorridos[0]?.pasos.map(({ pieza }) => {
      const suyas = solidosDe(enElPaso(pieza)).filter(({ luz = 0 }) => luz > 0.6);
      return [...new Set(suyas.map((solido) => solido.pieza))];
    });
    expect(encendidas).toEqual(PIEZAS.map((pieza) => [pieza]));
  });
});
