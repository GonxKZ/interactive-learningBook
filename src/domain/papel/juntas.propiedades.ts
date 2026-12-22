import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { filosDe, solapar, sombreadoDe } from './juntas.ts';
import { hojaAlPasar } from './pasar.ts';

const PAGINA = { ancho: 660, alto: 856 } as const;
const hojas = fc
  .record({
    avance: fc.double({ min: 0.01, max: 0.99, noNaN: true }),
    agarre: fc.double({ min: 0, max: 1, noNaN: true }),
  })
  .map(({ avance, agarre }) => hojaAlPasar(avance, agarre, PAGINA).franjas(8));

test.prop([hojas])('cada junta tiene un filo a cada lado, y los dos caen en la misma recta', (franjas) => {
  franjas.slice(0, -1).forEach((franja, i) => {
    const suyo = filosDe(franja.recorte).fuera;
    const delOtro = filosDe(franjas[i + 1]?.recorte ?? []).lomo;
    expect(suyo).toBeDefined();
    expect(delOtro).toBeDefined();
    const xs = (filo: typeof suyo): readonly number[] =>
      (filo ?? []).map(([x]) => x).toSorted((a, b) => a - b);
    xs(suyo).forEach((x, lado) => {
      // El de `pasar.ts` ya va siete décimas de píxel más allá.
      expect(Math.abs(x - (xs(delOtro)[lado] ?? 0)) * PAGINA.ancho).toBeLessThan(6);
    });
  });
});

test.prop([hojas])('una franja solo se mete debajo de otra que enseña la misma cara', (franjas) => {
  franjas.forEach((franja, i) => {
    const siguiente = franjas[i + 1];
    const nuevo = solapar(franja, siguiente, PAGINA);
    nuevo.forEach(([x, y], punto) => {
      const [antes, altura] = franja.recorte[punto] ?? [0, 0];
      expect(y).toBe(altura);
      expect(x).toBeGreaterThanOrEqual(antes);
      expect(x).toBeLessThanOrEqual(1);
      if (siguiente?.cara !== franja.cara) expect(x).toBe(antes);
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
