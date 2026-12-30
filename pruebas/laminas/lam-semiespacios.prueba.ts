/** El montón dibujado, contra lo que imprime `siete.py` en cada vuelta de la copia. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-semiespacios/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-semiespacios/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-semiespacios/montaje.ts';

const salida = readFileSync('ejemplos/mover-lo-vivo/copia/resultados.json', 'utf8').replaceAll('\\n', '\n');
/** «21:a(24, 27)  24:b(6, 3)», objeto a objeto. */
const objetosDe = (linea: string) =>
  [...linea.matchAll(/(\d+):(\w+)\(([\d·]+), ([\d·]+)\)/gu)].map(([, , nombre = '', una = '', otra = '']) => [
    nombre,
    una,
    otra,
  ]);
/** Una línea por vuelta, y la del final con las dos marcas juntas. */
const VUELTAS = [
  ...salida.matchAll(/^mira=(\d+) libre=(\d+) (.*)$/gmu),
  ...[...salida.matchAll(/^después: (.*)$/gmu)].map(([todo, cuales]) => [todo, '39', '39', cuales]),
].map(([, mira = '', libre = '', cuales = '']) => ({ mira, libre, objetos: objetosDe(cuales) }));

const textosDe = (estado: Estado, id: string): readonly string[] =>
  montaje(estado).solidos.flatMap((solido) =>
    solido.id === id ? (solido.impresos ?? []).map(({ texto }) => texto) : [],
  );
/** Lo que se lee en las tres celdas de un objeto. */
const celdasDe = (estado: Estado, cual: string): readonly string[] =>
  [0, 1, 2].flatMap((campo) => textosDe(estado, `${cual}/${String(campo)}`));
const copiasDe = (estado: Estado) =>
  ['a', 'b', 'c', 'd', 'e', 'f']
    .map((nombre) => celdasDe(estado, `copia-${nombre}`))
    .filter((c) => c.length > 0);

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) => pasos.map((_, i) => estadoDelPaso(id, i)));

describe('las copias', () => {
  it('llevan los mismos números que imprime el programa en esa vuelta', () => {
    const aMedias: string[] = [];
    for (const estado of [REPOSO, ...PASOS]) {
      const marcas = ['marca-mira', 'marca-donde'].flatMap((marca) => textosDe(estado, marca)).join(', ');
      const vuelta = VUELTAS.find(({ mira, libre }) => marcas === `mira ${mira}, libre ${libre}`);
      if (vuelta === undefined) aMedias.push(marcas);
      else expect(copiasDe(estado), marcas).toEqual(vuelta.objetos);
    }
    // El programa imprime una línea por vuelta, y estos pasos son de en medio, recién traído un objeto.
    expect(aMedias).toEqual(['mira 33, libre 39', 'mira 33, libre 39', 'mira 24, libre 33']);
  });
});

describe('el sitio viejo', () => {
  it('conserva las referencias que tenía cada objeto antes de empezar', () => {
    const [, antes = ''] = /^.*antes: (.*)$/mu.exec(salida) ?? [];
    const objetos = objetosDe(antes);
    expect(objetos).toHaveLength(7);
    for (const [nombre = '', ...campos] of objetos)
      expect(celdasDe(REPOSO, `original-${nombre}`).slice(-2), nombre).toEqual(campos);
  });

  it('al acabar, en cada uno está la dirección nueva, menos en el que se pierde', () => {
    const [, primeras = ''] = /la primera celda de cada sitio viejo: \[(.*?)\]/u.exec(salida) ?? [];
    const final = estadoDelPaso('la-cola', 3);
    const dibujadas = ['f', 'e', 'd', 'c', 'x', 'b', 'a'].map(
      (nombre) => textosDe(final, `nota-${nombre}`)[0] ?? celdasDe(final, `original-${nombre}`)[0],
    );
    expect(dibujadas).toEqual(primeras.replaceAll("'", '').split(', '));
  });
});
