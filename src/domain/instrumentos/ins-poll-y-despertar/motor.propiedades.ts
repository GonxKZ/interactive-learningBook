import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { avisos } from './ejecutor.ts';
import { mesaDelEjecutor } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const tarea = fc.integer({ min: -1, max: 3 });
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constantFrom<Accion>({ tipo: 'preguntar' }, { tipo: 'contestar' }, { tipo: 'acabar' }),
  tarea.map((suya): Accion => ({ tipo: 'sonar', tarea: suya })),
  tarea.map((suya): Accion => ({ tipo: 'avisar', tarea: suya })),
);
probarAccionesDelLector(mesaDelEjecutor, accion);

const esperas = fc.array(
  fc.integer({ min: 1, max: 10 }).map((uno) => uno * 50),
  { minLength: 1, maxLength: 3 },
);
const azar = fc.array(fc.nat(9), { minLength: 1, maxLength: 20 });

/** El final de una historia en la que elige el azar. Los avisos del lector se acaban, y con ellos la historia. */
function acabar(
  configuracion: Parameters<typeof motor.iniciar>[0],
  suerte: readonly number[],
  avisosDelLector = 0,
): Estado {
  let estado = motor.iniciar(configuracion);
  let quedan = avisosDelLector;
  for (let paso = 0; paso < 500; paso += 1) {
    const propias = motor.alternativas?.(estado) ?? [];
    const puede = quedan > 0 ? [...propias, ...avisos(estado)] : propias;
    const suya = puede[(suerte[paso % suerte.length] ?? 0) % puede.length];
    if (suya === undefined) return estado;
    if (suya.tipo === 'avisar') quedan -= 1;
    estado = motor.reducir(estado, suya).estado;
  }
  throw new Error('No acaba');
}

test.prop([esperas, azar])(
  'con sus despertadores acaban todas, con dos preguntas cada una',
  (unas, suerte) => {
    const { tareas, ahora, salida } = acabar({ esperas: unas, sinAviso: [] }, suerte);
    expect(tareas.map(({ futuro, preguntas }) => [futuro, preguntas])).toEqual(
      unas.map(() => ['acabado', 2]),
    );
    expect(ahora).toBe(Math.max(...unas));
    expect(salida).toHaveLength(2 * unas.length + 1);
  },
);

test.prop([esperas, azar, fc.integer({ min: 1, max: 6 })])(
  'los avisos de más solo cuestan preguntas: se escribe lo mismo',
  (unas, suerte, cuantos) => {
    const { tareas, salida } = acabar({ esperas: unas, sinAviso: [] }, suerte, cuantos);
    expect(tareas.every(({ futuro }) => futuro === 'acabado')).toBe(true);
    expect(salida.toSorted()).toEqual(acabar({ esperas: unas, sinAviso: [] }, [0]).salida.toSorted());
    const preguntas = tareas.reduce((van, una) => van + una.preguntas, 0);
    expect(preguntas).toBeLessThanOrEqual(2 * unas.length + cuantos);
  },
);

test.prop([esperas, azar])(
  'sin despertador se queda esperando la que no lo dejó, y las demás acaban',
  (unas, suerte) => {
    const { tareas, acabado } = acabar({ esperas: unas, sinAviso: [0] }, suerte);
    expect(tareas.map(({ futuro }) => futuro)).toEqual(
      unas.map((_, numero) => (numero === 0 ? 'esperando' : 'acabado')),
    );
    expect(acabado).toBe(false);
  },
);
