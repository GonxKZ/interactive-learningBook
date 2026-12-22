import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { multiplicar, racional } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import { mesaDeLaPrecision } from './instrumento.ts';
import { recuperadoDe } from './lectura.ts';
import { FORMATOS, motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const cual = fc.constantFrom(...FORMATOS);
const lista = fc
  .array(fc.double({ noNaN: true, noDefaultInfinity: true, min: -1e5, max: 1e5 }), {
    minLength: 2,
    maxLength: 8,
  })
  .map((valores) => valores.map(String).join('; '));
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 6, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  { weight: 1, arbitrary: cual.map((elegido): Accion => ({ tipo: 'formato', cual: elegido })) },
  { weight: 1, arbitrary: fc.boolean().map((si): Accion => ({ tipo: 'escalar', si })) },
  {
    weight: 1,
    arbitrary: fc.integer({ min: -1, max: 18 }).map((deCuantos): Accion => ({ tipo: 'agrupar', deCuantos })),
  },
  {
    weight: 1,
    arbitrary: fc
      .oneof(lista, fc.constantFrom('', '1; x', '0; 0; 0'))
      .map((texto): Accion => ({ tipo: 'escribir', texto })),
  },
);

probarAccionesDelLector(mesaDeLaPrecision, accion, { historias: 60 });

function acabar(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado))
    estado = motor.reducir(estado, toca).estado;
  return estado;
}

const milesimas = fc.array(fc.integer({ min: -10_000_000, max: 10_000_000 }), { minLength: 2, maxLength: 8 });
const enTexto = (valores: readonly number[]): string =>
  valores.map((valor) => (valor / 1000).toFixed(3)).join('; ');

test.prop([milesimas, cual, fc.integer({ min: 1, max: 8 })])(
  'con escala, multiplicar toda la lista por ocho multiplica por ocho lo guardado',
  (valores, formato, deCuantos) => {
    const recuperar = (lista: readonly number[]): readonly (Racional | null)[] => {
      const estado = acabar({ valores: enTexto(lista), formato, deCuantos, escalar: true });
      return estado.valores.map((_, lugar) => recuperadoDe(estado, lugar));
    };
    const ocho = racional(8n);
    const antes = recuperar(valores).map((valor) => (valor === null ? null : multiplicar(valor, ocho)));
    expect(antes).not.toContain(null);
    expect(recuperar(valores.map((valor) => valor * 8))).toEqual(antes);
  },
);
