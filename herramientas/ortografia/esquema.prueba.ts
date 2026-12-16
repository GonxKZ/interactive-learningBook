import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { leerConEsquema } from './esquema.ts';

const Ficha = z.object({ id: z.string(), partes: z.array(z.object({ titulo: z.string() })) });

describe('leerConEsquema', () => {
  it('devuelve los datos cuando encajan', () => {
    const ficha = { id: 'ms-1', partes: [{ titulo: 'Uno' }] };
    expect(leerConEsquema(Ficha, ficha, 'La ficha')).toEqual(ficha);
  });

  it('dice qué dato no encaja, con su ruta completa', () => {
    const ficha = { id: 'ms-1', partes: [{ titulo: 'Uno' }, { titulo: 2 }] };
    expect(() => leerConEsquema(Ficha, ficha, 'La ficha')).toThrow(
      'La ficha no tiene la forma esperada en «partes.1.titulo».',
    );
  });

  it('enumera todos los datos que no encajan', () => {
    expect(() => leerConEsquema(Ficha, { partes: 'ninguna' }, 'La ficha')).toThrow(
      'La ficha no tiene la forma esperada en «id», «partes».',
    );
  });
});
