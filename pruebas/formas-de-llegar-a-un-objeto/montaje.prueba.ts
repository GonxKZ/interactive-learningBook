/** En «Cinco hilos hacia la misma partícula», cada hilo acaba en la casilla que calcula el instrumento. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-cinco-formas-de-llegar/lamina.ts';
import {
  INICIAL,
  montaje,
  sitioDelNuevo,
  xDeCasilla,
} from '#contenido/laminas/lam-cinco-formas-de-llegar/montaje.ts';

const solido = (mudanza: number, id: string) => {
  const encontrado = montaje({ mudanza }).solidos.find((uno) => uno.id === id);
  if (encontrado === undefined) throw new Error(`no hay ningún sólido «${id}»`);
  return encontrado;
};
const nudo = (mudanza: number, id: string): readonly number[] => {
  const hilo = solido(mudanza, id);
  return 'hasta' in hilo ? hilo.hasta : [];
};
const letras = (cual: 'viejo' | 'nuevo'): string =>
  montaje(INICIAL)
    .solidos.filter(({ id }) => id.startsWith(`casilla-${cual}-`))
    .map(({ impresos }) => impresos?.[0]?.texto ?? '.')
    .join('');

describe.each([0, 0.4, 1])('el montaje con la mudanza en %s', (mudanza) => {
  const { solidos } = montaje({ mudanza });

  it('no repite ningún sólido', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('levanta todas las piezas de la lámina y ninguna otra', () => {
    const levantadas = new Set(solidos.map(({ pieza }) => pieza));
    expect([...levantadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('los hilos que siguen a la partícula acaban en el bloque nuevo, y los otros, en el viejo', () => {
    const [, z] = sitioDelNuevo({ mudanza });
    for (const id of ['hilo-indice', 'hilo-fila']) {
      expect([nudo(mudanza, id)[0], nudo(mudanza, id)[2]]).toEqual([xDeCasilla(2), z]);
    }
    for (const id of ['hilo-direccion', 'hilo-puntero', 'hilo-referencia']) {
      expect([nudo(mudanza, id)[0], nudo(mudanza, id)[2]]).toEqual([xDeCasilla(2), 0]);
    }
  });
});

describe('los bloques', () => {
  it('llevan las letras de cada casilla', () => {
    expect([letras('viejo'), letras('nuevo')]).toEqual(['abcd', 'abcde...']);
  });

  it('el nuevo sale de encima del viejo y acaba detrás, a la misma altura', () => {
    const [altura, fondo] = sitioDelNuevo({ mudanza: 0 });
    expect([altura > 1, fondo]).toEqual([true, 0]);
    expect(sitioDelNuevo({ mudanza: 1 })[0]).toBe(0);
    expect(sitioDelNuevo({ mudanza: 1 })[1]).toBeLessThan(-5);
    expect(sitioDelNuevo({ mudanza: 7 })).toEqual(sitioDelNuevo({ mudanza: 1 }));
  });
});
