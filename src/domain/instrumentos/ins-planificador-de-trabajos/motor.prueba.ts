/** Cuántas fibras llegan a hacer falta y cuándo se duermen todos, contra lo que imprimen los ejemplos del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
function salidaDe(ejemplo: string, paso: string): string {
  const archivo = `ejemplos/trabajos-del-fotograma/${ejemplo}/resultados.json`;
  const { pasos } = guardado.parse(JSON.parse(readFileSync(archivo, 'utf8')));
  return pasos.find(({ id }) => id === paso)?.salida ?? '';
}
const salida = salidaDe('trabajos', 'fibras');

const SEIS: Configuracion = {
  hilos: 6,
  fibras: 13,
  esperan: 6,
  hijos: 2,
  para: 'la-fibra',
  quienes: 'trabajos',
};
const FOTOGRAMA: Configuracion = {
  hilos: 8,
  fibras: 29,
  esperan: 20,
  hijos: 3,
  para: 'la-fibra',
  quienes: 'personajes',
};
const DORMIDOS: Configuracion = { ...SEIS, para: 'el-hilo' };

function acabar(configuracion: Configuracion): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, toca);
    dicho.push(paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' '));
    ({ estado } = paso);
  }
  return { estado, dicho };
}

describe('las fibras que hacen falta', () => {
  it.each(
    [
      ...salida.matchAll(/^(\d+) hilos, (\d+) trabajos que esperan: (\d+) hijos hechos, (\d+) fibras$/gmu),
    ].map(([, ...cifras]) => cifras.map(Number)),
  )(
    'con %i hilos y %i que esperan salen los números del capítulo',
    (hilos = 0, esperan = 0, hechos, fibras) => {
      const { estado } = acabar({ ...SEIS, hilos, esperan, fibras: 40 });
      expect([estado.fin, estado.hechos, estado.maximo]).toEqual(['acabado', hechos, fibras]);
    },
  );

  it('con las doce que tenía el último, se para', () => {
    const [, tenia = ''] = /no quedan fibras: las (\d+) están ocupadas/u.exec(salida) ?? [];
    expect(acabar({ ...SEIS, fibras: Number(tenia) }).estado.fin).toBe('sin-fibras');
    expect(acabar(SEIS).estado.fin).toBe('acabado');
  });

  it('en el fotograma del ejercicio son 29, y con 28 se para', () => {
    expect(acabar({ ...FOTOGRAMA, fibras: 28 }).estado.fin).toBe('sin-fibras');
    const { estado } = acabar(FOTOGRAMA);
    expect([estado.fin, estado.maximo, estado.hechos]).toEqual(['acabado', 29, 60]);
  });
});

describe('si quien espera duerme a su hilo', () => {
  const lineas = salidaDe('esperar', 'bloquea').trim().split('\n');

  it('pasa lo que imprime el ejemplo, con uno, con cinco y con seis', () => {
    const dice = (esperan: number): string => {
      const { estado } = acabar({ ...DORMIDOS, esperan });
      const como =
        estado.fin === 'acabado'
          ? `${String(estado.hechos)} hijos hechos`
          : `${String(estado.paradas.length)} hilos dormidos y ${String(estado.cola.length)} hijos en la cola`;
      return `6 hilos, ${String(esperan)} trabajos que esperan: ${como}`;
    };
    expect([1, 5, 6].map(dice)).toEqual(lineas);
  });

  it('los seis se duermen en el primer turno', () => {
    expect(acabar(DORMIDOS).dicho).toEqual([
      'Seis hilos cogen un trabajo cada uno, lanzan dos hijos y se duermen hasta que acaben. No queda ninguno despierto, y en la cola hay 12 hijos. No acaba nunca.',
    ]);
  });

  it('con cinco queda uno, y le va ayudando el que se despierta', () => {
    const { dicho } = acabar({ ...DORMIDOS, esperan: 5 });
    expect(dicho.slice(0, 4)).toEqual([
      'Cinco hilos cogen un trabajo cada uno, lanzan dos hijos y se duermen hasta que acaben. El otro no tiene nada que hacer.',
      'Un hilo hace un hijo. Los demás siguen dormidos.',
      'Un hilo hace un hijo. Los demás siguen dormidos.',
      'Un trabajo ya tiene todos sus hijos. Su hilo se despierta y lo acaba. Un hilo hace un hijo. Los demás siguen dormidos.',
    ]);
    expect(dicho.at(-1)).toMatch(
      /Ya han acabado los cinco trabajos\. Ha llegado a haber cinco hilos dormidos a la vez\.$/u,
    );
  });

  it('la ficha de un hilo dormido dice a quién espera', () => {
    const { estado } = acabar(DORMIDOS);
    expect(motor.examinar(estado, 'fibras')?.valor).toBe('6 de 6');
    expect(motor.examinar(estado, 'hilo/3')?.explicacion).toBe(
      'Duerme con el trabajo 3 a medias en su pila. Le faltan 2, y él no los puede hacer.',
    );
    expect(motor.examinar(estado, 'fibra/7')).toBeNull();
  });
});

describe('lo que se cuenta', () => {
  it('seis trabajos que esperan', () => {
    expect(acabar(SEIS).dicho).toEqual([
      'El hilo 1 lanza seis trabajos y tiene que esperarlos. Deja su fibra en la lista y coge otra. Los demás no tienen nada que hacer.',
      'Seis hilos cogen un trabajo cada uno, lanzan dos hijos y tienen que esperarlos. Hay 13 fibras ocupadas.',
      'Seis hilos hacen un hijo cada uno.',
      'Tres trabajos ya tienen todos sus hijos, y acaban. Tres hilos hacen un hijo cada uno.',
      'Un trabajo ya tiene todos sus hijos, y acaba. Tres hilos hacen un hijo cada uno. Los demás no tienen nada que hacer.',
      'Dos trabajos ya tienen todos sus hijos, y acaban. Los demás no tienen nada que hacer.',
      'El que los lanzó ya los tiene todos, y acaba. Han llegado a hacer falta 13 fibras.',
    ]);
  });

  it('y lo que pasa si falta una fibra', () => {
    expect(acabar({ ...FOTOGRAMA, fibras: 28 }).dicho.at(-1)).toBe(
      'Tres hilos cogen un personaje cada uno, lanzan tres rayos y tienen que esperarlos. El hilo 4 coge otro y también tendría que esperar, pero las 28 fibras están ocupadas. El programa se rinde.',
    );
  });

  it('con tantas fibras como hilos no puede esperar ni el que empieza', () => {
    expect(acabar({ ...FOTOGRAMA, fibras: 8 }).dicho).toEqual([
      'El hilo 1 empieza el fotograma, lanza 20 personajes y tendría que esperarlos, pero las 8 fibras están ocupadas. El programa se rinde.',
    ]);
    expect(acabar({ ...SEIS, fibras: 6 }).dicho).toEqual([
      'El hilo 1 lanza seis trabajos y tendría que esperarlos, pero las 6 fibras están ocupadas. El programa se rinde.',
    ]);
  });
});

it('con uno solo, y con menos fibras que hilos, las frases también concuerdan', () => {
  const { dicho } = acabar({ ...SEIS, hilos: 1, esperan: 1, fibras: 3 });
  expect(dicho[0]).toBe(
    'El hilo 1 lanza un trabajo y tiene que esperarlo. Deja su fibra en la lista y coge otra.',
  );
  expect(dicho.at(-1)).toBe('El que lo lanzó ya lo tiene, y acaba. Han llegado a hacer falta 3 fibras.');
  const { estado } = acabar({ ...SEIS, hilos: 2, fibras: 1 });
  expect(motor.examinar(estado, 'fibras')?.explicacion).toBe(
    'De los hilos son 1, y de los trabajos que esperan, 0. Lo más que ha habido ocupadas a la vez: 1.',
  );
  expect(motor.examinar(estado, 'hilo/2')?.explicacion).toContain('No le ha tocado ninguna fibra');
});
