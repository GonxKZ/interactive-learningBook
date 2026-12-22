import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { capitulo, volumen } from '#dominio/curriculo/_pruebas/plan.ts';
import { indiceDeLaminas, laminasDelTexto } from './laminas.ts';
import type { Hechura } from './laminas.ts';

const PLAN = [
  volumen(2, capitulo('procesos', { titulo: 'Un programa en marcha' }), capitulo('hilos')),
  volumen(1, capitulo('bits'), capitulo('dram', { titulo: 'Un bit que se olvida' })),
];

const lamina = (id: string): string => `<Lamina id="${id}" />`;
const hechuraDe = (id: string): Hechura =>
  id.startsWith('lam-leyenda') ? 'leyenda' : id.startsWith('lam-dibujo') ? 'dibujada' : 'levantada';

describe('las láminas de un texto', () => {
  it('están en el orden en que salen, y cada una una vez', () => {
    const texto = `Hola. ${lamina('lam-b')} Y luego <Lamina pieza="fila" id="lam-a" /> y otra vez
      <Lamina
        id="lam-b"
        pieza="columna"
      />`;
    expect(laminasDelTexto(texto)).toEqual(['lam-b', 'lam-a']);
  });

  it('no son lo que solo se nombra ni lo de otras piezas', () => {
    expect(
      laminasDelTexto('`lam-a` <Laminilla id="lam-a" /> <F id="lam-a" /> <Lamina data-id="lam-a" />'),
    ).toEqual([]);
  });
});

describe('el índice de láminas', () => {
  it('va por volumen y capítulo, y deja fuera los que no tienen nada que enseñar', () => {
    const textos = new Map([
      ['procesos', lamina('lam-proceso')],
      ['hilos', lamina('lam-leyenda')],
      ['dram', lamina('lam-celda') + lamina('lam-chip')],
    ]);
    expect(indiceDeLaminas(PLAN, textos, hechuraDe, '/libro/')).toEqual([
      expect.objectContaining({
        numero: 1,
        romano: 'I',
        capitulos: [
          {
            id: 'dram',
            etiqueta: '1·2',
            titulo: 'Un bit que se olvida',
            href: '/libro/libro/dram/',
            laminas: [
              { id: 'lam-celda', hechura: 'levantada', numero: 1 },
              { id: 'lam-chip', hechura: 'levantada', numero: 2 },
            ],
          },
        ],
      }),
      expect.objectContaining({ numero: 2, capitulos: [expect.objectContaining({ id: 'procesos' })] }),
    ]);
  });

  it('numera como el capítulo, que solo cuenta las que se levantan', () => {
    const texto = ['lam-leyenda', 'lam-primera', 'lam-dibujo', 'lam-segunda'].map(lamina).join('\n');
    const [indice] = indiceDeLaminas(PLAN, new Map([['bits', texto]]), hechuraDe);
    expect(indice?.capitulos[0]?.laminas.map(({ id, numero }) => [id, numero])).toEqual([
      ['lam-primera', 1],
      ['lam-dibujo', null],
      ['lam-segunda', 2],
    ]);
  });

  it('una que ponen dos capítulos sale en el primero, y en el segundo sigue contando', () => {
    const textos = new Map([
      ['bits', lamina('lam-comun')],
      ['dram', lamina('lam-comun') + lamina('lam-propia')],
    ]);
    const [indice] = indiceDeLaminas(PLAN, textos, hechuraDe);
    expect(indice?.capitulos.map(({ laminas }) => laminas)).toEqual([
      [{ id: 'lam-comun', hechura: 'levantada', numero: 1 }],
      [{ id: 'lam-propia', hechura: 'levantada', numero: 2 }],
    ]);
  });

  const nombres = fc.constantFrom('lam-a', 'lam-b', 'lam-c', 'lam-dibujo-d', 'lam-leyenda-e');
  const textos = fc
    .tuple(...['procesos', 'hilos', 'bits', 'dram'].map((id) => fc.tuple(fc.constant(id), fc.array(nombres))))
    .map((pares) => new Map(pares.map(([id, laminas]) => [id, laminas.map(lamina).join(' ')])));

  test.prop([textos])('saca una vez cada lámina que se puede enseñar, y ninguna otra', (puestas) => {
    const salen = indiceDeLaminas(PLAN, puestas, hechuraDe)
      .flatMap(({ capitulos }) => capitulos)
      .flatMap(({ laminas }) => laminas.map(({ id }) => id));
    const nombradas = new Set([...puestas.values()].flatMap(laminasDelTexto));
    expect([...salen].sort()).toEqual([...nombradas].filter((id) => hechuraDe(id) !== 'leyenda').sort());
  });
});
