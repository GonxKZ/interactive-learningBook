import { describe, expect, it } from 'vitest';
import { decirCambio, decirSiCambia, enUnaLinea } from './textos.ts';

const cambio = (entran: number, quitadas: number): Parameters<typeof decirCambio>[0] => ({
  nuevas: new Set(Array.from({ length: entran }, (_, lugar) => String(lugar))),
  quitadas,
});

describe('lo que ha cambiado en una etapa', () => {
  it.each([
    [0, 0, 0, 'igual'],
    [1, 1, 1, 'cambia 1 línea'],
    [2, 2, 2, 'cambian 2 líneas'],
    [3, 0, 3, '3 líneas más'],
    [0, 1, 0, '1 línea menos'],
    [1, 2, 1, 'entra 1 línea y salen 2'],
    [2, 1, 2, 'entran 2 líneas y sale 1'],
    [7, 15, 1, 'en total, entran 7 líneas y salen 15'],
    [4, 4, 0, 'en total, cambian 4 líneas'],
    [2, 0, 1, 'en total, 2 líneas más'],
  ])('entran %i y salen %i, con %i a la vista: «%s»', (entran, salen, seVen, dicho) => {
    expect(decirCambio(cambio(entran, salen), seVen)).toBe(dicho);
  });
});

describe('si ha cambiado lo que se ve de una etapa que no está abierta', () => {
  it.each([
    [0, 0, 0, 'igual'],
    [2, 2, 1, 'cambia'],
    [0, 3, 0, 'cambia'],
    [1, 1, 0, 'igual'],
    [6, 4, 0, 'igual'],
  ])('entran %i y salen %i, con %i a la vista: «%s»', (entran, salen, seVen, dicho) => {
    expect(decirSiCambia(cambio(entran, salen), seVen)).toBe(dicho);
  });
});

describe('un trozo en una línea', () => {
  it('junta los renglones y corta lo que no cabe', () => {
    expect(enUnaLinea('si a {\n    b;\n}')).toBe('si a { b; }');
    expect(enUnaLinea('abcdef', 6)).toBe('abcdef');
    expect(enUnaLinea('abcdefg', 6)).toBe('abcde…');
    expect(enUnaLinea('ñandú👋bien', 7)).toBe('ñandú👋…');
  });
});
