import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { acaba, caben, maneras, propone, siguientes, terna, todoLoQueCabe, trasLaRonda } from './ronda.ts';
import type { Bit, Foto, Terna } from './ronda.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/limites-de-lo-distribuido/consenso/resultados.json', 'utf8')),
);
const impreso = pasos.find(({ id }) => id === 'explorar')?.salida ?? '';

const desde = (valores: Terna<Bit>): Foto => ({
  valores,
  decidido: [null, null, null],
  desempate: 0,
  muerta: null,
});
const DE_TRES = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => terna((p): Bit => ((n >> (2 - p)) & 1 ? 1 : 0)));

describe('una ronda', () => {
  it('propone lo que ha oído dos veces, y con dos iguales decide', () => {
    expect([propone([0, 1]), propone([1, 1]), propone([0, 1, 0])]).toEqual([null, 1, 0]);
    expect(acaba([null, null], 0)).toEqual({ valor: 0, decide: false });
    expect(acaba([1, null], 0)).toEqual({ valor: 1, decide: false });
    expect(acaba([1, null, 1], 0)).toEqual({ valor: 1, decide: true });
  });

  it('cada una oye por lo menos a otra', () => {
    expect(maneras(0, null)).toEqual([
      [0, 1],
      [0, 2],
      [0, 1, 2],
    ]);
    expect(maneras(1, 0)).toEqual([[1, 2]]);
  });

  it('si todas oyen a todas, se decide en una', () => {
    const TODAS = terna(() => [0, 1, 2] as const);
    expect(trasLaRonda(desde([0, 1, 1]), TODAS, TODAS)).toEqual({
      valores: [1, 1, 1],
      decidido: [1, 1, 1],
      desempate: 1,
      muerta: null,
    });
  });
});

describe('sale lo mismo que en «explorar»', () => {
  it('las 188 fotos, y en ninguna se deciden cosas distintas', () => {
    const claves = [...todoLoQueCabe().keys()];
    // Las tres del medio de la clave son lo que ha decidido cada una.
    const peleadas = claves.filter((clave) => new Set(clave.slice(3, 6).replaceAll('-', '')).size > 1);
    expect(impreso).toContain(`${claves.length} estados, y en ${peleadas.length} se deciden cosas distintas`);
  });

  it('lo que se puede decidir según cómo empiezan', () => {
    for (const valores of DE_TRES)
      expect(impreso).toContain(`(${valores.join(', ')})      ${caben(desde(valores)).join(' o ')}\n`);
  });

  it('hay seis en las que caben las dos, y desde todas hay una ronda que lleva a otra', () => {
    const dudan = ([0, 1] as const).flatMap((desempate) =>
      DE_TRES.map((valores) => ({ ...desde(valores), desempate })).filter((foto) => caben(foto).length === 2),
    );
    const vivas = (foto: Foto): readonly Foto[] => siguientes(foto).filter(({ muerta }) => muerta === null);
    const siguen = dudan.filter((foto) =>
      vivas(foto).some((hija) => hija.decidido.every((uno) => uno === null) && caben(hija).length === 2),
    );
    expect(impreso).toContain(`en ${dudan.length} estados caben todavía las dos decisiones`);
    expect(impreso).toContain(`y en ${siguen.length} de ellos hay una ronda que lleva a otro de esos`);
  });
});
