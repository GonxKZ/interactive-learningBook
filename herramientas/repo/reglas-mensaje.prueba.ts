import { describe, expect, it } from 'vitest';
import { defectosDeMensaje } from './reglas-mensaje.ts';

describe('defectosDeMensaje', () => {
  it.each([
    'feat: añade el simulador de TLB',
    'fix(lab03): corrige el índice del PDPT',
    'feat(v4-c13): añade el capítulo sobre categorías de valor',
    'refactor(dominio)!: renombra Hito.anio',
    'docs(adr): explica la biblioteca externa\n\nEl motivo es legal: no tenemos permiso de redistribución.',
    "Merge branch 'main' into feat/lab03",
  ])('acepta «%s»', (mensaje) => {
    expect(defectosDeMensaje(mensaje)).toEqual([]);
  });

  it.each([
    ['añade cosas', /tipo\(ámbito\)/],
    ['Feat: mayúscula en el tipo', /tipo\(ámbito\)/],
    ['feat(Lab 03): ámbito con espacios', /tipo\(ámbito\)/],
    ['feat: termina en punto.', /punto/],
    [`feat: ${'x'.repeat(120)}`, /100 caracteres/],
    ['feat: sin línea en blanco\ncuerpo pegado', /línea en blanco/],
  ])('rechaza «%s»', (mensaje, motivo) => {
    expect(defectosDeMensaje(mensaje).join('\n')).toMatch(motivo);
  });

  it.each([
    'feat: algo\n\nCo-Authored-By: Alguien <a@example.com>',
    'feat: algo\n\nco-authored-by: alguien <a@example.com>',
    'feat: algo\n\nGenerated with [Claude Code]',
    "Merge branch 'x'\n\nCo-authored-by: Alguien <a@example.com>",
  ])('nunca admite coautorías ni firmas de herramientas', (mensaje) => {
    expect(defectosDeMensaje(mensaje)).not.toEqual([]);
  });

  it('ignora los comentarios que git añade a la plantilla', () => {
    expect(defectosDeMensaje('feat: algo\n\n# Co-Authored-By: línea comentada por git')).toEqual([]);
  });
});
