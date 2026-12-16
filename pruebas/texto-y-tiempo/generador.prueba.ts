import { describe, expect, it } from 'vitest';
import { analizar } from '#dominio/instrumentos/ins-texto-y-tiempo/analisis.ts';
import { escribir, textoPlano } from '#dominio/instrumentos/ins-texto-y-tiempo/texto.ts';
import { generarPrograma } from './generador.ts';

describe('el generador de programas al azar', () => {
  it('da siempre el mismo programa para la misma semilla', () => {
    expect(textoPlano(escribir(generarPrograma(42)))).toEqual(textoPlano(escribir(generarPrograma(42))));
  });

  it('escribe programas que el análisis acepta, en C y en C++', () => {
    const lenguajes = new Set<string>();
    for (let semilla = 1; semilla <= 400; semilla += 1) {
      const programa = generarPrograma(semilla);
      lenguajes.add(programa.lenguaje);
      expect(analizar(programa).errores).toEqual([]);
    }
    expect([...lenguajes].sort()).toEqual(['c', 'cpp']);
  });
});
