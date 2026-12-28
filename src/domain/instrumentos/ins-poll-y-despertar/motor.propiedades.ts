import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelEjecutor } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constantFrom<Accion>({ tipo: 'preguntar' }, { tipo: 'contestar' }, { tipo: 'acabar' }),
  fc.integer({ min: -1, max: 3 }).map((tarea): Accion => ({ tipo: 'sonar', tarea })),
);
probarAccionesDelLector(mesaDelEjecutor, accion);

const esperas = fc.array(
  fc.integer({ min: 1, max: 10 }).map((uno) => uno * 50),
  { minLength: 1, maxLength: 3 },
);
/** El final de una historia en la que, si puede pasar más de una cosa, elige el azar. */
function acabar(unas: readonly number[], guarda: boolean, azar: readonly number[]): Estado {
  let estado = motor.iniciar({ esperas: unas, guarda });
  for (let paso = 0; !estado.acabado; paso += 1) {
    const puede = motor.alternativas?.(estado) ?? [];
    const suya = puede[(azar[paso % azar.length] ?? 0) % puede.length];
    if (suya === undefined || paso > 100) throw new Error('No acaba');
    estado = motor.reducir(estado, suya).estado;
  }
  return estado;
}
const azar = fc.array(fc.nat(5), { minLength: 1, maxLength: 20 });

test.prop([esperas, azar])(
  'acaban todas, con dos preguntas cada una y en lo que tarda la más lenta',
  (unas, suerte) => {
    const { tareas, ahora, salida } = acabar(unas, true, suerte);
    expect(tareas.map(({ futuro, preguntas }) => [futuro, preguntas])).toEqual(
      unas.map(() => ['acabado', 2]),
    );
    expect(ahora).toBe(Math.max(...unas));
    expect(salida).toHaveLength(2 * unas.length + 1);
  },
);

test.prop([esperas, azar])('acaban en el orden en que suenan sus temporizadores', (unas, suerte) => {
  const nombres = ['las patatas', 'el huevo', 'la salsa'];
  const listas = acabar(unas, true, suerte).salida.filter((linea) => linea.endsWith(': listo'));
  const tardan = listas.map((linea) => unas[nombres.indexOf(linea.replace(': listo', ''))] ?? 0);
  expect(tardan).toEqual(unas.toSorted((una, otra) => una - otra));
});

test.prop([esperas, azar])('sin despertador no acaba ninguna y no pasa el tiempo', (unas, suerte) => {
  const { tareas, ahora } = acabar(unas, false, suerte);
  expect(tareas.every(({ futuro }) => futuro === 'destruido')).toBe(true);
  expect(ahora).toBe(0);
});
