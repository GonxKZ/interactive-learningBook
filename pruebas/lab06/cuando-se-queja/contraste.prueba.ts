/**
 * La mesa frente a los seis lenguajes. `medir.ts` guarda lo que dijeron; aquí se calcula lo mismo con el
 * modelo y se compara, sin necesidad de tener los compiladores.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CASOS } from './casos.ts';
import { medidas } from './medidas.ts';
import { segunElModelo } from './modelo.ts';

const { casos, mensajes } = medidas.parse(
  JSON.parse(readFileSync(new URL('medidas.json', import.meta.url), 'utf8')),
);

describe('todo lo que se puede preparar en la mesa', () => {
  it('son 192 casos, y están todos medidos', () => {
    expect(CASOS).toHaveLength(192);
    expect(casos).toHaveLength(CASOS.length);
  });

  it('se quejan en el mismo momento, señalan las mismas líneas y dicen lo mismo', () => {
    expect(CASOS.map(segunElModelo)).toEqual(casos.map(({ entero: _, ...medida }) => medida));
  });

  it('lo que se enseña de cada error sale del mensaje entero', () => {
    const conQueja = casos.flatMap(({ entero, mensaje, largo }) =>
      entero === null ? [] : [{ mensaje, largo, entero: mensajes[entero] ?? '' }],
    );
    expect(conQueja).toHaveLength(casos.filter(({ momento }) => momento !== null).length);
    for (const { mensaje, largo, entero } of conQueja) {
      expect(entero.split('\n')).toHaveLength(largo);
      for (const parte of mensaje.split(' … ')) expect(entero.replaceAll(/ {2,}/gu, ' ')).toContain(parte);
    }
  });
});
