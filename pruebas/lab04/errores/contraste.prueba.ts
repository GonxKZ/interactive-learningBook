/**
 * La mesa `errores` contra lo que contestaron los sanitizadores la última vez que se pasó el contraste
 * (`contraste.json`). Aquí no se compila nada: se repiten los programas de las escenas y unos cuantos al
 * azar, con las mismas semillas, y se comparan con lo guardado.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { EleccionDeProteccion } from '#dominio/laboratorios/lab04/errores/protecciones.ts';
import { generarPrograma, predecir, programasDeLasEscenas } from './historias.ts';

const CONTRASTE = z.object({
  semilla: z.number().int(),
  programas: z.number().int(),
  distintas: z.number().int(),
  gcc: z.string(),
  clang: z.string(),
  avisos: z.record(z.string(), z.number().int()),
  medidas: z.record(z.string(), z.array(z.string())),
});
const ELECCIONES: Readonly<Record<string, EleccionDeProteccion>> = {
  confiado: { clase: 'nada' },
  'asan-gcc': { clase: 'sombra', cuarentena: true },
  'asan-sin-cuarentena': { clase: 'sombra', cuarentena: false },
  msan: { clase: 'valores' },
};

describe('la mesa errores frente a los sanitizadores', () => {
  const contraste = CONTRASTE.parse(
    JSON.parse(readFileSync(new URL('contraste.json', import.meta.url), 'utf8')),
  );

  it('se contrastó con las versiones que dice la ficha, y ningún programa salió distinto', () => {
    expect(contraste.programas).toBeGreaterThanOrEqual(400);
    expect(contraste.distintas).toBe(0);
    expect(contraste.gcc).toContain(' 15.');
    expect(contraste.clang).toContain(' 21.');
  });

  it('en el contraste salieron todos los avisos', () => {
    for (const aviso of [
      'asan-gcc !heap-use-after-free',
      'asan-gcc !heap-buffer-overflow',
      'asan-gcc !double-free',
      'asan-gcc directa',
      'asan-gcc indirecta',
      'asan-sin-cuarentena !bad-free',
      'msan !use-of-uninitialized-value',
      'msan !SEGV',
      'asan-gcc !null-deref',
      'confiado !terreno',
    ]) {
      expect([aviso, (contraste.avisos[aviso] ?? 0) >= 5]).toEqual([aviso, true]);
    }
  });

  it.each(Object.keys(ELECCIONES))('%s: cada línea da lo mismo que dio', (nombre) => {
    const eleccion = ELECCIONES[nombre] ?? { clase: 'nada' };
    const medidas = contraste.medidas[nombre] ?? [];
    const escenas = programasDeLasEscenas();
    expect(medidas.length).toBeGreaterThan(escenas.length + 20);
    medidas.forEach((medida, indice) => {
      const programa = escenas[indice] ?? generarPrograma(contraste.semilla + indice - escenas.length);
      expect(predecir(programa, eleccion)).toBe(medida);
    });
  });
});
