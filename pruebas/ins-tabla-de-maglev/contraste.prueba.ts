/** Los dos números de cada nombre, la tabla del artículo y la solución del ejercicio, contra lo que hace `tabla.py`. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  cambioDe,
  listaDe,
  llenar,
  losDeSuNombre,
  porSuPuesto,
} from '#dominio/instrumentos/ins-tabla-de-maglev/tabla.ts';
import type { Servidor } from '#dominio/instrumentos/ins-tabla-de-maglev/tabla.ts';

const RESULTADOS = readFileSync(
  'ejemplos/repartir-carga-y-maquinas/maglev/resultados.json',
  'utf8',
).replaceAll('\\n', '\n');
const CAPITULO = readFileSync('contenido/v7/repartir-carga-y-maquinas.mdx', 'utf8');

/** Lo que hace el programa con un nombre: los ocho primeros bytes de su SHA-256. */
const numero = (texto: string): bigint => createHash('sha256').update(texto).digest().readBigUInt64BE(0);
const enNombres = (servidores: readonly Servidor[], casillas: number): readonly (string | null)[] =>
  llenar(servidores, casillas).tabla.map((id) => servidores.find((uno) => uno.id === id)?.nombre ?? null);

it.each([13, 19] as const)('con %i casillas, cada uno sale de su nombre', (casillas) => {
  const todos = losDeSuNombre(casillas, 5);
  expect(todos).toHaveLength(5);
  for (const { nombre, empieza, salta } of todos) {
    expect(empieza).toBe(Number(numero(`${nombre}/empieza`) % BigInt(casillas)));
    expect(salta).toBe(Number(numero(`${nombre}/salta`) % BigInt(casillas - 1)) + 1);
  }
});

describe('la tabla del artículo', () => {
  const tres = losDeSuNombre(7, 3);
  it('las listas y las dos tablas son las que imprime el programa', () => {
    const listas = [...RESULTADOS.matchAll(/(B\d) {2}empieza en (\d) y salta (\d): ([\d ]+)/gu)];
    expect(listas).toHaveLength(3);
    for (const [i, [, nombre, empieza, salta, lista]] of listas.entries()) {
      const suyo = tres[i];
      if (suyo === undefined) throw new RangeError('Falta uno');
      expect([suyo.nombre, suyo.empieza, suyo.salta]).toEqual([nombre, Number(empieza), Number(salta)]);
      expect(listaDe(suyo, 7).join(' ')).toBe(lista);
    }
    const [, conTodos] = /con los tres ([B\d ]+)/u.exec(RESULTADOS) ?? [];
    const [, sinUno] = /sin B1 +([B\d ]+)/u.exec(RESULTADOS) ?? [];
    expect(enNombres(tres, 7).join(' ')).toBe(conTodos);
    expect(
      enNombres(
        tres.filter(({ nombre }) => nombre !== 'B1'),
        7,
      ).join(' '),
    ).toBe(sinUno);
  });

  it('la del ejercicio, sin B0, es la de la solución, y solo cambian las suyas', () => {
    const [, solucion] = /La tabla es ((?:B\d ?)+)\./u.exec(CAPITULO) ?? [];
    const quedan = tres.filter(({ nombre }) => nombre !== 'B0');
    expect(enNombres(quedan, 7).join(' ')).toBe(solucion);
    const antes = { tabla: llenar(tres, 7).tabla, vivos: tres.map(({ id }) => id) };
    const ahora = { tabla: llenar(quedan, 7).tabla, vivos: quedan.map(({ id }) => id) };
    expect(antes.tabla.map((_, i) => cambioDe(antes, ahora, i))).not.toContain('sin-motivo');
  });

  it('con ocho casillas y saltando de dos en dos no se acaba nunca', () => {
    expect(CAPITULO).toContain('pasa por la 1, la 3, la 5 y la 7, y vuelve a la 1');
    const { atascado, ultimo, tabla } = llenar(losDeSuNombre(8, 2), 8);
    expect(atascado).toBe(true);
    expect(ultimo).toEqual({ quien: 'b0', paradas: [1, 3, 5, 7] });
    expect(tabla.filter((suyo) => suyo === null)).toHaveLength(2);
  });
});

it('por el puesto sale lo mismo que con el resto de dividir', () => {
  for (const casillas of [13, 19] as const)
    for (const cuantos of [3, 4, 5]) {
      const todos = porSuPuesto(losDeSuNombre(casillas, cuantos));
      expect(llenar(todos, casillas).tabla).toEqual(
        Array.from({ length: casillas }, (_, i) => todos[i % cuantos]?.id),
      );
    }
});
