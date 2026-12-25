import { describe, expect, it } from 'vitest';
import {
  cristal,
  ESCRITO,
  LAMINAS,
  letrasDeLaPantalla,
  montajeDeLamina,
  ocupa,
  teclaIntro,
} from './lamina.ts';
import { FRASE } from './pelicula.ts';

const CUALES = ['ancha', 'de-pie'] as const;

describe.each(CUALES)('la lámina %s', (cual) => {
  const lamina = LAMINAS[cual];

  it('tiene la tecla Intro entera dentro del papel', () => {
    for (const [x, y] of teclaIntro(lamina)) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(lamina.ancho);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(lamina.alto);
    }
  });

  it('escribe la frase del programa en su orden, y la orden después', () => {
    const letras = letrasDeLaPantalla(lamina);
    const escritas = letras.filter(({ cuando }) => cuando !== null);
    expect(
      escritas
        .map(({ letra }) => letra)
        .join('')
        .startsWith(FRASE.replaceAll(' ', '')),
    ).toBe(true);
    const tiempos = escritas.map(({ cuando }) => cuando ?? 0);
    expect(tiempos).toEqual([...tiempos].sort((a, b) => a - b));
    expect(tiempos[0]).toBeGreaterThan(0);
    expect(Math.max(...tiempos)).toBeLessThan(ESCRITO);
  });

  it('guarda la respuesta para el final', () => {
    const respuesta = letrasDeLaPantalla(lamina).filter((letra) => letra.respuesta);
    expect(respuesta.map(({ letra }) => letra).join('')).toBe('Hola,mundo');
    expect(respuesta.every(({ cuando }) => cuando === null)).toBe(true);
  });

  it('graba el ordenador entero y deja fuera lo que no se ve', () => {
    const { solidos, dentro } = montajeDeLamina(lamina);
    const nombres = new Set(solidos.map(({ id }) => id));
    for (const pieza of ['mesa', 'mesa/pantalla', 'mesa/tecla-intro', 'mesa/teclado'])
      expect(nombres).toContain(pieza);
    expect(dentro).toBeUndefined();
    expect(solidos.find(({ id }) => id === 'mesa/pantalla-cristal')?.impresos).toEqual([]);
    expect([...nombres].some((id) => id.startsWith('perforadas'))).toBe(false);
  });
});

it('la pantalla cabe entera en las dos láminas, con sitio por arriba para lo que se recorta', () => {
  for (const cual of CUALES) {
    const { ancho, alto } = LAMINAS[cual];
    for (const [x, y] of cristal(LAMINAS[cual])) {
      expect(x).toBeGreaterThan(0.03 * ancho);
      expect(x).toBeLessThan(0.97 * ancho);
      expect(y).toBeGreaterThan(0.065 * alto);
    }
  }
});

it('con el título solo se graban la taza y lo que tiene al lado', () => {
  const piezas = new Set(montajeDeLamina(LAMINAS.taza).solidos.map(({ pieza }) => pieza));
  expect([...piezas].sort()).toEqual(['cuaderno', 'lapiz', 'taza']);
});

it('la taza, el cuaderno y el lápiz caben enteros en la lámina que va sola', () => {
  for (const pieza of ['taza', 'cuaderno', 'lapiz'])
    for (const uno of ocupa(LAMINAS.taza, pieza).flat()) {
      expect(uno, pieza).toBeGreaterThan(0.06);
      expect(uno, pieza).toBeLessThan(0.94);
    }
});

it('en la doble página, la tecla y la pantalla caen a la derecha del lomo', () => {
  const { ancho } = LAMINAS.ancha;
  for (const [x] of teclaIntro(LAMINAS.ancha)) expect(x).toBeGreaterThan(ancho / 2);
  for (const { matriz } of letrasDeLaPantalla(LAMINAS.ancha))
    expect(Number(/ (\S+) \S+\)$/u.exec(matriz)?.[1])).toBeGreaterThan(ancho / 2);
});
