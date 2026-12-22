import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REGLAS } from '#dominio/prosa/catalogo.ts';

const GUIA = readFileSync('docs/guias/revision-de-estilo.md', 'utf8');

/** Los apartados de la guía que explican una regla: «#### `triada` (aviso)». */
const apartados = [...GUIA.matchAll(/^#### `([a-z-]+)`( \(aviso\))?$/gmu)].map(
  ([, id, aviso]) => `${String(id)}: ${aviso === undefined ? 'error' : 'aviso'}`,
);

describe('la guía de la revisión de estilo', () => {
  it('tiene un apartado por cada regla, con su gravedad, y ninguno de más', () => {
    const reglas = REGLAS.map(({ id, gravedad }) => `${id}: ${gravedad}`);
    expect(apartados.toSorted()).toEqual(reglas.toSorted());
  });
});
