import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { comprobarPrograma, erroresDe } from './rust.ts';
import { mesaDePrestamos as mesa } from './mesa.ts';
import type { Accion } from './tipos.ts';

const { motor } = mesa;
const LINEAS = [
  'let r = &a;',
  'let q = &mut a;',
  'let r = &b[0];',
  'a = 2;',
  'b.push(a);',
  'b.push(b[0]);',
  'println!("{} {}", r, a);',
  '*q = 3;',
  'let c = b;',
  'if a > 1 {',
  'while a > 1 {',
  '} else {',
  '}',
  '{',
  'break;',
  'a +',
  '',
] as const;
const linea = fc.constantFrom(...LINEAS);
const programa = fc
  .array(linea, { maxLength: 9 })
  .map((lineas) => ['fn main() {', 'let mut a = 1;', 'let mut b = vec![1];', ...lineas, '}'].join('\n'));
const donde = fc.integer({ min: 0, max: 14 });
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 5, arbitrary: fc.constant<Accion>({ tipo: 'leer' }) },
  { weight: 2, arbitrary: programa.map((codigo): Accion => ({ tipo: 'escribir', codigo })) },
  fc.constant<Accion>({ tipo: 'desde-el-principio' }),
  fc.record({ tipo: fc.constant('cambiar-linea' as const), linea: donde, texto: linea }),
  fc.record({
    tipo: fc.constantFrom('quitar-linea' as const, 'subir-linea' as const, 'bajar-linea' as const),
    linea: donde,
  }),
  fc.record({
    tipo: fc.constant('reglas' as const),
    reglas: fc.constantFrom('usos' as const, 'llaves' as const),
  }),
);

describe('lo que hace el lector', () => {
  probarAccionesDelLector(mesa, accion, { historias: 60 });
});

describe('un programa cualquiera', () => {
  test.prop([programa])('leído línea a línea o de golpe, acaba igual', (codigo) => {
    let estado = motor.iniciar({ codigo });
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
      estado = motor.reducir(estado, accion).estado;
    const escrito = motor.reducir(motor.iniciar({ codigo: '' }), { tipo: 'escribir', codigo }).estado;
    expect(estado).toEqual(escrito);
  });

  test.prop([programa])('si compila con las reglas de antes, compila con las de ahora', (codigo) => {
    const [antes, ahora] = (['llaves', 'usos'] as const).map((reglas) => comprobarPrograma(codigo, reglas));
    if (antes === undefined || ahora === undefined || 'porque' in antes || 'porque' in ahora) return;
    if (erroresDe(antes).length === 0) expect(erroresDe(ahora)).toEqual([]);
  });

  test.prop([programa])('una línea que no toca nada no cambia lo que dice `rustc`', (codigo) => {
    const cuantos = (escrito: string): number => {
      const veredicto = comprobarPrograma(escrito);
      return 'porque' in veredicto ? -1 : erroresDe(veredicto).length;
    };
    expect(cuantos(codigo.replace(/\}$/u, 'println!("{}", &1);\n}'))).toBe(cuantos(codigo));
  });
});
