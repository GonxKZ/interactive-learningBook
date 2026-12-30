/** Las dos casas son la misma, ocupan lo que dijo el programa y ponen cada cosa en el mismo sitio de la pantalla. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-composite-en-memoria/lamina.ts';
import {
  enPantalla,
  estadoDelPaso,
  montaje,
  PIEZAS,
  REPOSO,
} from '#contenido/laminas/lam-composite-en-memoria/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-composite-en-memoria/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const { solidos } = montaje(REPOSO);
const SITIOS = [0, 1, 2, 3, 4, 5, 6] as const;
const buscar = (cual: string, entre: readonly Solido[] = solidos): Solido => {
  const solido = entre.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
/** Lo que se lee en una casilla. En blanco, si no lleva nada. */
const dice = (cual: string, entre: readonly Solido[] = solidos): string =>
  (buscar(cual, entre).impresos ?? []).map(({ texto }) => texto).join(' ');
const ancho = (solido: Solido): number => {
  if (!('mide' in solido)) throw new Error(`«${solido.id}» no tiene medidas`);
  return solido.mide[0];
};

/** Lo que imprimió `siete.cpp`: lo que ocupa cada cosa y las posiciones, que coinciden. */
const salida = (() => {
  const { pasos } = z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(
      JSON.parse(
        readFileSync(
          resolve(
            import.meta.dirname,
            '../../ejemplos/patrones-clasicos-de-estructura/escena/resultados.json',
          ),
          'utf8',
        ),
      ),
    );
  return pasos.find(({ id }) => id === 'siete')?.salida ?? '';
})();
const enLaSalida = (patron: RegExp): number => Number(patron.exec(salida)?.[1] ?? Number.NaN);

/** Los bytes de unas casillas, medidos con la vara de una del array, que son cuatro. */
const bytes = (ids: RegExp): number => {
  const unByte = (ancho(buscar('sitio-0-x')) + 0.07) / 4;
  return solidos
    .filter(({ id }) => ids.test(id))
    .reduce(
      (suma, solido) => suma + Math.round((ancho(solido) + 0.07) / unByte) * (solido.copias?.cuantas[0] ?? 1),
      0,
    );
};

describe('lo que ocupa cada casa', () => {
  it('cada objeto mide lo que dijo el programa', () => {
    expect(bytes(/^casa-\d-\d$/u)).toBe(enLaSalida(/Grupo (\d+)/u));
    expect(bytes(/^ventana-4-\d-\d$/u)).toBe(enLaSalida(/Grupo (\d+)/u));
    expect(bytes(/^dibujo-2-\d-\d$/u)).toBe(enLaSalida(/Dibujo ocupa (\d+)/u));
  });

  it('todos juntos son los pedidos, menos los arrays de un solo hijo que se tiraron al crecer', () => {
    const conObjetos = bytes(/^(?:casa|hijos|ventana-\d|suyos-\d|dibujo-\d)-\d-\d$/u);
    // Cada uno de los tres vectores pidió primero sitio para un puntero, y después para dos.
    expect(conObjetos + 3 * 8).toBe(enLaSalida(/con objetos .* (\d+) bytes/u));
  });

  it('en el array van seguidas, y de una línea se llenan cuatro columnas', () => {
    expect(bytes(/^sitio-\d-(?:padre|x|y|dibujo|relleno)$/u)).toBe(enLaSalida(/en un array .* (\d+) bytes/u));
    expect(bytes(/^pantalla-\d-[xy]$/u)).toBe(enLaSalida(/para la pantalla, (\d+) bytes/u));
    expect(bytes(/^sitio-[0-3]-(?:padre|x|y|dibujo|relleno)$/u)).toBe(64);
    const [x] = buscar('linea-0').en;
    for (const sitio of SITIOS)
      expect([sitio, Math.abs(buscar(`sitio-${sitio}-x`).en[0] - x) < ancho(buscar('linea-0')) / 2]).toEqual([
        sitio,
        sitio < 4,
      ]);
  });
});

describe('la casa', () => {
  it('cada padre va antes que sus hijos, y el dibujo dice lo mismo que el array', () => {
    PIEZAS.forEach(({ padre, x, y }, sitio) => {
      expect(padre).toBeLessThan(sitio);
      expect([dice(`sitio-${sitio}-x`), dice(`sitio-${sitio}-y`)]).toEqual([String(x), String(y)]);
    });
    for (const [bloque, sitio] of [
      ['casa', 0],
      ['ventana-1', 1],
      ['dibujo-3', 3],
      ['ventana-4', 4],
      ['dibujo-6', 6],
    ] as const)
      expect([bloque, dice(`${bloque}-1-0`), dice(`${bloque}-1-1`)]).toEqual([
        bloque,
        String(PIEZAS[sitio].x),
        String(PIEZAS[sitio].y),
      ]);
  });

  it('los cuatro dibujos caen dentro de su ventana', () => {
    expect(SITIOS.filter((sitio) => PIEZAS[sitio].dibujo).map(enPantalla)).toEqual([
      { x: 100, y: 60 },
      { x: 102, y: 62 },
      { x: 120, y: 60 },
      { x: 122, y: 62 },
    ]);
    for (const [cosa, marco] of [
      [2, 1],
      [3, 1],
      [5, 4],
      [6, 4],
    ] as const) {
      const [una, otra] = [buscar(`vista-${cosa}`), buscar(`vista-${marco}`)];
      expect(Math.abs(una.en[0] - otra.en[0]) + ancho(una) / 2).toBeLessThan(ancho(otra) / 2);
    }
  });
});

it('de principio a fin, en la otra tira solo está escrito lo que ya se ha colocado', () => {
  const pasos = lamina.recorridos.find(({ id }) => id === 'de-principio-a-fin')?.pasos ?? [];
  pasos.forEach((_, paso) => {
    const ahora: Estado = estadoDelPaso('de-principio-a-fin', paso);
    const suyos = montaje(ahora).solidos;
    expect(SITIOS.map((sitio) => dice(`pantalla-${sitio}-x`, suyos) !== '')).toEqual(
      SITIOS.map((sitio) => sitio <= paso),
    );
  });
});
