import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { mesaDeLaMpu } from './instrumento.ts';
import { estropeadas, particulaDe } from './memoria.ts';
import { motor } from './motor.ts';
import { defectoDeSitio, principioDeLosPuntos } from './programa.ts';

const variable = fc.integer({ min: 0, max: 2048 }).map((palabra) => 0x20000000 + palabra * 4);
const pila = fc.integer({ min: 0, max: 1024 }).map((par) => 0x20000000 + par * 8);
const base = fc.integer({ min: -2, max: 260 }).map((n) => 0x20000000 + n * 32);

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  fc.oneof(
    fc.record({
      tipo: fc.constant('colocar' as const),
      que: fc.constantFrom('caja' as const, 'quietas' as const),
      en: fc.oneof(variable, fc.integer()),
    }),
    fc.record({ tipo: fc.constant('colocar' as const), que: fc.constant('pila' as const), en: pila }),
    fc.record({
      tipo: fc.constant('poner-region' as const),
      base,
      tamano: fc.constantFrom(32, 64, 1024, 48, 0, 2 ** 32),
    }),
    fc.constant<Accion>({ tipo: 'quitar-region' }),
  ),
);

probarAccionesDelLector(mesaDeLaMpu, accion, { historias: 15 });

const configuracion: fc.Arbitrary<Configuracion> = fc
  .record({ caja: variable, quietas: variable, pila })
  .filter((sitios) => defectoDeSitio(sitios) === null)
  .map((sitios) => ({ ...sitios, guardia: null }));

function acabar(suya: Configuracion): Estado {
  let estado = motor.iniciar(suya);
  for (let paso = motor.siguiente(estado); paso !== null; paso = motor.siguiente(estado)) {
    estado = motor.reducir(estado, paso).estado;
  }
  return estado;
}

test.prop([configuracion], { numRuns: 30 })(
  'si la pantalla empieza por debajo de la SRAM, falla en la primera escritura y no estropea nada',
  (suya) => {
    const desde = principioDeLosPuntos(suya.pila);
    fc.pre(desde < 0x20000000);
    expect(acabar(suya).fallo).toEqual({ clase: 'nadie', direccion: desde, estropeadas: 0 });
  },
);

const conLaPilaArriba = configuracion.map((suya) => ({ ...suya, pila: 0x20002000 }));

test.prop([conLaPilaArriba], { numRuns: 20 })(
  'las partículas que cuenta main como quietas son siempre partículas que ha estropeado la pantalla',
  (suya) => {
    fc.pre(defectoDeSitio(suya) === null);
    const estado = acabar(suya);
    fc.pre(estado.fallo === null);
    const malas = estropeadas(estado);
    const quietas = malas.filter((numero) => particulaDe(estado.sram, suya, numero)?.sentido === 0);
    expect(malas.length).toBeGreaterThan(0);
    expect(estado.cuenta).toBe(quietas.length);
  },
);
