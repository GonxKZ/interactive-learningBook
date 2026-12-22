import { describe, expect, it } from 'vitest';
import type { Caja } from './caja.ts';
import { cajaDelCapitulo, darPaso, normalizar } from './caja.ts';
import type { IdConjetura } from './conjeturas.ts';
import { CONJETURAS, cumple, examinarConjetura } from './conjeturas.ts';

const examen = (id: IdConjetura, caja: Caja = cajaDelCapitulo, rebote = true) =>
  examinarConjetura(id, caja, rebote);

describe('los tres pasos de la demostración', () => {
  it('«A está en el bando contrario» los pasa los tres', () => {
    expect(examen('bandos')).toMatchObject({ valeAlEmpezar: true, contraejemplo: null, basta: true });
  });

  it('«A no comparte casilla» es cierta siempre en esta caja, pero no se conserva por sí sola', () => {
    const resultado = examen('a-sola');
    expect(resultado).toMatchObject({ valeAlEmpezar: true, basta: true, primeraVezFalsa: null });
    expect(resultado.contraejemplo).not.toBeNull();
  });

  it('el contraejemplo cumple la frase, un paso después no la cumple, y se parece a la caja', () => {
    const { contraejemplo } = examen('a-sola');
    if (contraejemplo === null) throw new Error('debería haber un contraejemplo');
    expect(cumple('a-sola', contraejemplo.antes)).toBe(true);
    expect(cumple('a-sola', contraejemplo.despues)).toBe(false);
    expect(darPaso(contraejemplo.antes, true)).toEqual(contraejemplo.despues);
    // Basta con mover a B de la casilla 3 a la 2.
    expect(contraejemplo.antes.particulas.map(({ x, v }) => [x, v])).toEqual([
      [0, 1],
      [2, -1],
      [7, 1],
      [9, -1],
    ]);
    expect(contraejemplo.seLlega).toBe(false);
  });

  it('«la suma de las posiciones es impar» se conserva y no basta', () => {
    expect(examen('suma-impar')).toMatchObject({ valeAlEmpezar: true, contraejemplo: null, basta: false });
  });

  it('si la frase no basta, enseña un estado que la cumple con A acompañada', () => {
    const { juntaAA } = examen('suma-impar');
    if (juntaAA === null) throw new Error('debería haber un estado');
    expect(cumple('suma-impar', juntaAA)).toBe(true);
    expect(cumple('a-sola', juntaAA)).toBe(false);
    // El más parecido a la caja: B, tres casillas a la izquierda, y C, una.
    expect(juntaAA.particulas.map(({ x, v }) => [x, v])).toEqual([
      [0, 1],
      [0, -1],
      [6, 1],
      [9, -1],
    ]);
    expect(examen('bandos').juntaAA).toBeNull();
  });

  it('«la suma no cambia» falla de verdad en la caja, en t = 3', () => {
    const resultado = examen('suma-fija');
    expect(resultado).toMatchObject({ valeAlEmpezar: true, primeraVezFalsa: 3 });
    expect(resultado.contraejemplo).not.toBeNull();
  });

  it('«van dos hacia cada lado» deja de valer en t = 3 y «B está a la izquierda de C», en t = 7', () => {
    expect(examen('dos-y-dos').primeraVezFalsa).toBe(3);
    expect(examen('b-antes-que-c').primeraVezFalsa).toBe(7);
  });

  it('una frase falsa al empezar no pasa el primer paso', () => {
    const cambiada = normalizar({
      ...cajaDelCapitulo,
      particulas: cajaDelCapitulo.particulas.map((una) => (una.nombre === 'A' ? { ...una, x: 1 } : una)),
    });
    expect(examen('bandos', cambiada)).toMatchObject({ valeAlEmpezar: false, primeraVezFalsa: 0 });
  });

  it('«nadie sale de la caja» se conserva con rebote y se rompe sin él', () => {
    expect(examen('dentro')).toMatchObject({ contraejemplo: null, basta: false, primeraVezFalsa: null });
    const sin = examen('dentro', cajaDelCapitulo, false);
    expect(sin.primeraVezFalsa).toBe(3);
    expect(sin.contraejemplo?.seLlega).toBe(true);
  });

  it('dice cuántos estados ha mirado', () => {
    expect(examen('bandos').estados).toBe(160_000);
    expect(examen('dentro', { ancho: 3, particulas: cajaDelCapitulo.particulas.slice(0, 2) }).estados).toBe(
      36,
    );
  });

  it('cada conjetura tiene un texto propio', () => {
    const textos = Object.values(CONJETURAS).map(({ texto }) => texto);
    expect(textos.every((texto) => /\b(?:A|B|suma|partícula|derecha)\b/u.test(texto))).toBe(true);
    expect(new Set(textos).size).toBe(textos.length);
  });
});
