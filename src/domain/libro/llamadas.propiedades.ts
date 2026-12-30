import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { camaraDeEstampa, estaDentro } from '../grabado/geometria.ts';
import type { Punto } from '../grabado/geometria.ts';
import type { Pose, Solido } from '../montaje/montaje.ts';
import { letrasALaVista } from './letras-a-la-vista.ts';
import { anclasDe, bultosDe, colocar, duenoDe, llevados, miradaDe } from './llamadas.ts';
import type { Bulto, Llamada, Pagina, Pedido, Suelto } from './llamadas.ts';

/** Una mesa con cosas encima, cada una en su casilla y algunas con algo escrito. */
const montajes = fc
  .array(
    fc.record({
      ancho: fc.double({ min: 1, max: 9, noNaN: true }),
      alto: fc.double({ min: 0.2, max: 12, noNaN: true }),
      fondo: fc.double({ min: 1, max: 9, noNaN: true }),
      grados: fc.constantFrom(0, 0, 0, 30, 45),
      sube: fc.double({ min: 0, max: 14, noNaN: true }),
      copias: fc.constantFrom(1, 1, 3),
      texto: fc.constantFrom('', '', '7935', 'La H'),
      llena: fc.double({ min: 0.3, max: 0.9, noNaN: true }),
    }),
    { minLength: 2, maxLength: 9 },
  )
  .map((cosas): readonly Solido[] => [
    { id: 'mesa', pieza: 'mesa', forma: 'caja', en: [0, -1, 0], mide: [60, 1, 44], material: 'laca' },
    ...cosas.map(({ ancho, alto, fondo, grados, sube, copias, texto, llena }, i): Solido => ({
      id: `cosa-${i}`,
      pieza: i % 3 === 0 ? 'cosa' : `cosa-${i}`,
      ...(i % 3 === 0 ? { ejemplar: String(i) } : {}),
      forma: i % 4 === 1 ? 'cilindro' : 'caja',
      en: [((i % 4) - 1.5) * 14, 0, (Math.floor(i / 4) - 1) * 14],
      mide: [ancho, alto, fondo],
      giro: [0, grados, 0],
      aparte: [0, sube, 0],
      material: 'resina',
      // Lo escrito cabe en su cara, como en cualquier lámina.
      ...(texto === ''
        ? {}
        : { impresos: [{ texto, en: [0, 0], cuerpo: Math.min(ancho / 2.6, fondo) * llena }] }),
      ...(copias === 1 ? {} : { copias: { cuantas: [copias, 1, 1], paso: [ancho / 3, 1, 1] } }),
    })),
  ]);
const poses: fc.Arbitrary<Pose> = fc.record({
  mira: fc.tuple(
    fc.double({ min: -14, max: 14, noNaN: true }),
    fc.double({ min: -3, max: 6, noNaN: true }),
    fc.double({ min: -10, max: 10, noNaN: true }),
  ),
  distancia: fc.double({ min: 60, max: 260, noNaN: true }),
  grados: fc.double({ min: -90, max: 90, noNaN: true }),
  altura: fc.double({ min: 12, max: 80, noNaN: true }),
});
const paginas: fc.Arbitrary<Pagina> = fc.constantFrom(
  { ancho: 1240, alto: 404, borde: 4, pliegue: 26 },
  { ancho: 400, alto: 380, borde: 2 },
);
const vistas = fc.record({
  solidos: montajes,
  pose: poses,
  pagina: paginas,
  despiece: fc.constantFrom(0, 0.5, 1),
});
const loQueSeVe = vistas.map(({ solidos, pose, pagina, despiece }) =>
  bultosDe(solidos, despiece, miradaDe(camaraDeEstampa(pose, pagina.ancho, pagina.alto))),
);

interface Caso {
  readonly pagina: Pagina;
  readonly bultos: readonly Bulto[];
  readonly letras: readonly Suelto[];
  readonly pedidos: readonly Pedido[];
  readonly llamadas: readonly Llamada[];
}
const casos: fc.Arbitrary<Caso> = vistas.map(({ solidos, pose, pagina, despiece }) => {
  const mirada = miradaDe(camaraDeEstampa(pose, pagina.ancho, pagina.alto));
  const bultos = bultosDe(solidos, despiece, mirada);
  const letras = letrasALaVista(solidos, despiece, mirada);
  const pedidos = [...new Set(solidos.map(({ pieza = '' }) => pieza))].slice(0, 4).map((pieza): Pedido => {
    const anclas = anclasDe(pieza, solidos, despiece, mirada);
    return { pieza, ancho: 60 + pieza.length * 5, alto: 30, anclas };
  });
  return { pagina, bultos, letras, pedidos, llamadas: colocar(pedidos, bultos, pagina, [], letras) };
});

const enLaLinea = ({ desde, hasta }: Llamada): readonly Punto[] =>
  Array.from({ length: 401 }, (_, i) => [
    desde[0] + ((hasta[0] - desde[0]) * i) / 400,
    desde[1] + ((hasta[1] - desde[1]) * i) / 400,
  ]);
/** Puntos del nombre, sin apurar el borde: rozarlo no es taparlo. */
const enElNombre = ({ caja: [x0, y0, x1, y1] }: Llamada): readonly Punto[] =>
  Array.from({ length: 21 }, (_, i) =>
    Array.from({ length: 7 }, (__, j): Punto => [
      x0 + 1 + ((x1 - x0 - 2) * i) / 20,
      y0 + 1 + ((y1 - y0 - 2) * j) / 6,
    ]),
  ).flat();
/** Puntos de la línea con lo que ocupa su borde blanco, y del redondel en el que empieza. Sin apurar, tampoco. */
function enSuTrazo(llamada: Llamada): readonly Punto[] {
  const { desde, hasta } = llamada;
  const largo = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]) || 1;
  const [ux, uy] = [(hasta[0] - desde[0]) / largo, (hasta[1] - desde[1]) / largo];
  return [
    ...enLaLinea(llamada).flatMap(([x, y]) =>
      [-2.4, 0, 2.4].map((lado): Punto => [x - uy * lado, y + ux * lado]),
    ),
    ...Array.from({ length: 24 }, (_, i): Punto => {
      const angulo = (i / 24) * 2 * Math.PI;
      return [desde[0] + 4 * Math.cos(angulo), desde[1] + 4 * Math.sin(angulo)];
    }),
  ];
}
const quienesHay = (bultos: readonly Bulto[], p: Punto): readonly string[] =>
  bultos.filter(({ contorno }) => estaDentro(contorno, p)).map(({ quien }) => quien);

/**
 * Las piezas ajenas por las que pasa una línea más de un punto, mirando paso a paso. Lo que está sobre la mesa se ve
 * siempre; lo de detrás de las demás cosas, solo cuando la línea ha salido de la suya.
 */
function porDondePasa(llamada: Llamada, bultos: readonly Bulto[]): ReadonlySet<string> {
  const puntos = enLaLinea(llamada).map((p) => quienesHay(bultos, p));
  const [{ desde, hasta }, esSuya] = [
    llamada,
    (quien: string) => quien === llamada.pieza || quien.startsWith(`${llamada.pieza}#`),
  ];
  // El punto puede estar justo en el borde de su pieza, y el primer paso, caer fuera.
  const debajo = new Set(puntos.slice(0, 3).flat());
  const sale = puntos.findIndex((quienes, i) => i > 2 && !quienes.some((q) => esSuya(q) && debajo.has(q)));
  const desdeAqui = llamada.pieza === 'mesa' ? 0 : sale < 0 ? puntos.length : sale;
  const pasos = new Map<string, number>();
  for (const quien of puntos.slice(desdeAqui).flat())
    if (!debajo.has(quien)) pasos.set(quien, (pasos.get(quien) ?? 0) + 1);
  const cadaPaso = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]) / 400;
  return new Set([...pasos].filter(([, cuantos]) => (cuantos - 1) * cadaPaso > 1).map(([quien]) => quien));
}

/** Lo que se cumple siempre, se mire desde donde se mire. */
const REGLAS: Readonly<Record<string, (caso: Caso) => void>> = {
  'la línea no pisa otra pieza': ({ llamadas, bultos }) => {
    for (const llamada of llamadas.filter(({ pisa }) => pisa === 0))
      expect([llamada.pieza, ...porDondePasa(llamada, bultos)]).toEqual([llamada.pieza]);
  },
  'ni el nombre ni su línea cruzan el pliegue, y todo queda en la página': ({ pagina, llamadas }) => {
    const { ancho, alto, pliegue } = pagina;
    for (const { desde, hasta, caja } of llamadas) {
      const [x0, y0, x1, y1] = caja;
      expect(x0 >= 0 && y0 >= 0 && x1 <= ancho && y1 <= alto).toBe(true);
      if (pliegue === undefined) continue;
      const lados = new Set([desde[0], hasta[0], x0, x1].map((x) => Math.sign(Math.round(x - ancho / 2))));
      lados.delete(0);
      expect(lados.size).toBeLessThanOrEqual(1);
      expect(Math.min(Math.abs(x0 - ancho / 2), Math.abs(x1 - ancho / 2))).toBeGreaterThanOrEqual(pliegue);
    }
  },
  'si dice que no tapa nada, no tapa nada': ({ llamadas, bultos }) => {
    for (const llamada of llamadas.filter(({ tapa }) => tapa === 0))
      expect(enElNombre(llamada).flatMap((p) => quienesHay(bultos, p)).length).toBeLessThan(2);
  },
  'si dice que no tacha nada, ni su línea ni su punto tocan una letra': ({ llamadas, letras }) => {
    for (const llamada of llamadas.filter(({ tacha }) => tacha === 0)) {
      const trazo = enSuTrazo(llamada);
      expect(letras.filter(({ contorno }) => trazo.some((p) => estaDentro(contorno, p)))).toEqual([]);
    }
  },
  'los nombres no se pisan, ni los cruza la línea de otro': ({ llamadas }) => {
    for (const una of llamadas) {
      for (const otra of llamadas) {
        if (una === otra) continue;
        const dentro = ([x, y]: Punto): boolean =>
          x > otra.caja[0] && x < otra.caja[2] && y > otra.caja[1] && y < otra.caja[3];
        expect([...enElNombre(una), ...enLaLinea(una)].some(dentro)).toBe(false);
      }
    }
  },
  'cada línea sale de su pieza': ({ llamadas, bultos }) => {
    for (const { pieza, desde } of llamadas) {
      const suyas = bultos.filter((bulto) => bulto.pieza === pieza).map(({ caja }) => caja);
      const enAlguna = suyas.some(
        ([x0, y0, x1, y1]) =>
          desde[0] > x0 - 1 && desde[0] < x1 + 1 && desde[1] > y0 - 1 && desde[1] < y1 + 1,
      );
      expect(enAlguna).toBe(true);
    }
  },
  'donde ya estaba, si sigue valiendo, se queda': ({ llamadas, bultos, letras, pedidos, pagina }) => {
    const [primera] = llamadas;
    const pedido = pedidos.find(({ pieza }) => pieza === primera?.pieza);
    if (primera === undefined || pedido === undefined || primera.pisa + primera.tapa + primera.tacha > 0)
      return;
    const [otraVez] = colocar([{ ...pedido, rumbo: primera.rumbo }], bultos, pagina, [], letras);
    expect(otraVez?.rumbo).toEqual(primera.rumbo);
  },
};

describe('los nombres de una lámina, se mire desde donde se mire', () => {
  // Colocar es caro y reducir un caso lo repite cientos de veces: si falla, se queda con el primero.
  test.prop([casos], { numRuns: 30, endOnFailure: true })(
    'cumplen sus reglas',
    (caso) => {
      for (const comprobar of Object.values(REGLAS)) comprobar(caso);
    },
    60_000,
  );

  it('casi siempre hay sitio para todos sin pisar nada, y pocas veces hay que tachar algo', () => {
    const muestra = fc.sample(casos, { numRuns: 40, seed: 7 });
    const todas = muestra.flatMap(({ llamadas }) => llamadas);
    const limpias = todas.filter(({ pisa }) => pisa === 0).length;
    const sinTachar = todas.filter(({ pisa, tacha }) => pisa + tacha === 0).length;
    const pedidas = muestra
      .flatMap(({ pedidos }) => pedidos)
      .filter(({ anclas }) => anclas.length > 0).length;
    expect(limpias / pedidas).toBeGreaterThan(0.9);
    expect(sinTachar / pedidas).toBeGreaterThan(0.85);
  });

  test.prop([loQueSeVe, fc.double({ min: 0, max: 1, noNaN: true }), fc.integer({ min: -90, max: 90 })])(
    'lo que se lleva en la mano se corre entero y lo demás no se toca',
    (bultos, parte, dx) => {
      const [uno] = bultos;
      if (uno === undefined) return;
      const corridos = llevados(bultos, new Map([[uno.quien, parte]]), [dx, -dx]);
      corridos.forEach((ahora, i) => {
        const antes = bultos[i];
        if (ahora.quien !== uno.quien) expect(ahora).toBe(antes);
        else expect(ahora.caja[0] - (antes?.caja[0] ?? 0)).toBeCloseTo(dx * parte, 6);
      });
    },
  );

  test.prop([loQueSeVe])('un punto de dentro de una pieza es de esa pieza', (bultos) => {
    for (const { pieza, caja, contorno } of bultos) {
      const en: Punto = [(caja[0] + caja[2]) / 2, (caja[1] + caja[3]) / 2];
      if (!estaDentro(contorno, en)) continue;
      const dueno = duenoDe(pieza, en, bultos);
      expect(bultos.some((otro) => otro.quien === dueno && estaDentro(otro.contorno, en))).toBe(true);
    }
  });
});
