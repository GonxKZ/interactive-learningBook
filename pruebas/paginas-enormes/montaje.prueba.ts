/** Lo que se levanta del papel en «Una entrada de TLB, tres tamaños de página» tiene las entradas y los marcos de verdad. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-una-entrada-de-tlb-tres-tamanos/lamina.ts';
import {
  INICIAL,
  estadoDelPaso,
  montaje,
} from '#contenido/laminas/lam-una-entrada-de-tlb-tres-tamanos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-una-entrada-de-tlb-tres-tamanos/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const ESTADOS: readonly Estado[] = [{ pagina: '4k' }, { pagina: '2m' }, { pagina: '1g' }];
const buscar = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const cuantasCopias = (uno: Solido | undefined): number =>
  uno?.copias?.cuantas.reduce((producto, lado) => producto * lado, 1) ?? (uno === undefined ? 0 : 1);
const ancho = (uno: Solido | undefined): number => (uno !== undefined && 'mide' in uno ? uno.mide[0] : 0);

describe.each(ESTADOS)('con páginas de $pagina', (estado) => {
  const { solidos } = montaje(estado);

  it('no repite ningún sólido', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('están todas las piezas de la lámina y ninguna otra', () => {
    const levantadas = new Set(solidos.map(({ pieza }) => pieza));
    expect([...levantadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });
});

describe('las cantidades', () => {
  it('cada tabla tiene 512 entradas y la elegida se enseña aparte', () => {
    for (const tabla of ['raiz', 'segunda', 'directorio', 'ultima']) {
      expect(cuantasCopias(buscar(INICIAL, `${tabla}-entradas`))).toBe(512);
      expect(buscar(INICIAL, `${tabla}-entradas`)?.copias?.menos).toBeDefined();
    }
  });

  it('la entrada elegida es la 255, la 501, la 241 y la 449', () => {
    const elegida = (tabla: string): number => {
      const [columna = 0, , fila = 0] = buscar(INICIAL, `${tabla}-entradas`)?.copias?.menos ?? [];
      return fila * 16 + columna;
    };
    expect(['raiz', 'segunda', 'directorio', 'ultima'].map(elegida)).toEqual([255, 501, 241, 449]);
  });

  it('los marcos son 1, 512 y 262 144', () => {
    expect(['marco-4k', 'marcos-2m', 'marcos-1g'].map((id) => cuantasCopias(buscar(INICIAL, id)))).toEqual([
      1, 512, 262_144,
    ]);
  });
});

describe('lo que cambia con el tamaño', () => {
  it('el desplazamiento crece de 12 a 21 y a 30 bits, y la tira mide siempre 48', () => {
    const anchos = ESTADOS.map((estado) => Math.round(100 * ancho(buscar(estado, 'desplazamiento'))));
    expect(anchos.map((uno) => uno / (anchos[0] ?? 1))).toEqual([1, 21 / 12, 30 / 12]);
  });

  it('las tablas que ya no se recorren se bajan de la mesa', () => {
    const alturas = (estado: Estado): readonly number[] =>
      ['raiz', 'segunda', 'directorio', 'ultima'].map((id) => buscar(estado, `${id}-hoja`)?.en[1] ?? 0);
    expect(ESTADOS.map((estado) => alturas(estado).map((alto) => alto < 0))).toEqual([
      [false, false, false, false],
      [false, false, false, true],
      [false, false, true, true],
    ]);
  });

  it('la entrada ampliada enseña el bit PS a 1 solo si la página es de 2 MiB', () => {
    const bits = ESTADOS.map((estado) => buscar(estado, 'campo-bit-ps'));
    expect(bits.map((bit) => bit?.impresos?.[0]?.texto)).toEqual(['PS 0', 'PS 1', 'PS 0']);
    expect(bits.map((bit) => bit?.luz)).toEqual([0, 1, 0]);
    expect(bits.map((bit) => (bit?.en[1] ?? 0) < 0)).toEqual([false, false, true]);
  });

  it('el hilo acaba en el marco del tamaño que toca', () => {
    const final = (estado: Estado): number => {
      const hilo = buscar(estado, 'al-marco');
      return hilo?.forma === 'hilo' ? hilo.hasta[0] : 0;
    };
    const [pequena = 0, grande = 0, enorme = 0] = ESTADOS.map(final);
    expect(new Set([pequena, grande, enorme]).size).toBe(3);
  });
});

describe('los recorridos', () => {
  it('cada uno usa su tamaño de página', () => {
    expect(estadoDelPaso('con-paginas-de-4-kib')).toEqual({ pagina: '4k' });
    expect(estadoDelPaso('con-una-pagina-de-2-mib')).toEqual({ pagina: '2m' });
    expect(lamina.recorridos.map(({ id }) => id)).toEqual([
      'con-paginas-de-4-kib',
      'con-una-pagina-de-2-mib',
    ]);
  });
});
