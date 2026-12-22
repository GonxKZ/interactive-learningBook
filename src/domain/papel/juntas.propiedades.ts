import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { filosDe, siluetaDe, solapar, sombreadoDe } from './juntas.ts';
import type { Filo } from './juntas.ts';
import { hojaAlPasar } from './pasar.ts';
import type { Franja, Plano } from './pasar.ts';

const PAGINA = { ancho: 660, alto: 856 } as const;
const hojas = fc
  .record({
    avance: fc.double({ min: 0.01, max: 0.99, noNaN: true }),
    agarre: fc.double({ min: 0, max: 1, noNaN: true }),
  })
  .map(({ avance, agarre }) => hojaAlPasar(avance, agarre, PAGINA).franjas(8));

/** Dos píxeles: `pasar.ts` ensancha cada franja siete décimas, así que una más estrecha es casi solo eso. */
const sinAnchura = (franja: Franja | undefined): boolean => {
  const equis = (franja?.recorte ?? []).map(([x]) => x);
  return (Math.max(...equis) - Math.min(...equis)) * PAGINA.ancho < 2;
};

/** De un punto a la recta de un filo, en píxeles de la página. */
function distancia([x, y]: Plano, [[ax, ay], [bx, by]]: Filo): number {
  const [dx, dy] = [(bx - ax) * PAGINA.ancho, (by - ay) * PAGINA.alto];
  return Math.abs(dx * (y - ay) * PAGINA.alto - dy * (x - ax) * PAGINA.ancho) / Math.hypot(dx, dy);
}

test.prop([hojas])('cada junta tiene un filo a cada lado, y los dos caen en la misma recta', (franjas) => {
  franjas.slice(0, -1).forEach((franja, i) => {
    // Pegada al lomo o en una esquina puede quedar una franja sin anchura: ahí no hay junta que ver.
    if (sinAnchura(franja) || sinAnchura(franjas[i + 1])) return;
    const suyo = filosDe(franja.recorte).fuera;
    const delOtro = filosDe(franjas[i + 1]?.recorte ?? []).lomo;
    expect(suyo).toBeDefined();
    expect(delOtro).toBeDefined();
    // El de `pasar.ts` ya va siete décimas de píxel más allá, medidas en el borde por el que se coge.
    for (const punto of suyo ?? []) expect(distancia(punto, delOtro ?? [punto, punto])).toBeLessThan(6);
  });
});

test.prop([hojas])('una franja solo se mete debajo de otra que enseña la misma cara', (franjas) => {
  franjas.forEach((franja, i) => {
    const siguiente = franjas[i + 1];
    const nuevo = solapar(franja, siguiente, PAGINA);
    nuevo.forEach(([x, y], punto) => {
      const [antes, altura] = franja.recorte[punto] ?? [0, 0];
      expect(x).toBeGreaterThanOrEqual(antes);
      expect(x).toBeLessThanOrEqual(1);
      if (x < 1) expect(y).toBe(altura);
      if (siguiente?.cara !== franja.cara) expect([x, y]).toEqual([antes, altura]);
    });
  });
});

test.prop([hojas])('la luz llega a cada junta igual por los dos lados', (franjas) => {
  franjas.slice(0, -1).forEach((franja, i) => {
    const siguiente = franjas[i + 1];
    if (siguiente?.cara !== franja.cara) return;
    expect(franja.luz[1]).toBeCloseTo(siguiente.luz[0], 9);
  });
});

test.prop([hojas])('el vértice del cono está fuera de la página y a la altura del lomo', (franjas) => {
  for (const franja of franjas) {
    const sombreado = sombreadoDe(franja, PAGINA);
    if (sombreado.clase !== 'conico') continue;
    const [x, y] = sombreado.centro;
    expect(Math.abs(x)).toBeLessThan(PAGINA.ancho * 0.2);
    expect(y < 0 || y > PAGINA.alto).toBe(true);
    expect(sombreado.abre).toBeGreaterThan(0);
    expect(sombreado.abre).toBeLessThan(90);
  }
});

test.prop([hojas])('la silueta es de números, y todas sus franjas giran en el mismo sentido', (franjas) => {
  for (const poligono of siluetaDe(franjas, PAGINA)) {
    expect(poligono.flat().every(Number.isFinite)).toBe(true);
    const area = poligono.reduce((suma, [x, y], i) => {
      const [sx, sy] = poligono[(i + 1) % poligono.length] ?? [x, y];
      return suma + x * sy - sx * y;
    }, 0);
    expect(area).toBeGreaterThanOrEqual(0);
  }
});
