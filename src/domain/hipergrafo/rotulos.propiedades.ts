import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { colocarRotulos, conflicto } from './rotulos.ts';
import type { Caja, Limites, Obstaculo, Punto, Rotulo, RotuloColocado } from './rotulos.ts';

const real = (min: number, max: number): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });
const CARRILES = ['alto', 'bajo'] as const;

const cajas = fc
  .record({ anio: real(0, 20), otroAnio: real(0, 20), desde: real(-30, 30), ancho: real(0, 30) })
  .map(({ anio, otroAnio, desde, ancho }): Caja => ({
    izquierda: { anio: Math.min(anio, otroAnio), desfase: desde },
    derecha: { anio: Math.max(anio, otroAnio), desfase: desde + ancho },
  }));

/** Rótulos pegados a una marca, a la derecha, a la izquierda o en los dos sitios. */
const rotulos = fc.array(
  fc.record({
    anio: real(0, 20),
    ancho: real(0.5, 30),
    separacion: real(0, 3),
    carril: fc.constantFrom(...CARRILES),
    lados: fc.constantFrom(['derecha', 'izquierda'], ['izquierda', 'derecha'], ['derecha'], ['izquierda']),
  }),
  { minLength: 1, maxLength: 10 },
);

const obstaculos = fc.array(
  fc.oneof(
    // Una marca: no crece con el acercamiento.
    fc
      .record({ anio: real(0, 20), radio: real(0, 4), carril: fc.constantFrom(...CARRILES) })
      .map(({ anio, radio, carril }): Obstaculo => ({
        carril,
        caja: { izquierda: { anio, desfase: -radio }, derecha: { anio, desfase: radio } },
      })),
    // Un hilo entre dos marcas: crece con el acercamiento.
    fc.record({ caja: cajas, carril: fc.constantFrom(...CARRILES) }),
  ),
  { maxLength: 6 },
);

const limites = fc
  .record({ antes: real(0, 40), despues: real(0, 40) })
  .map(({ antes, despues }): Limites => ({
    izquierda: { anio: 0, desfase: -antes },
    derecha: { anio: 20, desfase: despues },
  }));

const escenarios = fc
  .record({ rotulos, obstaculos, limites, holgura: real(0, 3) })
  .map(({ rotulos: crudos, ...resto }) => ({
    ...resto,
    rotulos: crudos.map(({ anio, ancho, separacion, carril, lados }, indice): Rotulo => ({
      id: `r${indice}`,
      carril,
      candidatos: lados.map((lado) => ({
        lado,
        caja:
          lado === 'derecha'
            ? { izquierda: { anio, desfase: separacion }, derecha: { anio, desfase: separacion + ancho } }
            : { izquierda: { anio, desfase: -separacion - ancho }, derecha: { anio, desfase: -separacion } },
      })),
    })),
  }));

/**
 * Lo encontró fast-check: a la caja le falta un escalón de la coma flotante para respetar la holgura con la
 * marca, y su año está tan cerca que no lo gana hasta un acercamiento de un millón.
 */
const POR_UN_ESCALON = {
  rotulos: [
    {
      id: 'r0',
      carril: 'alto',
      candidatos: [
        {
          lado: 'derecha',
          caja: {
            izquierda: { anio: 4.440892098500627e-22, desfase: 2.9999999999999973 },
            derecha: { anio: 4.440892098500627e-22, desfase: 3.4999999999999973 },
          },
        },
      ],
    },
  ] satisfies readonly Rotulo[],
  obstaculos: [
    { carril: 'alto', caja: { izquierda: { anio: 0, desfase: 0 }, derecha: { anio: 0, desfase: 0 } } },
  ],
  limites: { izquierda: { anio: 0, desfase: 0 }, derecha: { anio: 20, desfase: 4 } },
  holgura: 2.999999999999998,
};

/** También suyo: con el número más pequeño que existe, k · año no cambia aunque k baje un poco. */
const EL_MAS_PEQUENO = {
  rotulos: [
    {
      id: 'r0',
      carril: 'bajo',
      candidatos: [
        {
          lado: 'izquierda',
          caja: { izquierda: { anio: 0, desfase: -0.5 }, derecha: { anio: 0, desfase: 0 } },
        },
      ],
    },
  ] satisfies readonly Rotulo[],
  obstaculos: [
    {
      carril: 'bajo',
      caja: {
        izquierda: { anio: Number.MIN_VALUE, desfase: 0 },
        derecha: { anio: Number.MIN_VALUE, desfase: 0 },
      },
    },
  ],
  limites: { izquierda: { anio: 0, desfase: -0.5 }, derecha: { anio: 20, desfase: 0 } },
  holgura: Number.MIN_VALUE,
};

// Todo lo que sigue se calcula a mano, punto por punto, sin pasar por el código que se prueba.

const x = ({ anio, desfase }: Punto, k: number): number => k * anio + desfase;
const hueco = (a: Caja, b: Caja, k: number): number =>
  Math.max(x(b.izquierda, k) - x(a.derecha, k), x(a.izquierda, k) - x(b.derecha, k));
/** Error de redondeo admisible: una milmillonésima del tamaño del dibujo a ese acercamiento. */
const tolerancia = (k: number): number => 1e-9 * (100 + 20 * k);

/**
 * Si, a ese acercamiento, `p` queda a `holgura` o menos de `q`, contando como igual lo que solo se
 * distingue por el redondeo de esa resta. Con una tolerancia fija, dos bordes diminutos siempre se tocarían.
 */
function llega(p: Punto, q: Punto, holgura: number, k: number): boolean {
  const tamano = Math.abs(k * p.anio) + Math.abs(p.desfase) + Math.abs(k * q.anio) + Math.abs(q.desfase);
  return x(p, k) - x(q, k) <= holgura + 16 * Number.EPSILON * (tamano + holgura) + 1e-300;
}

/** Si alguna de esas cajas, a esa holgura, o alguno de los límites está tocando la caja. */
function toca(
  { izquierda, derecha }: Caja,
  k: number,
  otras: readonly Caja[],
  limites: Limites,
  holgura: number,
): boolean {
  return (
    llega(izquierda, limites.izquierda, 0, k) ||
    llega(limites.derecha, derecha, 0, k) ||
    otras.some(
      (otra) => llega(otra.izquierda, derecha, holgura, k) && llega(izquierda, otra.derecha, holgura, k),
    )
  );
}

interface Visto {
  readonly rotulo: Rotulo;
  readonly caja: Caja;
}

function cajaElegida(rotulo: Rotulo, colocado: RotuloColocado | undefined): Caja | null {
  return rotulo.candidatos.find(({ lado }) => lado === colocado?.lado)?.caja ?? null;
}

/** Lo que estorba a una caja de un carril a un acercamiento, contado a mano. Se perdona hasta `margen`. */
function estorbos(
  caja: Caja,
  carril: string,
  k: number,
  otros: readonly Visto[],
  obstaculosDelEscenario: readonly Obstaculo[],
  { izquierda, derecha }: Limites,
  holgura: number,
  margen: number,
): readonly string[] {
  const motivos: string[] = [];
  if (x(caja.izquierda, k) < x(izquierda, k) - margen) motivos.push('se sale por la izquierda');
  if (x(caja.derecha, k) > x(derecha, k) + margen) motivos.push('se sale por la derecha');
  for (const obstaculo of obstaculosDelEscenario) {
    if (obstaculo.carril === carril && hueco(caja, obstaculo.caja, k) < holgura - margen) {
      motivos.push('pisa un obstáculo');
    }
  }
  for (const otro of otros) {
    if (otro.rotulo.carril === carril && hueco(caja, otro.caja, k) < holgura - margen) {
      motivos.push(`pisa ${otro.rotulo.id}`);
    }
  }
  return motivos;
}

describe('leyes del conflicto entre cajas', () => {
  test.prop([cajas, cajas, real(0, 3), real(0, 50)])(
    'k está en el conflicto si y solo si las cajas quedan a menos de la holgura',
    (a, b, holgura, k) => {
      const tramo = conflicto(a, b, holgura);
      const dentro = tramo !== null && tramo.desde < k && k < tramo.hasta;
      const fuera = tramo === null || k < tramo.desde || tramo.hasta < k;
      const cerca = hueco(a, b, k) < holgura;
      // Muy cerca de un borde del tramo el redondeo decide; ahí no se juzga.
      if (dentro) expect(cerca || Math.abs(hueco(a, b, k) - holgura) < tolerancia(k)).toBe(true);
      if (fuera) expect(!cerca || Math.abs(hueco(a, b, k) - holgura) < tolerancia(k)).toBe(true);
    },
  );

  test.prop([cajas, cajas, real(0, 3)])('es simétrico', (a, b, holgura) => {
    expect(conflicto(a, b, holgura)).toEqual(conflicto(b, a, holgura));
  });
});

describe('leyes de la colocación de rótulos', () => {
  test.prop([escenarios, fc.array(real(0, 60), { minLength: 1, maxLength: 8 })])(
    'a cualquier acercamiento, lo que se ve no se pisa, no pisa obstáculos y no se sale',
    ({ rotulos: lista, obstaculos: fijos, limites: bordes, holgura }, acercamientos) => {
      const colocados = colocarRotulos(lista, fijos, bordes, holgura);
      const umbrales = colocados.map(({ desde }) => desde).filter((desde) => Number.isFinite(desde));
      for (const k of [...acercamientos, ...umbrales, ...umbrales.map((u) => u * (1 + 1e-9) + 1e-12)]) {
        const vistos: Visto[] = [];
        lista.forEach((rotulo, indice) => {
          const colocado = colocados[indice];
          const caja = cajaElegida(rotulo, colocado);
          if (caja === null || colocado === undefined || colocado.desde > k) return;
          expect(estorbos(caja, rotulo.carril, k, vistos, fijos, bordes, holgura, tolerancia(k))).toEqual([]);
          vistos.push({ rotulo, caja });
        });
      }
    },
  );

  // La ley anterior dice que desde ahí ya no choca. Si además en ese momento toca algo que se veía, justo
  // antes chocaba. Mirar un poco antes no sirve: a veces esa diferencia se pierde al redondear.
  test.prop([escenarios], { examples: [[POR_UN_ESCALON], [EL_MAS_PEQUENO]] })(
    'ningún rótulo podría aparecer antes: cuando aparece, aún toca lo que se lo impedía',
    ({ rotulos: lista, obstaculos: fijos, limites: bordes, holgura }) => {
      const colocados = colocarRotulos(lista, fijos, bordes, holgura);
      lista.forEach((rotulo, indice) => {
        const colocado = colocados[indice];
        const caja = cajaElegida(rotulo, colocado);
        if (caja === null || colocado === undefined) return;
        const k = colocado.desde;
        // Más allá, k por un año ya no cabe en un número.
        if (!(k > 0) || !(k < 1e300)) return;
        const yaSeVeian = lista.slice(0, indice).flatMap((otro, j): Caja[] => {
          const suyo = colocados[j];
          const cajaSuya = cajaElegida(otro, suyo);
          const estaba = otro.carril === rotulo.carril && suyo !== undefined && suyo.desde < k;
          return cajaSuya !== null && estaba ? [cajaSuya] : [];
        });
        const deSuCarril = fijos.filter(({ carril }) => carril === rotulo.carril).map((fijo) => fijo.caja);
        expect(toca(caja, k, [...deSuCarril, ...yaSeVeian], bordes, holgura)).toBe(true);
      });
    },
  );

  test.prop([escenarios])(
    'cada rótulo va en uno de sus candidatos, o en ninguno si no tiene',
    (escenario) => {
      const colocados = colocarRotulos(
        escenario.rotulos,
        escenario.obstaculos,
        escenario.limites,
        escenario.holgura,
      );
      expect(colocados.map(({ id }) => id)).toEqual(escenario.rotulos.map(({ id }) => id));
      escenario.rotulos.forEach((rotulo, indice) => {
        const lado = colocados[indice]?.lado;
        expect(rotulo.candidatos.map((candidato) => candidato.lado)).toContain(lado);
      });
    },
  );
});
