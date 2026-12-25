import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLASES_DE_DEFECTO, EXPLICACIONES, esClaseDeDefecto } from './defectos.ts';

/** La guía para autores: cada aviso del informe tiene que estar explicado allí. */
const GUIA = readFileSync(new URL('../../../docs/guias/auditoria-visual.md', import.meta.url), 'utf8');

describe('clases de defecto', () => {
  it('cada una tiene su apartado en la guía, con el mismo título que el informe', () => {
    const sinApartado = CLASES_DE_DEFECTO.filter(
      (clase) => !GUIA.includes(`### ${EXPLICACIONES[clase].titulo} (\`${clase}\`)`),
    );
    expect(sinApartado).toEqual([]);
  });

  it('la guía no explica clases que la auditoría no tiene', () => {
    const explicadas = [...GUIA.matchAll(/^### .+ \(`([a-z-]+)`\)$/gmu)].map(([, clase]) => clase ?? '');
    expect(explicadas.filter((clase) => !esClaseDeDefecto(clase))).toEqual([]);
  });
});
