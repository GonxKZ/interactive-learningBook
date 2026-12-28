import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelPlanificador } from './instrumento.ts';
import { motor, ocupadas } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

probarAccionesDelLector(mesaDelPlanificador, fc.constant<Accion>({ tipo: 'seguir' }), { historias: 10 });

function acabar(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado))
    ({ estado } = motor.reducir(estado, toca));
  return estado;
}

test.prop([fc.integer({ min: 1, max: 8 }), fc.integer({ min: 1, max: 20 }), fc.integer({ min: 1, max: 3 })])(
  'con una fibra por hilo y otra por cada uno que espera no se para nunca, y se hace todo',
  (hilos, esperan, hijos) => {
    const estado = acabar({
      hilos,
      esperan,
      hijos,
      fibras: hilos + esperan + 1,
      para: 'la-fibra',
      quienes: 'personajes',
    });
    expect([estado.fin, estado.hechos]).toEqual(['acabado', esperan * hijos]);
  },
);

test.prop([fc.integer({ min: 1, max: 8 }), fc.integer({ min: 1, max: 20 }), fc.integer({ min: 1, max: 40 })])(
  'si acaba, no han hecho falta más fibras de las que había, y con una menos de las que hicieron falta se para',
  (hilos, esperan, fibras) => {
    const configuracion: Configuracion = {
      hilos,
      esperan,
      hijos: 2,
      fibras,
      para: 'la-fibra',
      quienes: 'trabajos',
    };
    const estado = acabar(configuracion);
    if (estado.fin !== 'acabado' || estado.maximo <= hilos) return;
    expect(estado.maximo).toBeLessThanOrEqual(fibras);
    expect(acabar({ ...configuracion, fibras: estado.maximo - 1 }).fin).toBe('sin-fibras');
  },
);

test.prop([fc.integer({ min: 1, max: 8 }), fc.integer({ min: 1, max: 20 }), fc.integer({ min: 1, max: 40 })])(
  'en cada turno hay ocupada una fibra por hilo y otra por cada trabajo que espera',
  (hilos, esperan, fibras) => {
    let estado = motor.iniciar({ hilos, esperan, hijos: 2, fibras, para: 'la-fibra', quienes: 'trabajos' });
    for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
      ({ estado } = motor.reducir(estado, toca));
      const conFibra = estado.hilos.filter(({ fibra }) => fibra !== null).length;
      expect(ocupadas(estado)).toBe(conFibra + estado.paradas.length);
    }
  },
);

test.prop([fc.integer({ min: 1, max: 8 }), fc.integer({ min: 1, max: 20 }), fc.integer({ min: 1, max: 3 })])(
  'durmiendo a los hilos se acaba si esperan menos que hilos hay, y si no, no se acaba',
  (hilos, esperan, hijos) => {
    const estado = acabar({ hilos, esperan, hijos, fibras: 1, para: 'el-hilo', quienes: 'trabajos' });
    expect(estado.fin).toBe(esperan < hilos ? 'acabado' : 'dormidos');
    expect(estado.hechos).toBe(esperan < hilos ? esperan * hijos : 0);
  },
);
