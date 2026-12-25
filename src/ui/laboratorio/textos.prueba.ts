import { describe, expect, it } from 'vitest';
import {
  avisoDeFuturo,
  elRotuloMasLargo,
  hastaElHorizonte,
  noEsEsa,
  resultadoDeApuesta,
  rotuloDePaso,
} from './textos.ts';

describe('las frases del banco', () => {
  it('sitúan el paso, con su momento si el motor tiene reloj', () => {
    expect(rotuloDePaso(3, 12, null)).toBe('Paso 3 de 12');
    expect(rotuloDePaso(3, 12, 'ciclo 40')).toBe('Paso 3 de 12 · ciclo 40');
  });

  it('guardan sitio para una historia del lector más larga que la del libro', () => {
    expect(elRotuloMasLargo(12, null)).toBe('Paso 999 de 999');
    expect(elRotuloMasLargo(12, 'ciclo 40')).toBe('Paso 999 de 999 · ciclo 4000');
    expect(elRotuloMasLargo(1200, null)).toBe('Paso 1200 de 1200');
  });

  it('dicen qué se pierde al cambiar el futuro', () => {
    expect(avisoDeFuturo(0)).toBe('Desde aquí la historia sigue de otra manera.');
    expect(avisoDeFuturo(1)).toContain('La decisión que habías tomado');
    expect(avisoDeFuturo(3)).toContain('Las 3 decisiones que habías tomado');
  });

  it('contestan a la apuesta', () => {
    const opciones = ['Una', 'Dos'];
    expect(resultadoDeApuesta(opciones, 1, 1)).toBe('Aciertas: «Dos».');
    expect(resultadoDeApuesta(opciones, 0, 1)).toBe('No es esa: acierta «Dos».');
    expect(resultadoDeApuesta(opciones, 'pasada', 0)).toBe('La respuesta es «Una».');
    for (const apostada of [0, 1, 'pasada'] as const)
      expect(noEsEsa(opciones, 1).length).toBeGreaterThanOrEqual(
        resultadoDeApuesta(opciones, apostada, 1).length,
      );
  });

  it('limitan la pregunta a los pasos que se ven', () => {
    expect(hastaElHorizonte(1)).toBe('En el primer paso.');
    expect(hastaElHorizonte(12)).toBe('En los primeros 12 pasos.');
  });
});
