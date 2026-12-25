import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelHash } from './instrumento.ts';
import { falsos, motor } from './motor.ts';

probarAccionesDelLector(mesaDelHash, fc.constant({ tipo: 'seguir' }));

const cifra = fc.integer({ min: 0, max: 9 }).map(String);
const cifras = (minimo: number, maximo: number): fc.Arbitrary<string> =>
  fc.string({ unit: cifra, minLength: minimo, maxLength: maximo });

test.prop([cifras(4, 12), cifras(2, 4), fc.integer({ min: 2, max: 9999 })])(
  'para en la primera aparición, y solo compara donde coinciden los restos',
  (texto, patron, divisor) => {
    let estado = motor.iniciar({ texto, patron, divisor });
    while (motor.siguiente(estado) !== null) ({ estado } = motor.reducir(estado, { tipo: 'seguir' }));
    const primera = texto.indexOf(patron);
    const hasta = primera < 0 ? texto.length - patron.length : primera;
    expect(estado.sitio).toBe(hasta);
    const restos = Array.from(
      { length: hasta + 1 },
      (_, i) => Number(texto.slice(i, i + patron.length)) % divisor,
    );
    expect(estado.sitios.map(({ resto }) => resto)).toEqual(restos);
    const iguales = restos.filter((resto) => resto === Number(patron) % divisor).length;
    expect(estado.comparaciones).toBe(iguales);
    expect(falsos(estado)).toBe(iguales - (primera < 0 ? 0 : 1));
  },
);
