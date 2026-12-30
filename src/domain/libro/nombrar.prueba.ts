import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Punto } from '../grabado/geometria.ts';
import type { Ancla, Bulto, Pagina, Rectangulo, Suelto } from './llamadas.ts';
import { medidasDelNombre, nombrar, paginaDeNombres } from './nombrar.ts';
import type { Medida, Nombre } from './nombrar.ts';

const bulto = (quien: string, [x0, y0, x1, y1]: Rectangulo): Bulto => ({
  quien,
  pieza: quien,
  contorno: [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ],
  caja: [x0, y0, x1, y1],
});
const PAGINA: Pagina = { ancho: 260, alto: 247, borde: 10 };
const ancla = (x: number, y: number): Ancla => ({ quien: 'chip', en: [x, y] });
const LARGO = medidasDelNombre('Línea de palabra de la fila de al lado', 20);
const CORTO = medidasDelNombre('Chip', 20);

const enLaPagina = ({ caja: [x0, y0, x1, y1] }: Nombre, { ancho, alto, borde }: Pagina): boolean =>
  x0 >= borde - 1e-9 && y0 >= borde - 1e-9 && x1 <= ancho - borde + 1e-9 && y1 <= alto - borde + 1e-9;
const tapa = ([x0, y0, x1, y1]: Rectangulo, [a0, b0, a1, b1]: Rectangulo): boolean =>
  x0 < a1 && x1 > a0 && y0 < b1 && y1 > b0;

describe('lo que ocupa un nombre', () => {
  it('entero en un renglón, y partido en dos y en tres', () => {
    const [uno, dos, tres] = medidasDelNombre('Línea de palabra', 20);
    expect(uno).toEqual({ ancho: (16 * 0.5 + 0.8) * 20, alto: (1.1 + 0.26) * 20 });
    expect(dos).toEqual(uno);
    expect(tres?.ancho).toBeCloseTo((8 * 0.5 + 0.8) * 20, 9);
    expect(tres?.alto).toBeCloseTo((2 * 1.1 + 0.26) * 20, 9);
  });

  it('una palabra no se parte, por larga que sea', () => {
    const [uno, , tres] = medidasDelNombre('electroencefalografista', 10);
    expect(tres).toEqual(uno);
  });

  it('la página del libro abierto deja libre el pliegue, y la de un teléfono no lo tiene', () => {
    expect(paginaDeNombres({ ancho: 1000, alto: 300 }, true)).toEqual({
      ancho: 1000,
      alto: 300,
      borde: 10,
      pliegue: 21,
    });
    expect(paginaDeNombres({ ancho: 340, alto: 323 }, false)).toEqual({ ancho: 340, alto: 323, borde: 10 });
  });
});

describe('dónde se escribe el nombre de la pieza que se mira', () => {
  it('si cabe en un renglón, al lado y sin tapar nada', () => {
    const chip = bulto('chip', [110, 120, 150, 150]);
    const nombre = nombrar({ pieza: 'chip', medidas: CORTO, anclas: [ancla(130, 135)] }, [chip], PAGINA);
    expect(nombre).toMatchObject({ forma: 0, tapa: 0 });
    expect(nombre.linea?.[0]).toEqual([130, 135]);
    expect(tapa(nombre.caja, chip.caja)).toBe(false);
    expect(enLaPagina(nombre, PAGINA)).toBe(true);
  });

  it('si no cabe a lo ancho, en varios renglones', () => {
    const chip = bulto('chip', [110, 120, 150, 150]);
    const nombre = nombrar({ pieza: 'chip', medidas: LARGO, anclas: [ancla(130, 135)] }, [chip], PAGINA);
    expect(nombre.forma).toBeGreaterThan(0);
    expect(nombre.linea).not.toBeNull();
    expect(tapa(nombre.caja, chip.caja)).toBe(false);
    expect(enLaPagina(nombre, PAGINA)).toBe(true);
  });

  it('si la pieza ocupa casi todo, se arrima al borde y tapa lo menos posible', () => {
    const chip = bulto('chip', [5, 5, 255, 215]);
    const nombre = nombrar({ pieza: 'chip', medidas: LARGO, anclas: [ancla(130, 110)] }, [chip], PAGINA);
    expect(enLaPagina(nombre, PAGINA)).toBe(true);
    expect(nombre.linea?.[0]).toEqual([130, 110]);
    expect(nombre.tapa).toBeGreaterThan(0);
    expect(nombre.tapa).toBeLessThan(0.25);
    const [desde, hasta] = nombre.linea ?? [];
    expect(
      Math.hypot((desde?.[0] ?? 0) - (hasta?.[0] ?? 0), (desde?.[1] ?? 0) - (hasta?.[1] ?? 0)),
    ).toBeGreaterThan(6);
  });

  it('de la que no se ve ningún punto, en la esquina más despejada y sin línea', () => {
    const otra = bulto('placa', [0, 0, 260, 150]);
    const nombre = nombrar({ pieza: 'chip', medidas: CORTO, anclas: [] }, [otra], PAGINA);
    expect(nombre).toMatchObject({ rumbo: null, linea: null, tapa: 0, forma: 0 });
    expect(nombre.caja[1]).toBeGreaterThan(150);
    expect(enLaPagina(nombre, PAGINA)).toBe(true);
    // Un punto que cae fuera de la página es como si no estuviera.
    const fuera = nombrar({ pieza: 'chip', medidas: CORTO, anclas: [ancla(-20, 90)] }, [otra], PAGINA);
    expect(fuera).toEqual(nombre);
    // En la esquina también se parte, si no cabe entero.
    expect(nombrar({ pieza: 'chip', medidas: LARGO, anclas: [] }, [], PAGINA).forma).toBe(1);
  });

  it('donde estaba, si sigue valiendo, aunque otro sitio también valga', () => {
    const chip = bulto('chip', [110, 120, 150, 150]);
    const medidas = medidasDelNombre('Línea de palabra', 20);
    const que = { pieza: 'chip', medidas, anclas: [ancla(130, 135)] };
    expect(nombrar(que, [chip], PAGINA).forma).toBe(0);
    const partido = nombrar({ ...que, medidas: medidas.slice(2) }, [chip], PAGINA);
    const antes = { forma: 2, rumbo: partido.rumbo };
    expect(nombrar({ ...que, antes }, [chip], PAGINA)).toMatchObject(antes);
    expect(nombrar({ ...que, antes: { forma: 0, rumbo: null } }, [chip], PAGINA).linea).not.toBeNull();
  });

  it('en el libro abierto se queda en su lado del pliegue, también arrimado', () => {
    const pagina = paginaDeNombres({ ancho: 600, alto: 120 }, true);
    const chip = bulto('chip', [0, 0, 600, 120]);
    for (const [x, cumple] of [
      [260, ([, , x1]: Rectangulo) => x1 <= 300 - 12.6 + 1e-9],
      [340, ([x0]: Rectangulo) => x0 >= 300 + 12.6 - 1e-9],
    ] as const) {
      const { caja } = nombrar({ pieza: 'chip', medidas: CORTO, anclas: [ancla(x, 60)] }, [chip], pagina);
      expect(cumple(caja), String(x)).toBe(true);
    }
  });

  describe('sin tachar lo que hay escrito', () => {
    const texto = (...caja: Rectangulo): Suelto => {
      const { contorno } = bulto('texto', caja);
      return { contorno, caja };
    };
    const chip = bulto('chip', [90, 100, 170, 160]);
    const que = { pieza: 'chip', medidas: CORTO, anclas: [ancla(130, 130)] };
    /** Un letrero por cada lado del punto, sin ningún hueco por el que salir. */
    const cerco = [
      texto(95, 105, 162, 118),
      texto(95, 142, 162, 155),
      texto(95, 105, 118, 155),
      texto(142, 105, 162, 155),
    ];

    it('sale por donde no hay letra', () => {
      const [arriba] = cerco;
      const nombre = nombrar(que, [chip], PAGINA, arriba === undefined ? [] : [arriba]);
      expect(nombre.linea?.[1][1]).toBeGreaterThan(130);
    });

    it('o de otro punto de la pieza, y solo entonces se buscan los demás', () => {
      let veces = 0;
      const otras = (): readonly Ancla[] => {
        veces += 1;
        return [ancla(130, 130), ancla(168, 130)];
      };
      expect(nombrar({ ...que, otras }, [chip], PAGINA).linea?.[0]).toEqual([130, 130]);
      expect(veces).toBe(0);
      const nombre = nombrar({ ...que, otras }, [chip], PAGINA, cerco);
      expect(veces).toBe(1);
      expect(nombre.tapa).toBe(0);
      expect(nombre.linea?.[0]).toEqual([168, 130]);
    });

    it('si por ninguno se puede, no lleva línea', () => {
      const otras = (): readonly Ancla[] => [ancla(130, 131), ancla(131, 130)];
      const nombre = nombrar({ ...que, otras }, [chip], PAGINA, cerco);
      expect(nombre).toMatchObject({ rumbo: null, linea: null, tapa: 0 });
      expect(enLaPagina(nombre, PAGINA)).toBe(true);
      expect(nombrar({ ...que, otras: () => [] }, [chip], PAGINA, cerco)).toEqual(nombre);
    });

    it('antes tapa un trozo de otra pieza que tacha una letra', () => {
      // Alrededor, otra pieza. Encima de la suya, un letrero de lado a lado: por arriba no se sale sin tacharlo.
      const otra = bulto('placa', [0, 0, 260, 247]);
      const nombre = nombrar(que, [otra, chip], PAGINA, [texto(20, 80, 240, 96), texto(20, 200, 240, 216)]);
      const [desde, hasta] = nombre.linea ?? [];
      expect(desde).toEqual([130, 130]);
      const [y0, y1] = [130, hasta?.[1] ?? 0].toSorted((a, b) => a - b);
      expect(y0).toBeGreaterThan(96);
      expect(y1).toBeLessThan(200);
    });

    it('y arrimado al borde, tampoco', () => {
      const enorme = bulto('chip', [5, 5, 255, 215]);
      const pedido = { pieza: 'chip', medidas: CORTO, anclas: [ancla(130, 110)] };
      const libre = nombrar(pedido, [enorme], PAGINA);
      const [, [hx, hy] = [0, 0]] = libre.linea ?? [];
      const [mx, my] = [(130 + hx) / 2, (110 + hy) / 2];
      const nombre = nombrar(pedido, [enorme], PAGINA, [texto(mx - 8, my - 8, mx + 8, my + 8)]);
      expect(libre.linea).not.toBeNull();
      expect(nombre.linea).not.toBeNull();
      expect(nombre.caja).not.toEqual(libre.caja);
      expect(nombre.tapa).toBeLessThan(0.25);
    });

    it('arrimado, cuelga del punto de la pieza con el que menos la tapa', () => {
      // Tres trozos en columna, cada uno con su letrero. El nombre es tan ancho que solo cabe bien en el hueco de abajo.
      const columna = [
        bulto('chip', [118, 33, 142, 82]),
        bulto('chip', [117, 90, 143, 142]),
        bulto('chip', [115, 183, 145, 214]),
      ];
      const letreros = [texto(126, 66, 134, 74), texto(126, 123, 134, 132), texto(126, 191, 134, 202)];
      const ancho = { pieza: 'chip', medidas: [{ ancho: 136, alto: 49 }], anclas: [ancla(130, 205)] };
      const otras = (): readonly Ancla[] => [ancla(130, 70), ancla(120, 128)];
      const nombre = nombrar({ ...ancho, otras }, columna, PAGINA, letreros);
      expect(nombre.linea?.[0]).toEqual([120, 128]);
      expect(nombre.tapa).toBeLessThan(0.1);
    });
  });

  const numero = (min: number, max: number): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });
  const cajas = fc
    .tuple(numero(-40, 260), numero(-40, 240), numero(5, 260), numero(5, 240))
    .map(([x, y, ancho, alto]): Rectangulo => [x, y, x + ancho, y + alto]);
  const medida: fc.Arbitrary<Medida> = fc.record({ ancho: numero(20, 240), alto: numero(20, 90) });

  it('pase lo que pase alrededor, está entero en la página', () => {
    fc.assert(
      fc.property(
        fc.array(cajas, { maxLength: 5 }),
        fc.array(fc.tuple(numero(-20, 280), numero(-20, 260)), { maxLength: 3 }),
        medida,
        (sitios, puntos, una) => {
          const bultos = sitios.map((caja, i) => bulto(i === 0 ? 'chip' : `otra-${String(i)}`, caja));
          const anclas = puntos.map((en: Punto): Ancla => ({ quien: 'chip', en }));
          const nombre = nombrar({ pieza: 'chip', medidas: [una], anclas }, bultos, PAGINA);
          expect(enLaPagina(nombre, PAGINA)).toBe(true);
          expect(nombre.tapa).toBeGreaterThanOrEqual(0);
          expect(nombre.tapa).toBeLessThanOrEqual(1 + 1e-9);
          if (nombre.linea !== null) expect(puntos).toContainEqual(nombre.linea[0]);
        },
      ),
      { numRuns: 60 },
    );
  });
});
