import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelFormato } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion } from './motor.ts';

const texto = fc.oneof(
  fc.constantFrom('0,1', '-0', '1/3', '6,5', '250', '1e-40', 'patata', '', '1e999'),
  fc.double({ noNaN: true, noDefaultInfinity: true, min: -300, max: 300 }).map(String),
);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 5, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  { weight: 1, arbitrary: texto.map((escrito): Accion => ({ tipo: 'escribir', texto: escrito })) },
  {
    weight: 2,
    arbitrary: fc.constantFrom('arriba', 'abajo').map((hacia): Accion => ({ tipo: 'vecino', hacia })),
  },
  {
    weight: 2,
    arbitrary: fc
      .tuple(fc.constantFrom('signo', 'exponente', 'fraccion'), fc.integer({ min: -1, max: 9 }))
      .map(([campo, lugar]): Accion => ({ tipo: 'bit', campo, lugar })),
  },
);

probarAccionesDelLector(mesaDelFormato, accion, { historias: 60 });

const configuraciones = fc.record<Configuracion>({
  exponente: fc.integer({ min: 2, max: 8 }),
  fraccion: fc.integer({ min: 1, max: 23 }),
  subnormales: fc.boolean(),
  modo: fc.constantFrom('al-par', 'hacia-cero', 'hacia-arriba', 'hacia-abajo'),
  valor: texto,
});

test.prop([configuraciones, fc.constantFrom('arriba', 'abajo')])(
  'ir al vecino y volver deja los mismos bits, salvo al cruzar el cero',
  (configuracion, hacia) => {
    let estado = motor.iniciar(configuracion);
    for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
      estado = motor.reducir(estado, toca).estado;
    }
    const ida = motor.reducir(estado, { tipo: 'vecino', hacia }).estado;
    // Más allá del infinito no hay adónde ir, y entonces no hay nada que deshacer.
    if (ida === estado) return;
    const vuelta = motor.reducir(ida, {
      tipo: 'vecino',
      hacia: hacia === 'arriba' ? 'abajo' : 'arriba',
    }).estado;
    if (estado.resultado?.orden === '0') expect(vuelta.resultado?.orden).toBe('0');
    else expect(vuelta.resultado?.bits).toEqual(estado.resultado?.bits);
  },
);
