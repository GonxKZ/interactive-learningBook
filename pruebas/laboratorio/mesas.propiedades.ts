/**
 * Pasa el arnés por cada mesa y cada instrumento del sitio, sin que nadie tenga que pedirlo: basta con
 * que estén en su carpeta. Las acciones que solo trae el lector las prueba cada mesa en sus propias
 * pruebas, con `probarAccionesDelLector`.
 */
import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { registro } from '#ui/laboratorio/registro.ts';

describe('el registro de laboratorios', () => {
  it('encaja con las carpetas', () => {
    expect(registro.defectos.join('\n')).toBe('');
  });
});

for (const { mesas } of registro.laboratorios.values()) {
  for (const mesa of mesas.values()) mesa.usar((suya) => probarMesa(suya));
}
for (const instrumento of registro.instrumentos.values()) instrumento.usar((suyo) => probarMesa(suyo));
