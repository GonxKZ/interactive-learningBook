import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { EVIDENCIA_DE_X86, huellaDeX86 } from './evidencia-de-x86.ts';

const COMPARACION = z.object({ huella: z.string() });

it('el ensamblador es el mismo que se comparó con el intérprete', () => {
  const { huella } = COMPARACION.parse(JSON.parse(readFileSync(EVIDENCIA_DE_X86, 'utf8')));
  expect(huella, 'Ejecuta `node pruebas/lenguaje-l/comparar-con-x86.ts 1000`').toBe(huellaDeX86());
});
