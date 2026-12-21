import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { CLASES_DE_DEFECTO } from './defectos.ts';
import { leerDeclaracion } from './excepciones.ts';

const palabra = fc.stringMatching(/^[a-záéíóúñ]{1,10}$/u);
const motivos = fc.array(palabra, { minLength: 3, maxLength: 8 }).map((palabras) => palabras.join(' '));
const clases = fc.constantFrom(...CLASES_DE_DEFECTO.filter((clase) => clase !== 'excepcion'));

describe('excepciones declaradas en el HTML', () => {
  test.prop([fc.array(fc.tuple(clases, motivos), { minLength: 1, maxLength: 4 })])(
    'lo que se escribe bien se lee tal cual, en el mismo orden',
    (lista) => {
      const valor = lista.map(([clase, motivo]) => `permite-${clase}: ${motivo}`).join('; ');
      expect(leerDeclaracion(valor)).toEqual({
        permisos: lista.map(([clase, motivo]) => ({ clase, motivo })),
        errores: [],
      });
    },
  );

  test.prop([clases, fc.array(palabra, { maxLength: 2 })])(
    'un motivo de menos de tres palabras no perdona nada',
    (clase, palabras) => {
      const { permisos, errores } = leerDeclaracion(`permite-${clase}: ${palabras.join(' ')}`);
      expect(permisos).toEqual([]);
      expect(errores).toHaveLength(1);
    },
  );
});
