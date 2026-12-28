import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { alineacionDe, disposicionDe, MIDE, tamanoDe } from './disposicion.ts';
import { FORMAS, TIPOS } from './estado.ts';
import type { Accion } from './estado.ts';
import { mesaDeTamanos } from './instrumento.ts';

probarAccionesDelLector(mesaDeTamanos, fc.constant<Accion>({ tipo: 'poner' }));

const partes = fc.array(fc.constantFrom(...TIPOS), { minLength: 1, maxLength: 3 });

test.prop([fc.constantFrom(...FORMAS), partes])(
  'los trozos llegan hasta el final sin dejar nada fuera, y el total está alineado',
  (forma, suyas) => {
    const configuracion = { forma, partes: suyas };
    const total = tamanoDe(configuracion);
    expect(total % alineacionDe(configuracion)).toBe(0);
    expect(Math.max(...disposicionDe(configuracion).map(({ desde, mide }) => desde + mide))).toBe(total);
  },
);

test.prop([partes])(
  'una suma nunca mide menos que su parte más grande, ni más que todas juntas y el índice',
  (suyas) => {
    const suma = tamanoDe({ forma: 'variant', partes: suyas });
    const grande = Math.max(...suyas.map((tipo) => MIDE[tipo].bytes));
    expect(suma).toBeGreaterThan(grande);
    expect(suma).toBeLessThanOrEqual(grande + alineacionDe({ forma: 'variant', partes: suyas }));
  },
);
