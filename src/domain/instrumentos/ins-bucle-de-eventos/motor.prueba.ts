import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { mesaDelBucle } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Estado } from './motor.ts';

const TRES = `setTimeout(() => console.log('uno'), 20);
Promise.resolve()
  .then(() => console.log('dos'))
  .then(() => console.log('tres'));
console.log('cuatro');`;

function tras(programa: string, pasos: number): Estado {
  let estado = motor.iniciar({ programa });
  for (let van = 0; van < pasos; van += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = motor.examinar(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}
/** Las tareas de una cola, con lo que dice cada una. */
const cola = (estado: Estado, id: string): readonly string[] =>
  pieza(estado, id).partes.map((parte) => {
    const { nombre, valor } = pieza(estado, parte);
    return `${nombre}: ${valor}`;
  });

describe('las piezas', () => {
  it('al empezar solo está en marcha el programa', () => {
    const estado = tras(TRES, 0);
    expect(cola(estado, 'en-marcha')).toEqual(['El programa: en marcha']);
    for (const vacia of ['microtareas', 'esperan', 'temporizadores'])
      expect(pieza(estado, vacia)).toMatchObject({ valor: 'nada', partes: [] });
    expect(pieza(estado, 'programa').valor).toBe('va por la línea 1');
  });

  it('cada función está donde le corresponde', () => {
    const estado = tras(TRES, 2);
    expect(cola(estado, 'microtareas')).toEqual(['La función de la línea 3: es la siguiente']);
    expect(cola(estado, 'esperan')).toEqual(['La función de la línea 4: espera a la función de la línea 3']);
    expect(cola(estado, 'temporizadores')).toEqual(['La función de la línea 1: a los 20 ms']);
    expect(pieza(estado, 'microtareas').valor).toBe('1 función');
  });

  it('una tarea lleva su número de una cola a otra', () => {
    const [espera] = pieza(tras(TRES, 2), 'esperan').partes;
    const despues = tras(TRES, 5);
    expect(pieza(despues, 'microtareas').partes).toEqual([espera]);
    expect(pieza(tras(TRES, 6), espera ?? '').padre).toBe('en-marcha');
  });

  it('dice cuántas tiene delante', () => {
    const estado = tras(
      `Promise.resolve().then(() => {});\nPromise.resolve().then(() => {});\nPromise.resolve().then(() => {});`,
      3,
    );
    expect(cola(estado, 'microtareas').map((una) => una.split(': ')[1])).toEqual([
      'es la siguiente',
      'tiene 1 delante',
      'tiene 2 delante',
    ]);
  });

  it('lo escrito, renglón a renglón', () => {
    const estado = tras(TRES, 5);
    expect(pieza(estado, 'escrito')).toMatchObject({ valor: '2 líneas', partes: ['escrito/1', 'escrito/2'] });
    expect(pieza(estado, 'escrito/2')).toMatchObject({ valor: 'dos', padre: 'escrito' });
  });

  it('dentro de una función a la que se ha llamado, dice cuál es', () => {
    const estado = tras(`function f() {\n  console.log('a');\n}\nf();`, 1);
    expect(pieza(estado, 'en-marcha').valor).toBe('el programa, dentro de `f`');
    expect(pieza(estado, 'programa').valor).toBe('va por la línea 2');
  });

  it('el reloj', () => {
    expect(pieza(tras(TRES, 7), 'reloj').valor).toBe('0 ms');
    expect(pieza(tras(TRES, 8), 'reloj').valor).toBe('20 ms');
  });
});

describe('lo que hay entre dos pasos', () => {
  it('se iluminan las piezas que cambian', () => {
    const estado = tras(TRES, 1);
    const [suceso] = motor.reducir(estado, { tipo: 'seguir' }).sucesos;
    if (suceso === undefined) throw new Error('No ha contado nada');
    expect(motor.narrar(suceso).piezas).toEqual(
      expect.arrayContaining([
        'programa',
        'microtareas',
        'esperan',
        ...pieza(tras(TRES, 2), 'microtareas').partes,
      ]),
    );
  });
});

describe('las escenas', () => {
  const final = (id: string): Estado => {
    const escena = mesaDelBucle.escenarios.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`No hay ninguna escena ${id}`);
    return tras(escena.configuracion.programa, escena.horizonte);
  };

  it('las letras salen en el orden que da Node', () => {
    expect(final('letras').escrito.join(' ')).toBe('F D E A B C');
    expect(final('dos-cadenas').escrito.join(' ')).toBe('a1 b1 a2 b2');
    expect(final('dos-que-esperan').escrito).toEqual([
      'Ana 1',
      'Luis 1',
      'Ana 2',
      'Luis 2',
      'Ana 3',
      'Luis 3',
      'el temporizador',
    ]);
  });

  it('la cadena que no acaba deja al temporizador sin turno', () => {
    expect(final('sin-fin').escrito).toEqual([]);
    expect(motor.siguiente(final('sin-fin'))).not.toBeNull();
  });
});
