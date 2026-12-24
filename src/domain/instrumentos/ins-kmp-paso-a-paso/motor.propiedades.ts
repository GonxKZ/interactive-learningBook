import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeBuscar } from './instrumento.ts';
import { funcionDeFallo, motor, primeraVez, total } from './motor.ts';

probarAccionesDelLector(mesaDeBuscar, fc.constant({ tipo: 'mirar' }));

const cadena = (minimo: number, maximo: number): fc.Arbitrary<string> =>
  fc.string({ unit: fc.constantFrom('a', 'b', 'c'), minLength: minimo, maxLength: maximo });

test.prop([cadena(8, 20), cadena(1, 6)])('las tres encuentran la primera aparición', (texto, patron) => {
  const configuracion = { texto, patron, conHorspool: true };
  let estado = motor.iniciar(configuracion);
  while (motor.siguiente(estado) !== null) ({ estado } = motor.reducir(estado, { tipo: 'mirar' }));
  const primera = texto.indexOf(patron);
  expect(primeraVez(configuracion)).toBe(primera);
  for (const carril of estado.carriles) {
    expect(carril.fin).toBe(primera < 0 ? 'no-esta' : 'encontrado');
    if (primera >= 0) expect(carril.sitio).toBe(primera);
  }
  const [ingenua, kmp] = estado.carriles.map(total);
  expect(kmp).toBeLessThanOrEqual(2 * texto.length);
  expect(ingenua).toBeLessThanOrEqual(patron.length * (texto.length - patron.length + 1));
});

test.prop([cadena(1, 8)])('la tabla dice lo que mide el borde más largo de cada comienzo', (patron) => {
  funcionDeFallo(patron).forEach((quedan, j) => {
    const comienzo = patron.slice(0, j);
    const bordes = Array.from({ length: j }, (_, largo) => largo).filter((largo) =>
      comienzo.endsWith(patron.slice(0, largo)),
    );
    expect(quedan).toBe(j === 0 ? -1 : Math.max(...bordes));
  });
});
