/**
 * Pasa el arnés por cada mesa y cada instrumento del sitio, sin que nadie tenga que pedirlo: basta con
 * que estén en su carpeta. Las acciones que solo trae el lector las prueba cada mesa en sus propias
 * pruebas, con `probarAccionesDelLector`.
 *
 * Aquí se comprueba también que cada obra que citan existe en el catálogo del libro.
 */
import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { registro } from '#ui/laboratorio/registro.ts';
import { sePrueba } from './afectadas.ts';

const { recursos: obras } = await abrirBiblioteca();
const recursos = new Set(obras.keys());

describe('el registro de laboratorios', () => {
  it('encaja con las carpetas', () => {
    expect(registro.defectos.join('\n')).toBe('');
  });
});

for (const { mesas } of registro.laboratorios.values()) {
  for (const [id, mesa] of mesas) if (sePrueba(id)) mesa.usar((suya) => probarMesa(suya, { recursos }));
}
for (const [id, instrumento] of registro.instrumentos) {
  if (sePrueba(id)) instrumento.usar((suyo) => probarMesa(suyo, { recursos }));
}
