import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-contador-del-aparcamiento/lamina.ts';
import {
  estadoDelPaso,
  REPOSO,
  montaje,
  PLAZAS,
  seSigue,
} from '#contenido/laminas/lam-contador-del-aparcamiento/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-contador-del-aparcamiento/montaje.ts';
import { cabeEnSuDibujo, correspondeALaLamina, encendidas, losTextosCaben } from './montajes.ts';

const estado: fc.Arbitrary<Estado> = fc.record({
  coches: fc.constantFrom(0, 1, 2, 3),
  entra: fc.boolean(),
  sale: fc.boolean(),
  quitada: fc.constantFrom(
    null,
    'guarda-de-entrada/entra',
    'guarda-de-entrada/y-no-sale',
    'guarda-de-salida/sale',
    'guarda-de-salida/y-no-entra',
  ),
});

/** El fallo con el que empieza el capítulo: a la guarda de entrada le falta mirar la salida. */
const conElFallo = { ...REPOSO, entra: true, sale: true, quitada: 'guarda-de-entrada/y-no-sale' } as const;

describe('qué flecha se sigue', () => {
  it('en la mañana del letrero se sigue la flecha que se cuenta, y ninguna otra', () => {
    const pasos = lamina.recorridos.find(({ id }) => id === 'la-manana-del-letrero')?.pasos ?? [];
    expect(pasos).toHaveLength(7);
    for (const [i, { pieza }] of pasos.entries()) {
      const seguidas = seSigue(estadoDelPaso('la-manana-del-letrero', i));
      expect(seguidas).toEqual(/^(?:sube|baja)-/u.test(pieza) ? [pieza] : []);
    }
  });

  it('en cada paso cambia algo de lo que se dibuja, y un paso que no existe es un error', () => {
    for (const { id, pasos } of lamina.recorridos) {
      const dibujos = pasos.map((_, i) => JSON.stringify(montaje(estadoDelPaso(id, i))));
      for (const [i, dibujo] of dibujos.entries()) expect(dibujo).not.toBe(dibujos[i - 1]);
    }
    expect(() => estadoDelPaso('la-manana-del-letrero', 7)).toThrow('no conoce el paso 8');
    expect(() => estadoDelPaso('otro', 0)).toThrow('«otro»');
  });

  it('en todos los pasos está levantada la solapa que es cierta, y ninguna más', () => {
    const levantadas = (recorrido: string, paso: number): readonly string[] =>
      montaje(estadoDelPaso(recorrido, paso)).solidos.flatMap(({ id, giro }) =>
        /^guarda-de-(?:entrada|salida)\//u.test(id) && giro?.[0] !== 90 ? [id] : [],
      );
    const nadie = ['guarda-de-entrada/y-no-sale', 'guarda-de-salida/y-no-entra'];
    const entra = ['guarda-de-entrada/entra', 'guarda-de-entrada/y-no-sale'];
    const losDos = ['guarda-de-entrada/entra', 'guarda-de-salida/sale'];
    const sale = ['guarda-de-salida/sale', 'guarda-de-salida/y-no-entra'];
    const manana = [nadie, entra, entra, losDos, sale, nadie, entra];
    for (const [i, suyas] of manana.entries()) expect(levantadas('la-manana-del-letrero', i)).toEqual(suyas);
    expect(levantadas('sin-mirar-la-salida', 1)).toEqual(losDos);
  });

  it('el coche que el letrero cuenta de más es solo un contorno', () => {
    const { solidos } = montaje(estadoDelPaso('sin-mirar-la-salida', 2));
    const suyos = (que: string) => solidos.filter(({ id }) => id.startsWith(`${que}-3-`)).length;
    expect([suyos('coche'), suyos('techo'), suyos('contorno')]).toEqual([2, 2, 1]);
  });

  it('con las piezas separadas, cada flecha sigue llegando a su peldaño y cada hilo a su flecha', () => {
    const aparte = new Map(montaje(REPOSO).solidos.map((uno) => [uno.id, uno.aparte]));
    for (const [id, suyo] of aparte)
      if (/^(?:hilo|punta|mando|barrera|suelo)-/u.test(id)) expect(suyo, id).toEqual(aparte.get('suelo-0'));
  });

  it('sin mirar la salida se sigue una flecha de más, y el letrero acaba un coche por delante', () => {
    const estados = [0, 1, 2].map((i) => estadoDelPaso('sin-mirar-la-salida', i));
    expect(estados.map(seSigue)).toEqual([[], ['sube-2'], []]);
    expect(estados.map(({ coches }) => coches)).toEqual([2, 2, 3]);
    for (const [i, { pieza }] of (lamina.recorridos[1]?.pasos ?? []).entries()) {
      const suyo = estados[i];
      if (suyo !== undefined) expect(montaje(suyo).solidos.map((uno) => uno.pieza)).toContain(pieza);
    }
  });

  it('con las guardas enteras, el número cambia lo mismo que los coches', () => {
    fc.assert(
      fc.property(estado, (uno) => {
        const { coches, entra, sale } = uno;
        const esperada =
          entra === sale
            ? []
            : entra
              ? coches < PLAZAS
                ? [`sube-${coches}`]
                : []
              : coches > 0
                ? [`baja-${coches}`]
                : [];
        expect(seSigue({ ...uno, quitada: null })).toEqual(esperada);
      }),
    );
  });

  it('nunca se siguen dos a la vez, tampoco con una mitad quitada', () => {
    fc.assert(
      fc.property(estado, (uno) => {
        expect(seSigue(uno).length).toBeLessThan(2);
      }),
    );
  });

  it('sin «y no sale ninguno», un coche que entra a la vez que sale otro sube el letrero', () => {
    expect(([0, 1, 2] as const).map((coches) => seSigue({ ...conElFallo, coches }))).toEqual([
      ['sube-0'],
      ['sube-1'],
      ['sube-2'],
    ]);
  });

  it('sin «entra un coche», el letrero sube con la puerta vacía', () => {
    expect(seSigue({ ...REPOSO, quitada: 'guarda-de-entrada/entra' })).toEqual(['sube-0']);
  });
});

describe('el dibujo', () => {
  it('tiene todas las piezas de la lámina en todos los estados, menos la que se ha quitado', () => {
    fc.assert(
      fc.property(estado, (uno) => {
        correspondeALaLamina(montaje(uno), lamina, uno.quitada === null ? [] : [uno.quitada]);
      }),
    );
  });

  it('enciende el peldaño en el que está y la flecha que se sigue', () => {
    fc.assert(
      fc.property(estado, (uno) => {
        expect(encendidas(montaje(uno))).toEqual([...seSigue(uno), `estado-${uno.coches}`].toSorted());
      }),
    );
  });

  it('en cada peldaño hay tantos coches como dice su letrero', () => {
    const { solidos } = montaje(REPOSO);
    for (const n of [0, 1, 2, 3]) {
      expect(solidos.filter(({ id }) => id.startsWith(`coche-${n}-`))).toHaveLength(n);
      const letrero = solidos.find(({ id }) => id === `letrero-${n}`);
      expect(letrero?.forma === 'hoja' ? letrero.hoja.impresos?.[0]?.texto : null).toBe(String(n));
    }
  });

  it('cabe entero, y las letras en su papel', () => {
    cabeEnSuDibujo(montaje(REPOSO));
    losTextosCaben(montaje(REPOSO));
  });
});
