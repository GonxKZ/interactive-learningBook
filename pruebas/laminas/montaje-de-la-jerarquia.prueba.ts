import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-jerarquia-del-anfitrion/lamina.ts';
import {
  estadoDelPaso,
  montaje,
  PASOS,
  ranura,
  REPOSO,
  sitioDeLaLinea,
  TACOS,
} from '#contenido/laminas/lam-jerarquia-del-anfitrion/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-jerarquia-del-anfitrion/montaje.ts';
import { encimadas, letrasQueSeSalen, loQueSeSale, piezasDibujadas } from './solidos.ts';

const estados: readonly { readonly donde: string; readonly estado: Estado }[] = Object.entries(PASOS).flatMap(
  ([recorrido, pasos]) =>
    pasos.map((estado, paso) => ({ donde: `${recorrido}, paso ${String(paso + 1)}`, estado })),
);

const KIB = { 'l1-de-datos': 32, 'l1-de-instrucciones': 32, l2: 1024, l3: 16_384 } as const;
const volumen = ([x, y, z]: readonly [number, number, number]): number => x * y * z;
const deLinea = (estado: Estado): readonly string[] =>
  montaje(estado)
    .solidos.filter(({ pieza }) => pieza === 'linea')
    .map(({ id }) => id);

describe('el montaje de la jerarquía', () => {
  it.each(estados)('$donde: dibuja todas las piezas y ninguna otra', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect([...piezasDibujadas(solidos)].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it.each(estados)('$donde: no mete un sólido dentro de otro ni deja letras fuera', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect(encimadas(solidos)).toEqual([]);
    expect(letrasQueSeSalen(solidos)).toEqual([]);
  });

  it.each(estados)('$donde: cabe en un marco de 4:3, armada y desmontada', ({ estado }) => {
    expect(loQueSeSale(montaje(estado))).toEqual([]);
  });

  it('hay un estado por cada paso que cuenta la lámina', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, pasos]) => [id, pasos.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });

  it('en todos los pasos cambia algo que se ve', () => {
    const quietos = Object.entries(PASOS).flatMap(([recorrido, pasos]) => {
      const dibujos = [REPOSO, ...pasos].map((estado) => JSON.stringify(montaje(estado).solidos));
      return pasos.flatMap((_, paso) =>
        dibujos[paso] === dibujos[paso + 1] ? [`${recorrido}, paso ${String(paso + 1)}`] : [],
      );
    });
    expect(quietos).toEqual([]);
  });

  it('un paso de más es un error, y un recorrido que no existe, también', () => {
    for (const [recorrido, pasos] of Object.entries(PASOS)) {
      expect(pasos.map((_, paso) => estadoDelPaso(recorrido, paso))).toEqual(pasos);
      expect(() => estadoDelPaso(recorrido, pasos.length)).toThrow('no conoce el paso');
    }
    expect(() => estadoDelPaso('otro', 0)).toThrow('no conoce el recorrido');
  });

  it('el volumen de los tacos guarda la proporción de las cachés', () => {
    const porKiB = volumen(TACOS['l1-de-datos'].mide) / KIB['l1-de-datos'];
    for (const pieza of ['l1-de-instrucciones', 'l2', 'l3'] as const)
      expect(volumen(TACOS[pieza].mide) / KIB[pieza]).toBeCloseTo(porKiB);
  });

  it.each(['l1-de-datos', 'l1-de-instrucciones', 'l2', 'l3'] as const)(
    '%s tiene tantas hojas como vías dice la lámina',
    (pieza) => {
      const cifra = lamina.piezas
        .find(({ id }) => id === pieza)
        ?.cifras?.find(({ nombre }) => nombre === 'Vías');
      expect(String(TACOS[pieza].vias)).toBe(cifra?.valor);
    },
  );

  it('la línea que llega de la memoria se guarda en la L2 y no pasa por la L3', () => {
    const viaje = PASOS['un-fallo-hasta-la-memoria'].map((estado) => sitioDeLaLinea(estado, 0));
    expect(viaje).toContainEqual(ranura('l2', 5, 3));
    const [centro, , atras] = TACOS.l3.en;
    for (const [x, , z] of viaje) {
      const enLaL3 = Math.abs(x - centro) < TACOS.l3.mide[0] / 2 && z < atras + TACOS.l3.mide[2] / 2 + 1;
      expect(enLaL3).toBe(false);
    }
  });

  it('al acabar hay una copia en la L1, otra en la L2 y otra en la memoria', () => {
    const { length } = PASOS['un-fallo-hasta-la-memoria'];
    expect(deLinea(PASOS['un-fallo-hasta-la-memoria'][0])).toEqual(['linea/0']);
    expect(length).toBe(11);
    expect(deLinea(PASOS['un-fallo-hasta-la-memoria'][10])).toEqual([
      'linea/0',
      'linea/en-la-memoria/0',
      'linea/en-la-l2/0',
    ]);
  });
});
