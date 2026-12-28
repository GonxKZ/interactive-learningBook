import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { elRaton, iniciar, loPedido, MANERAS, midenEnTotal, reducir, siguiente, SUCESOS } from './raton.ts';
import type { Estado, Manera, Punto, QuePasa } from './raton.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/patrones-clasicos-de-comportamiento/estados/resultados.json', 'utf8')),
);
const impreso = pasos.find(({ id }) => id === 'comparar')?.salida ?? '';
const COMO_SE_LLAMA: Readonly<Record<Manera, string>> = {
  switch: 'switch',
  objetos: 'objetos',
  fijos: 'objetos fijos',
  variant: 'variant',
};

const camino: readonly Punto[] = Array.from({ length: 12 }, (_, i) => ({ x: i, y: i % 3 }));
const con = (manera: Manera, guion: readonly QuePasa[]): Estado => iniciar({ manera, camino, guion });
function hastaElFinal(inicial: Estado): Estado {
  let estado = inicial;
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado))
    estado = reducir(estado, accion).estado;
  return estado;
}
const mueve = (veces: number): readonly QuePasa[] => Array.from({ length: veces }, () => 'mueve');
const TRAZO_DE_DIEZ: readonly QuePasa[] = ['pulsa', ...mueve(10), 'suelta'];

describe('como en `comparar.cpp`', () => {
  it.each(MANERAS)('%s mide y pide lo mismo', (manera) => {
    const uno = hastaElFinal(con(manera, TRAZO_DE_DIEZ));
    const dos = hastaElFinal(con(manera, [...TRAZO_DE_DIEZ, ...TRAZO_DE_DIEZ]));
    const porTrazo = dos.peticiones - uno.peticiones;
    expect(impreso).toMatch(
      new RegExp(
        `^${COMO_SE_LLAMA[manera]} +${midenEnTotal(elRaton(uno))} bytes +${porTrazo} peticiones`,
        'm',
      ),
    );
  });

  it('no importa en qué situación esté: el ratón mide siempre lo mismo', () => {
    for (const manera of MANERAS) {
      const mide = new Set<number>();
      let estado = con(manera, TRAZO_DE_DIEZ);
      for (const tipo of TRAZO_DE_DIEZ) {
        mide.add(midenEnTotal(elRaton(estado)));
        estado = reducir(estado, { tipo }).estado;
      }
      expect(mide.size).toBe(1);
    }
  });
});

describe('lo que queda después de un trazo', () => {
  const vale = (manera: Manera) =>
    elRaton(hastaElFinal(con(manera, ['pulsa', 'mueve', 'mueve', 'suelta']))).campos.filter(
      ({ nombre, valor }) => nombre === 'puntos' && valor === '3 puntos',
    );
  it('con el `switch` y con los fijos sigue escrito, y no vale', () => {
    expect(vale('switch')).toMatchObject([{ vale: false }]);
    expect(vale('fijos')).toMatchObject([{ vale: false }]);
  });
  it('antes de tocar nada tampoco vale, y no lo ha escrito nadie', () => {
    const campos = elRaton(con('switch', [])).campos.filter(({ valor, vale }) => valor !== '' && !vale);
    expect(campos).toMatchObject([
      { nombre: 'desde', escrito: false },
      { nombre: 'puntos', escrito: false },
    ]);
    expect(vale('switch')).toMatchObject([{ nombre: 'puntos', escrito: true }]);
  });
  it('con los otros dos ya no está', () => {
    expect([...vale('objetos'), ...vale('variant')]).toEqual([]);
    expect(loPedido(hastaElFinal(con('variant', ['pulsa', 'mueve', 'suelta'])))).toEqual([]);
  });
});

it('Escape no apunta nada, y soltar sin mover apunta un punto', () => {
  expect(hastaElFinal(con('switch', ['pulsa', 'mueve', 'escape'])).hechos).toEqual([]);
  expect(hastaElFinal(con('switch', ['pulsa', 'suelta'])).hechos).toEqual([[camino[0]]]);
});

test.prop([fc.array(fc.constantFrom(...SUCESOS), { maxLength: 60 })])(
  'los cuatro ratones hacen lo mismo con cualquier cosa que ocurra',
  (guion) => {
    const [primero, ...otros] = MANERAS.map((manera) => {
      const { situacion, hechos } = hastaElFinal(con(manera, guion));
      return { situacion, hechos };
    });
    for (const otro of otros) expect(otro).toEqual(primero);
  },
);
