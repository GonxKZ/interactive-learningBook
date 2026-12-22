import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('la mesa que se copia de la guía es la misma que se prueba', () => {
  const guia = readFileSync('docs/guias/componentes/laboratorios.md', 'utf8');
  const codigo = readFileSync('src/application/laboratorio/_pruebas/turno.ts', 'utf8');
  expect(guia).toContain(`instrumento.ts\n${codigo}\`\`\``);
});
