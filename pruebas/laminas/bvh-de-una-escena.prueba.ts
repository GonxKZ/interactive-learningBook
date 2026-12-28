/** El árbol de la plaza y lo que mira el rayo, contados en la lámina y comparados con lo que imprime el programa del capítulo. */
import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { expect, it } from 'vitest';
import {
  MIRADAS,
  NADIE,
  NODOS,
  PLAZA,
  RAIZ,
  areaDe,
  enElRayo,
  nodo,
  toca,
} from '#contenido/laminas/lam-bvh-de-una-escena/arbol.ts';
import type { Nodo } from '#contenido/laminas/lam-bvh-de-una-escena/arbol.ts';
import lamina from '#contenido/laminas/lam-bvh-de-una-escena/lamina.ts';
import { REPOSO, estadoDelPaso, montaje } from '#contenido/laminas/lam-bvh-de-una-escena/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-bvh-de-una-escena/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const lineas = readFileSync('ejemplos/deteccion-de-colisiones/cajas/resultados.json', 'utf8')
  .split(String.raw`\n`)
  .map((linea) => linea.trim());
const nombreDe = ({ objeto }: Nodo): string => PLAZA[objeto]?.nombre ?? '';
const solido = (estado: Estado, id: string): Solido => {
  const hallado = montaje(estado).solidos.find((uno) => uno.id === id);
  if (hallado === undefined) throw new Error(`Falta ${id}`);
  return hallado;
};
const loQueDice = (estado: Estado, id: string): string =>
  (solido(estado, id).impresos ?? []).map(({ texto }) => texto).join(' ');

it('cada nodo tiene los hijos, el área y la cosa que imprime el programa', () => {
  const suyas = lineas
    .filter((linea) => /^nodo \d+: /u.test(linea))
    // La primera línea de la salida lleva delante el nombre del campo.
    .concat(lineas.flatMap((linea) => /nodo 14: hijos.*/u.exec(linea)?.slice(0, 1) ?? []));
  const mias = NODOS.map((uno) =>
    uno.esHoja
      ? `nodo ${String(uno.numero)}: ${nombreDe(uno)}`
      : `nodo ${String(uno.numero)}: hijos ${uno.hijos.map(String).join(' y ')}, ${String(areaDe(uno.caja))} m2`,
  );
  expect([...new Set(suyas)].toSorted()).toEqual(mias.toSorted());
  const coste = NODOS.filter(({ esHoja }) => !esHoja).reduce((suma, { caja }) => suma + areaDe(caja), 0);
  expect(lineas).toContain(`coste: ${String(coste)} m2`);
});

it('el rayo mira las mismas cajas, en el mismo orden y con el mismo resultado', () => {
  const pasa = (uno: Nodo): string => {
    if (toca(uno.caja) === null) return 'no la toca';
    return uno.esHoja ? nombreDe(uno) : 'la toca, y apila sus hijos';
  };
  expect(lineas.filter((linea) => linea.startsWith('mira '))).toEqual(
    MIRADAS.map((uno) => `mira ${String(uno.numero)}: ${pasa(uno)}`),
  );
  expect(lineas.some((una) => una.startsWith(`cajas miradas: ${String(MIRADAS.length)} de 21`))).toBe(true);
});

test.prop([fc.nat(NODOS.length - 1), fc.double({ min: 0, max: 1, noNaN: true })])(
  'un punto del rayo está dentro de una caja solo entre su entrada y su salida',
  (cual, t) => {
    const { caja } = nodo(NODOS[cual]?.numero ?? RAIZ);
    const dentro = enElRayo(t).every((x, i) => x >= (caja.desde[i] ?? 0) && x <= (caja.hasta[i] ?? 0));
    const [entra, sale] = toca(caja) ?? [Infinity, -Infinity];
    // En el mismo borde decide el último decimal.
    fc.pre(Math.min(Math.abs(t - entra), Math.abs(t - sale)) > 1e-9);
    expect(dentro).toBe(t >= entra && t <= sale);
  },
);

test.prop([fc.nat(NODOS.length - 1)])(
  'la caja de un nodo encierra las de todo lo que cuelga de él',
  (cual) => {
    const { caja, cosas } = nodo(NODOS[cual]?.numero ?? RAIZ);
    for (const una of cosas) {
      const suya = NODOS.find(({ objeto }) => objeto === una)?.caja;
      expect(suya?.desde.every((x, i) => x >= (caja.desde[i] ?? Infinity))).toBe(true);
      expect(suya?.hasta.every((x, i) => x <= (caja.hasta[i] ?? -Infinity))).toBe(true);
    }
  },
);

it('cada paso del disparo dice cuántas cajas se llevan miradas', () => {
  const pasos = lamina.recorridos.find(({ id }) => id === 'un-disparo')?.pasos ?? [];
  const dicen = pasos.slice(1).map((_, i) => {
    const estado = estadoDelPaso('un-disparo', i + 1);
    return montaje(estado)
      .solidos.flatMap(({ impresos }) => impresos ?? [])
      .map(({ texto }) => /^(\d+) cajas? de 21$/u.exec(texto)?.[1])
      .find((cuantas) => cuantas !== undefined);
  });
  // Los dos pasos que quedan a medio camino saltan nodos que no se cuentan en el texto.
  expect(dicen.map(Number)).toEqual([1, 2, 3, 8, 9, 11, MIRADAS.length]);
});

it('en gris queda solo lo que el rayo no puede tocar', () => {
  const grises = new Set(MIRADAS.flatMap((uno) => (toca(uno.caja) === null ? uno.cosas : [])));
  const { solidos } = montaje(REPOSO);
  PLAZA.forEach(({ nombre }, i) => {
    const partes = solidos.filter(({ id }) => id.startsWith(`cosa-${String(i)}/`));
    expect(partes.length, nombre).toBeGreaterThan(0);
    expect(new Set(partes.map(({ material }) => material)).has('oxido'), nombre).toBe(grises.has(i));
  });
});

it('el nodo abierto dice lo suyo y ocupa los 44 bytes del programa', () => {
  const estado = estadoDelPaso('un-nodo', 1);
  const { caja, objeto, padre, hijos } = nodo(18);
  const enTinta = (cuanto: number): string => (cuanto === NADIE ? '−1' : String(cuanto));
  expect(Array.from({ length: 10 }, (_, i) => loQueDice(estado, `valor-${String(i)}`))).toEqual(
    [...caja.desde, ...caja.hasta, objeto, padre, ...hijos].map(enTinta),
  );
  // Las diez primeras palabras miden cuatro bytes cada una. Detrás va el booleano y lo que falta hasta la siguiente.
  const palabra = solido(estado, 'palabra-1').en[0] - solido(estado, 'palabra-0').en[0];
  const relleno = solido(estado, 'relleno');
  const [cuantas, ,] = relleno.copias?.cuantas ?? [1, 1, 1];
  const bytes = 10 * 4 + 1 + cuantas;
  const alFinal = relleno.en[0] + (cuantas - 0.5) * (relleno.copias?.paso[0] ?? 0);
  const alPrincipio = solido(estado, 'palabra-0').en[0] - palabra / 2;
  expect(((alFinal - alPrincipio) / palabra) * 4).toBeCloseTo(bytes, 6);
  expect(lineas.some((linea) => new RegExp(`con índices: +${String(bytes)} bytes`, 'u').test(linea))).toBe(
    true,
  );
});
