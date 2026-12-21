import { describe, expect, it } from 'vitest';
import { alSoltar, cuantasPaginas, moverse, pliegoDe, pliegoFinal } from './paginas.ts';

describe('cuántas páginas hay', () => {
  it('las que caben en lo que mide el texto compuesto', () => {
    expect(cuantasPaginas(50_400, 672)).toBe(75);
    expect(cuantasPaginas(672, 672)).toBe(1);
  });

  it('un navegador que redondea un píxel no añade ni quita una', () => {
    expect(cuantasPaginas(50_401, 672)).toBe(75);
    expect(cuantasPaginas(50_399.4, 672)).toBe(75);
  });

  it('un libro sin medir todavía tiene una', () => {
    expect(cuantasPaginas(0, 672)).toBe(1);
    expect(cuantasPaginas(100, 0)).toBe(1);
  });
});

describe('qué se ve a la vez', () => {
  it('a doble página, la izquierda siempre es la impar de contar desde uno', () => {
    expect([1, 2, 3, 4, 75].map((pagina) => pliegoDe(pagina, 2))).toEqual([1, 1, 3, 3, 75]);
  });

  it('de una en una, cada página va sola', () => {
    expect([1, 2, 3].map((pagina) => pliegoDe(pagina, 1))).toEqual([1, 2, 3]);
  });

  it('el último pliego puede tener la derecha en blanco', () => {
    expect(pliegoFinal(75, 2)).toBe(75);
    expect(pliegoFinal(76, 2)).toBe(75);
    expect(pliegoFinal(75, 1)).toBe(75);
  });
});

describe('pasar la página', () => {
  const libro = { total: 75, hojas: 2 } as const;

  it('avanza y retrocede un pliego entero', () => {
    expect(moverse('siguiente', { ...libro, pagina: 1 })).toBe(3);
    expect(moverse('anterior', { ...libro, pagina: 3 })).toBe(1);
    expect(moverse('siguiente', { total: 9, hojas: 1, pagina: 4 })).toBe(5);
  });

  it('al final y al principio dice que se sale del capítulo', () => {
    expect(moverse('siguiente', { ...libro, pagina: 75 })).toBe('capitulo-siguiente');
    expect(moverse('anterior', { ...libro, pagina: 1 })).toBe('capitulo-anterior');
  });

  it('va al principio y al final del capítulo', () => {
    expect(moverse('principio', { ...libro, pagina: 33 })).toBe(1);
    expect(moverse('final', { ...libro, pagina: 33 })).toBe(75);
  });
});

describe('soltar la hoja a medias', () => {
  it('cae del lado en el que está', () => {
    expect(alSoltar(0.7, 0)).toBe(true);
    expect(alSoltar(0.3, 0)).toBe(false);
  });

  it('un golpe de dedo la pasa aunque apenas se haya levantado, y también la devuelve', () => {
    expect(alSoltar(0.15, 2.5)).toBe(true);
    expect(alSoltar(0.85, -2.5)).toBe(false);
  });
});
