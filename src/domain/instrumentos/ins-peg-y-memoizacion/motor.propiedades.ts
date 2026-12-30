import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelPeg } from './instrumento.ts';
import { leer } from './lectura.ts';

probarAccionesDelLector(mesaDelPeg, fc.constantFrom('paso', 'acabar'));

/** Textos bien y mal escritos, con las letras que entiende la gramática. */
const texto = fc
  .array(fc.constantFrom('1', '23', '+', '<', 'and', 'or', '(', ')'), { maxLength: 7 })
  .map((p) => p.join(''));

test.prop([texto])(
  'con apuntes se lee lo mismo, y ninguna regla se hace dos veces en una letra',
  (escrito) => {
    const [sin, con] = [leer(escrito, false, 5000), leer(escrito, true)];
    if (sin.llamadas < 5000) expect(con.fin).toBe(sin.fin);
    const hechas = con.vueltas.flatMap(({ empiezan }) =>
      empiezan.map(({ regla, letra }) => `${regla} ${letra}`),
    );
    expect(new Set(hechas).size).toBe(hechas.length);
    expect(con.llamadas).toBeLessThanOrEqual(sin.llamadas);
  },
);
