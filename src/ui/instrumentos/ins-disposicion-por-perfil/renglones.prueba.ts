import { describe, expect, it } from 'vitest';
import {
  caminoDe,
  compilada,
  LINEA,
  PRINCIPIO,
} from '#dominio/instrumentos/ins-disposicion-por-perfil/funcion.ts';
import { CORRIENTE, VECES } from '#dominio/instrumentos/ins-disposicion-por-perfil/perfil.ts';
import type { Pedido, Perfil } from '#dominio/instrumentos/ins-disposicion-por-perfil/perfil.ts';
import {
  cursorDe,
  filasDe,
  filasDeTodas,
  flechasDe,
  hechosDe,
  MARGEN,
  partir,
  pedazosDe,
  trazaDe,
} from './renglones.ts';
import type { Filas, Flecha, PorElMargen } from './renglones.ts';

const PERFILES: readonly (Perfil | null)[] = [
  null,
  ...VECES.flatMap((falta) => VECES.flatMap((vale) => VECES.map((fuera) => ({ falta, vale, fuera })))),
];
const OTRA_TIENDA: Perfil = { falta: 0, vale: 0, fuera: 0 };
const FILAS = { seguida: 3, aparte: 2 } as const;
const NADA: Flecha = { por: 'debajo', alto: 0, desde: 0, hasta: 0 };

describe('los renglones', () => {
  it('unos bytes que pasan de un renglón a otro se parten', () => {
    expect(partir({ parte: 'seguida', byte: 92 }, 76, FILAS)).toEqual([
      { alto: 1, desde: 28, mide: 36 },
      { alto: 2, desde: 0, mide: 40 },
    ]);
    // Lo de aparte va debajo, después de la separación.
    expect(partir({ parte: 'aparte', byte: 60 }, 4, FILAS)).toEqual([{ alto: 3.6, desde: 60, mide: 4 }]);
  });

  it('las filas que hacen falta, y las que valen para todas', () => {
    expect(filasDe(compilada(null))).toEqual({ seguida: 3, aparte: 0 });
    expect(filasDeTodas([null, OTRA_TIENDA])).toEqual({ seguida: 3, aparte: 2 });
    expect(filasDeTodas(PERFILES)).toEqual({ seguida: 4, aparte: 2 });
  });

  it('de cada parte se toca un pedazo, y se puede acertar con el dedo en el dibujo más estrecho', () => {
    for (const perfil of PERFILES) {
      const mayores = pedazosDe(compilada(perfil), FILAS).filter(({ elMayor }) => elMayor);
      expect(mayores.map(({ zona }) => zona).toSorted()).toEqual(['falta', 'fuera', 'todos', 'vale']);
      // Con dos historias en el portátil, el dibujo mide 217 píxeles, y 8 y 30 son de los márgenes.
      for (const { mide } of mayores) expect((mide / LINEA) * (217 - 8 - MARGEN)).toBeGreaterThanOrEqual(24);
    }
  });

  it('lo ejecutado son los tramos del camino', () => {
    const camino = caminoDe(compilada(null), CORRIENTE);
    expect(hechosDe(camino, FILAS)).toEqual([
      { alto: 0, desde: 0, mide: 19 },
      { alto: 0, desde: 50, mide: 10 },
      { alto: 1, desde: 20, mide: 8 },
      { alto: 2, desde: 40, mide: 1 },
    ]);
  });
});

describe('los saltos', () => {
  const PEDIDOS: readonly Pedido[] = [false, true].flatMap((falta) =>
    [false, true].flatMap((vale) => [false, true].map((fuera) => ({ falta, vale, fuera }))),
  );
  const flechas = (perfil: Perfil | null, pedido = CORRIENTE, filas: Filas = FILAS) =>
    flechasDe(caminoDe(compilada(perfil), pedido), filas);
  const porElMargen = (perfil: Perfil | null, pedido: Pedido): readonly PorElMargen[] =>
    flechas(perfil, pedido).flatMap((flecha) => (flecha?.por === 'margen' ? [flecha] : []));

  it('en el mismo renglón va por debajo, y llega desde abajo', () => {
    const [primera] = flechas(null);
    expect(primera).toEqual({ por: 'debajo', alto: 0, desde: 19, hasta: 50 });
    expect(trazaDe(primera ?? NADA)).toBe('M19 0.78C19 1.15 50 1.15 50 0.78');
  });

  it('de un renglón a otro va por el margen, y la vuelta a quien llamó no es un salto', () => {
    const [, segunda, tercera, cuarta] = flechas(null);
    expect(segunda).toMatchObject({ por: 'margen', carril: 0, sale: 0.43 });
    expect(tercera).toMatchObject({ por: 'margen', carril: 0, llega: 2.43 });
    expect(cuarta).toBeNull();
    expect(flechas(OTRA_TIENDA)).toEqual([null]);
    // Al renglón de en medio llega una y sale la otra, y la que llega se engancha más arriba.
    expect([segunda, tercera].map((una) => trazaDe(una ?? NADA))).toEqual([
      'M0 0.43H5Q9 0.43 9 0.53V1.155Q9 1.255 5 1.255H5',
      'M0 1.605H5Q9 1.605 9 1.705V2.33Q9 2.43 5 2.43H5',
    ]);
  });

  it('caben todos en el margen, y en ningún carril se pisan dos', () => {
    for (const perfil of PERFILES) {
      for (const pedido of PEDIDOS) {
        const suyas = porElMargen(perfil, pedido);
        const lados = suyas.map(({ carril, sale, llega }) => ({
          carril,
          de: Math.min(sale, llega),
          a: Math.max(sale, llega),
        }));
        for (const [i, uno] of lados.entries()) {
          // El trazo del último mide casi tres píxeles de grueso.
          expect(9 + uno.carril * 4.5 + 1.5).toBeLessThanOrEqual(MARGEN);
          expect(uno.a - uno.de).toBeGreaterThan(0.3);
          for (const otro of lados.slice(i + 1).filter(({ carril }) => carril === uno.carril)) {
            expect(uno.a < otro.de || otro.a < uno.de).toBe(true);
          }
        }
        // Cada extremo tiene su altura, y las puntas no se montan unas en otras.
        const alturas = suyas.flatMap(({ sale, llega }) => [sale, llega]);
        expect(new Set(alturas).size).toBe(alturas.length);
        const puntas = suyas.map(({ llega }) => llega).toSorted((una, otra) => una - otra);
        for (const [i, una] of puntas.slice(1).entries()) {
          // Una punta mide de alto 0,17 renglones.
          expect(una - (puntas[i] ?? 0)).toBeGreaterThanOrEqual(0.17);
        }
      }
    }
  });

  it('los que van entre los mismos renglones quedan uno dentro de otro', () => {
    const suyas = porElMargen(OTRA_TIENDA, { falta: true, vale: false, fuera: true })
      .map(({ carril, sale, llega }) => ({
        carril,
        arriba: Math.min(sale, llega),
        abajo: Math.max(sale, llega),
      }))
      .filter(({ abajo }) => abajo > 4)
      .toSorted((uno, otro) => uno.carril - otro.carril);
    expect(suyas.length).toBeGreaterThan(1);
    for (const [i, fuera] of suyas.slice(1).entries()) {
      const dentro = suyas[i];
      expect(fuera.arriba).toBeLessThan(dentro?.arriba ?? NaN);
      expect(fuera.abajo).toBeGreaterThan(dentro?.abajo ?? NaN);
    }
  });
});

describe('el cursor', () => {
  it('está en el byte por el que se sigue', () => {
    expect(cursorDe(PRINCIPIO, FILAS)).toEqual({ alto: 0, desde: 0 });
    expect(cursorDe({ parte: 'seguida', byte: 84 }, FILAS)).toEqual({ alto: 1, desde: 20 });
    expect(cursorDe({ parte: 'aparte', byte: 64 }, FILAS)).toEqual({ alto: 4.6, desde: 0 });
  });
});
