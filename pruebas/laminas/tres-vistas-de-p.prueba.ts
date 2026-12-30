/** Los tres dibujos tienen que decir lo mismo que el programa del capítulo: sus archivos, su salida y sus números. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  CODIGO,
  estadoDelPaso,
  montaje,
  POSICIONES,
  REPOSO,
} from '../../contenido/laminas/lam-tres-vistas-de-p/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-tres-vistas-de-p/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const DONDE = 'ejemplos/arquitecturas-de-software/vistas';
const ARCHIVOS = { guardar: 'guardar.hpp', mundo: 'mundo.hpp', fuerzas: 'fuerzas.hpp', dibujo: 'dibujo.cpp' };
const nombres = ['guardar', 'mundo', 'fuerzas', 'dibujo'] as const;
const fuente = (archivo: string): string => readFileSync(`${DONDE}/${archivo}`, 'utf8');
const sinHuecos = (texto: string): string => texto.replaceAll(/\s+/gu, '');

const solidosDe = (estado: Estado): readonly Solido[] => montaje(estado).solidos;
const letrasDe = ({ impresos = [] }: Solido): readonly string[] =>
  impresos.flatMap((impreso) => ('texto' in impreso ? [impreso.texto] : []));
const deLaPieza = (estado: Estado, empieza: string): readonly Solido[] =>
  solidosDe(estado).filter(({ pieza }) => pieza?.startsWith(empieza) === true);

const Salida = z.object({ pasos: z.array(z.object({ salida: z.string() })) });
const laSalida = (): string =>
  Salida.parse(JSON.parse(fuente('resultados.json')))
    .pasos.map(({ salida }) => salida)
    .join('\n');

describe('lam-tres-vistas-de-p', () => {
  it.each(nombres)('las líneas de %s son las de su archivo, en su orden', (cual) => {
    const real = sinHuecos(fuente(ARCHIVOS[cual]));
    let desde = 0;
    for (const trozo of CODIGO[cual].join('\n').split('…').map(sinHuecos)) {
      const sitio = real.indexOf(trozo, desde);
      expect(sitio, trozo).toBeGreaterThanOrEqual(desde);
      desde = sitio + trozo.length;
    }
  });

  it('las flechas del código son sus `#include`, y de Dibujo no sale ninguna', () => {
    const ids = new Set(solidosDe(REPOSO).map(({ id }) => id));
    for (const cual of nombres) {
      const incluye = nombres.filter((otro) => fuente(ARCHIVOS[cual]).includes(`#include "${otro}.hpp"`));
      expect(incluye.length <= 1).toBe(true);
      expect(
        [...ids].some((id) => id.startsWith(`incluye/${cual}`)),
        cual,
      ).toBe(incluye.length === 1);
    }
  });

  it('en marcha solo tienen nombre los dos hilos y el otro proceso, como en la salida del programa', () => {
    const salida = laSalida();
    const escrito = deLaPieza(REPOSO, 'marcha').flatMap(letrasDe);
    for (const [, hilo = ''] of salida.matchAll(/hilo +(\w+)/gu)) expect(escrito).toContain(hilo);
    expect(salida).toContain('dibujo, y le han llegado 3 puntos');
    expect(escrito).toContain('dibujo');
    expect(escrito).toContain('3 puntos');
    expect(escrito).not.toContain('mundo');
    expect(escrito).not.toContain('fuerzas');
  });

  it('las posiciones son las que calcula el programa', () => {
    const p = POSICIONES.copia.map((texto) => texto.split(' ').map(Number));
    const empuja = ([ax = 0, ay = 0]: readonly number[], [bx = 0, by = 0]: readonly number[]) => {
      const [dx, dy] = [ax - bx, ay - by];
      const d2 = dx * dx + dy * dy;
      return d2 >= 1 ? [0, 0] : [dx * (1 - d2), dy * (1 - d2)];
    };
    const tras = p.map((una, i) => {
      const fuerzas = p.filter((_, j) => j !== i).map((otra) => empuja(una, otra));
      return una.map((donde, eje) => donde + fuerzas.reduce((suma, f) => suma + (f[eje] ?? 0), 0) / 60);
    });
    expect(tras.map((una) => una.join(' '))).toEqual(POSICIONES.p);
    expect(fuente('main.cpp')).toContain('Mundo mundo{{{1, 1}, {1.5f, 1}, {4, 4}}};');
  });

  it('por la tubería sale primero lo que entró primero, y el proceso que lee está delante', () => {
    const z = POSICIONES.p.map(
      (_, i) => solidosDe(REPOSO).find(({ id }) => id === `canal/${String(i)}`)?.en[2] ?? 0,
    );
    expect(z.toSorted((a, b) => b - a)).toEqual(z);
  });

  it('cada vista se llena cuando se llega a ella', () => {
    const paso = (cual: number) => solidosDe(estadoDelPaso('la-misma-flecha', cual));
    const hay = (cual: number, empieza: string): boolean =>
      paso(cual).some(({ id }) => id.startsWith(empieza));
    expect([0, 1, 2, 3, 4, 5].map((cual) => hay(cual, 'bloque/particulas'))).toEqual([
      false,
      false,
      true,
      true,
      true,
      true,
    ]);
    expect([2, 3].map((cual) => hay(cual, 'canal/'))).toEqual([false, true]);
    expect([3, 4].map((cual) => hay(cual, 'puntos'))).toEqual([false, true]);
    expect([4, 5].map((cual) => hay(cual, 'cable/'))).toEqual([false, true]);
  });
});
