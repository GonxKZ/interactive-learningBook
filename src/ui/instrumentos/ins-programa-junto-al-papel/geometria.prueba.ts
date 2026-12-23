import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { alPulsar, asomar, caminoDelHilo, deLejos, redondear, seguir } from './geometria.ts';
import type { Caja } from './geometria.ts';

const franja = (arriba: number, abajo: number) => ({ arriba, abajo });

describe('qué parte del listado se ve', () => {
  it('el bloque entero desde el principio, y no se mueve al cambiar de línea', () => {
    const bloques = [franja(100, 220), franja(140, 220)];
    expect(asomar(bloques, franja(100, 120), 120, 20)).toBe(100);
    expect(asomar(bloques, franja(200, 220), 120, 20)).toBe(100);
  });

  it('si no cabe con su comentario, sin él', () => {
    expect(asomar([franja(100, 220), franja(140, 220)], franja(200, 220), 90, 20)).toBe(140);
  });

  it('si no cabe de ninguna manera, la línea por el medio, sin partir el renglón de arriba', () => {
    const bloques = [franja(100, 400)];
    expect(asomar(bloques, franja(200, 220), 60, 20)).toBe(180);
    expect(asomar(bloques, franja(200, 220), 65, 20)).toBe(180);
    expect(asomar(bloques, franja(100, 120), 60, 20)).toBe(100);
    expect(asomar(bloques, franja(380, 400), 60, 20)).toBe(340);
  });

  it('si por no partir ese renglón se cortara la línea, lo parte', () => {
    expect(asomar([franja(100, 400)], franja(176, 222), 60, 20)).toBe(162);
  });

  it('una línea más alta que la ventana se ve desde donde empieza', () => {
    expect(asomar([franja(100, 400)], franja(200, 280), 60, 20)).toBe(200);
  });

  test.prop([
    fc.integer({ min: 0, max: 60 }),
    fc.integer({ min: 1, max: 30 }),
    fc.nat({ max: 29 }),
    fc.integer({ min: 20, max: 500 }),
  ])('la línea que toca siempre se ve entera', (antes, cuantos, cual, alto) => {
    const linea = antes + (cual % cuantos);
    const corrida = asomar(
      [franja(antes * 20, (antes + cuantos) * 20)],
      franja(linea * 20, linea * 20 + 20),
      alto,
      20,
    );
    expect(corrida).toBeLessThanOrEqual(linea * 20);
    expect(corrida + alto).toBeGreaterThanOrEqual(linea * 20 + 20);
  });
});

describe('seguir lo que cambia', () => {
  it('no se mueve si ya se ve', () => {
    expect(seguir(10, franja(20, 40), 60)).toBe(10);
  });

  it('corre lo justo, hacia arriba o hacia abajo', () => {
    expect(seguir(30, franja(20, 40), 60)).toBe(20);
    expect(seguir(0, franja(70, 100), 60)).toBe(40);
    expect(seguir(5, franja(-3, 10), 60)).toBe(0);
  });
});

describe('pulsar la página de lejos', () => {
  it('arriba lleva al principio, abajo al final y en medio, a la mitad', () => {
    expect(alPulsar(2, 54)).toBe(0);
    expect(alPulsar(52, 54)).toBe(1);
    expect(alPulsar(27, 54)).toBe(0.5);
  });

  test.prop([fc.integer({ min: -20, max: 900 }), fc.integer({ min: 1, max: 800 })])(
    'nunca se sale, mida lo que mida',
    (altura, alto) => {
      const parte = alPulsar(altura, alto);
      expect(parte).toBeGreaterThanOrEqual(0);
      expect(parte).toBeLessThanOrEqual(1);
    },
  );
});

describe('la hoja de lejos', () => {
  it('pone una raya por renglón escrito, a su altura y con su sangría', () => {
    const renglones = [
      { numero: 1, sangria: 0, texto: 'cuatro' },
      { numero: 2, sangria: 0, texto: '' },
      { numero: 3, sangria: 4, texto: 'ab' },
    ];
    expect(deLejos(renglones)).toBe('M0 0h3v.7h-3zM2 2h1v.7h-1z');
  });

  it('un renglón muy largo acaba en el borde', () => {
    expect(deLejos([{ numero: 1, sangria: 4, texto: 'a'.repeat(200) }])).toBe('M2 0h44v.7h-44z');
  });
});

const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x, y, ancho, alto });

/** Las esquinas de un trazo redondeado, con su principio y su final. */
function esquinas(trazo: string): readonly (readonly number[])[] {
  const puntos = Array.from(trazo.matchAll(/([MLQ])(\S+) ([^LQ ]+)/gu), ([, orden, x, y]) => ({
    orden,
    punto: [Number(x), Number(y)],
  }));
  return puntos
    .filter(({ orden }, lugar) => orden !== 'L' || lugar === puntos.length - 1)
    .map(({ punto }) => punto);
}

describe('las esquinas redondeadas', () => {
  it('se come el radio de cada lado, y nunca más de medio tramo', () => {
    const esquina = [
      { x: 0, y: 0 },
      { x: 0, y: 20 },
      { x: 6, y: 20 },
    ];
    expect(redondear(esquina, 5)).toBe('M0 0L0 15Q0 20 3 20L6 20');
  });

  it('dos puntos iguales no la rompen', () => {
    const quieto = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 4, y: 0 },
    ];
    expect(redondear(quieto, 5)).toBe('M0 0L0 0Q0 0 2 0L4 0');
  });
});

describe('el camino de un hilo', () => {
  /** En una pantalla estrecha: las letras, la caja debajo y, más abajo, la hoja de la otra función. */
  const estrecha = { caja: caja(10, 150, 200, 50), hoja: caja(0, 0, 220, 210) };

  it('desde la hoja de debajo sube a la caja', () => {
    const hilo = { ...estrecha, desde: caja(20, 240, 40, 30), hasta: caja(150, 150, 40, 50) };
    expect(esquinas(caminoDelHilo({ ...hilo, cual: 0 }))).toEqual([
      [40, 240],
      [40, 203],
      [170, 203],
      [170, 200],
    ]);
    // El segundo no se confunde con el primero.
    expect(esquinas(caminoDelHilo({ ...hilo, cual: 1 }))[1]).toEqual([40, 206]);
  });

  it('para llegar a las letras rodea la caja por el margen de la hoja', () => {
    const hilo = { ...estrecha, desde: caja(120, 240, 40, 30), hasta: caja(10, 100, 24, 38), cual: 1 };
    expect(esquinas(caminoDelHilo(hilo))).toEqual([
      [140, 240],
      [140, 206],
      [5, 206],
      [5, 144],
      [22, 144],
      [22, 138],
    ]);
  });

  it('desde una variable de `main` rodea las letras por el margen, sin pisarlas', () => {
    const hilo = { ...estrecha, desde: caja(100, 30, 60, 30), hasta: caja(110, 150, 40, 50), cual: 0 };
    expect(esquinas(caminoDelHilo(hilo))).toEqual([
      [130, 60],
      [130, 61.5],
      [2, 61.5],
      [2, 147],
      [130, 147],
      [130, 150],
    ]);
  });

  /** A lo ancho: la función al lado, a la derecha. */
  const ancha = { caja: caja(6, 86, 300, 50), hoja: caja(0, 0, 320, 140) };

  it('desde la hoja de al lado sale por la izquierda y baja a la caja desde la calle', () => {
    const hilo = { ...ancha, desde: caja(336, 30, 60, 30), hasta: caja(100, 86, 60, 50), cual: 0 };
    expect(esquinas(caminoDelHilo(hilo))).toEqual([
      [336, 45],
      [330, 45],
      [330, 83],
      [130, 83],
      [130, 86],
    ]);
  });

  it('o sube a las letras por la misma calle, sin pisar al otro', () => {
    const hilo = { ...ancha, desde: caja(336, 64, 60, 30), hasta: caja(30, 46, 24, 30), cual: 1 };
    expect(esquinas(caminoDelHilo(hilo))).toEqual([
      [336, 79],
      [327, 79],
      [327, 80],
      [42, 80],
      [42, 76],
    ]);
  });
});
