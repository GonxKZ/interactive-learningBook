/** Los dos aros de la lámina del G-búfer. Dibujados una vez, tienen que decir lo mismo por los dos caminos. */
import { describe, expect, it } from 'vitest';
import {
  ALTO,
  ANCHO,
  BYTES,
  desdeSuNumero,
  junta,
  luzDe,
  MUESTRAS,
  muestraEn,
  PIXEL,
  separa,
  verticesDe,
} from '#contenido/laminas/lam-g-buffer-y-visibilidad/escena.ts';
import lamina from '#contenido/laminas/lam-g-buffer-y-visibilidad/lamina.ts';
import { largo } from '#dominio/montaje/algebra.ts';

const visibles = MUESTRAS.flatMap((muestra, i) =>
  muestra === null ? [] : [{ muestra, x: i % ANCHO, y: Math.floor(i / ANCHO) }],
);

describe('lo que se ve en cada píxel', () => {
  it('desde el número del triángulo sale lo mismo que se había guardado', () => {
    expect(visibles.length).toBeGreaterThan(150);
    for (const { muestra, x, y } of visibles) {
      const { posicion, normal, mate, brillo, rugosidad } = muestra;
      expect(desdeSuNumero(muestra.id, x, y)).toEqual({ posicion, normal, mate, brillo, rugosidad });
    }
  });

  it('el número lleva la copia arriba y el triángulo abajo, como en el programa', () => {
    expect(junta(1, 57)).toBe(2 ** 20 + 57);
    expect(separa(junta(3, 0xf_ff_ff))).toEqual([3, 0xf_ff_ff]);
    // Con la última copia se enciende el bit de más arriba, y el número no puede salir negativo.
    expect(junta(0xf_ff, 0)).toBe(0xf_ff * 2 ** 20);
  });

  it('las normales miden uno y miran a quien mira', () => {
    for (const { muestra } of visibles) {
      expect(largo(muestra.normal)).toBeCloseTo(1, 12);
      expect(muestra.normal[2]).toBeGreaterThan(-0.35);
    }
  });

  it('los aros están enlazados: en unos sitios va delante el primero y en otros el segundo', () => {
    const delante = visibles.map(({ muestra: { id } }) => separa(id)[0]);
    expect(new Set(delante)).toEqual(new Set([0, 1]));
    // En alguna columna se ve la copia 0, luego la 1 y otra vez la 0. En otra, al revés.
    const ordenes = Array.from({ length: ANCHO }, (_, x) =>
      visibles
        .filter((una) => una.x === x)
        .map(({ muestra: { id } }) => String(separa(id)[0]))
        .join('')
        .replaceAll(/(.)\1+/gu, '$1'),
    );
    expect(ordenes.some((orden) => orden.includes('010'))).toBe(true);
    expect(ordenes.some((orden) => orden.includes('101'))).toBe(true);
  });

  it('varios píxeles comparten triángulo', () => {
    const triangulos = new Set(visibles.map(({ muestra: { id } }) => id));
    expect(visibles.length / triangulos.size).toBeGreaterThan(2);
  });
});

describe('el píxel que se sigue', () => {
  const muestra = muestraEn(PIXEL.x, PIXEL.y);

  it('cae en el aro de plástico, y su triángulo tiene tres vértices distintos', () => {
    expect(PIXEL.y).toBeLessThan(ALTO);
    const [copia, triangulo] = separa(muestra.id);
    expect(copia).toBe(1);
    expect(new Set(verticesDe(triangulo)).size).toBe(3);
  });

  it('cada cosa que se suma le da más luz, y el brillo no quita la del color', () => {
    const [, , mate, todo] = [1, 2, 3, 4].map((cuantas) => luzDe(muestra, cuantas));
    if (mate === undefined || todo === undefined) throw new Error('Faltan pasos');
    todo.forEach((canal, i) => {
      expect(canal).toBeGreaterThan(mate[i] ?? 0);
    });
  });
});

describe('la luz', () => {
  it('sin el brillo, el aro de oro se queda negro', () => {
    const oro = visibles.filter(({ muestra: { id } }) => separa(id)[0] === 0).map(({ muestra }) => muestra);
    expect(oro.every((una) => largo(luzDe(una, 3)) === 0)).toBe(true);
    expect(Math.max(...oro.map((una) => largo(luzDe(una, 4))))).toBeGreaterThan(0.5);
  });

  it('una muestra que da la espalda a la lámpara no la recibe', () => {
    const { posicion, ...resto } = muestraEn(PIXEL.x, PIXEL.y);
    expect(luzDe({ ...resto, posicion, normal: [0, 0, -1] }, 4)).toEqual([0, 0, 0]);
  });
});

describe('los bytes', () => {
  const suma = (cuales: readonly (readonly number[])[]): number => cuales.flat().reduce((a, b) => a + b, 0);
  const megas = (bytes: number, muestras: number): string =>
    `${((1920 * 1080 * bytes * muestras) / 1e6).toFixed(0)} MB`;
  const cifrasDe = (id: string): readonly string[] =>
    lamina.piezas.find((pieza) => pieza.id === id)?.cifras?.map(({ valor }) => valor) ?? [];

  it('son veinticuatro contra cuatro, y salen las cifras de la lámina', () => {
    const { quien, ...demas } = BYTES;
    const gordo = suma(Object.values({ ...demas, quien }));
    expect([gordo, suma([quien])]).toEqual([24, 4]);
    expect(cifrasDe('gordo')).toEqual([megas(24, 1), megas(24, 8)]);
    expect(cifrasDe('flaco')).toEqual([megas(4, 1), megas(4, 8)]);
  });
});
