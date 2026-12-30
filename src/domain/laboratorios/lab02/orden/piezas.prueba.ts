import { describe, expect, it } from 'vitest';
import { todasLasPiezas } from '../comun/piezas.ts';
import { escenariosDeOrden } from './escenarios.ts';
import { motorDeOrden } from './motor.ts';
import { examinar, piezas } from './piezas.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const CONFIGURACION: Configuracion = {
  modelo: 'tso',
  variables: ['x', 'y'],
  programas: [
    [
      { tipo: 'escribir', variable: 0, valor: 1 },
      { tipo: 'escribir', variable: 0, valor: 2 },
      { tipo: 'leer', variable: 0, registro: 'r1' },
      { tipo: 'barrera' },
    ],
    [
      { tipo: 'leer', variable: 0, registro: 'r2' },
      { tipo: 'intercambiar', variable: 1, valor: 3, registro: 'r3' },
    ],
  ],
  alFinal: [1],
  conCaches: false,
  guion: [],
};

const tras = (configuracion: Configuracion, ...pasos: readonly string[]): Estado =>
  pasos.reduce((estado, paso) => {
    const accion: Accion = {
      tipo: paso.startsWith('sale') ? 'vaciar' : 'ejecutar',
      nucleo: Number(paso.at(-1)),
    };
    return motorDeOrden.reducir(estado, accion).estado;
  }, motorDeOrden.iniciar(configuracion));

const valores = (estado: Estado, ...ids: readonly string[]): readonly (string | undefined)[] =>
  ids.map((id) => examinar(estado, id)?.valor);

describe('una escritura', () => {
  it('es la misma pieza en el búfer y en la memoria: solo cambia dónde está', () => {
    const espera = tras(CONFIGURACION, 'avanza 0', 'avanza 0');
    expect(examinar(espera, 'nucleo-0/bufer')).toMatchObject({
      valor: '2 escrituras',
      partes: ['escritura-0-0', 'escritura-0-1'],
    });
    expect(examinar(espera, 'escritura-0-1')).toMatchObject({
      padre: 'nucleo-0/bufer',
      nombre: '`x = 2`',
      valor: 'espera, la 2.ª en salir',
    });
    const fuera = tras(CONFIGURACION, 'avanza 0', 'avanza 0', 'sale 0');
    // El núcleo 0 ya ha hecho `x = 2`, y es eso lo que lee.
    expect(examinar(fuera, 'escritura-0-0')).toMatchObject({
      padre: 'memoria/x',
      valor: 'la ven todos menos el 0',
    });
    expect(examinar(fuera, 'memoria/x')).toMatchObject({ valor: '1', partes: ['escritura-0-0'] });
  });

  it('desaparece cuando otra ocupa su sitio, y no existe antes de hacerse', () => {
    const estado = tras(CONFIGURACION, 'avanza 0', 'avanza 0', 'sale 0', 'sale 0');
    expect(examinar(estado, 'escritura-0-0')).toBeNull();
    expect(examinar(estado, 'escritura-0-1')).toMatchObject({ padre: 'memoria/x' });
    expect(examinar(estado, 'escritura-1-1')).toBeNull();
    expect(examinar(estado, 'escritura-0-2')).toBeNull();
  });

  it('con las cachés delante, va a la de quien la ha hecho', () => {
    const estado = tras({ ...CONFIGURACION, conCaches: true }, 'avanza 0', 'sale 0');
    expect(examinar(estado, 'escritura-0-0')).toMatchObject({ padre: 'nucleo-0/cache/x' });
    expect(valores(estado, 'nucleo-0/cache/x', 'nucleo-1/cache/x', 'memoria/x')).toEqual([
      'M, vale 1',
      'no la tiene',
      '0, atrasada',
    ]);
  });
});

describe('un núcleo', () => {
  it('dice por dónde va y qué lo tiene parado', () => {
    const estado = tras(CONFIGURACION, 'avanza 0', 'avanza 0', 'avanza 0');
    expect(valores(estado, 'nucleo-0', 'nucleo-1')).toEqual([
      'espera a que se vacíe su búfer',
      'puede avanzar',
    ]);
    expect(
      valores(
        estado,
        'nucleo-0/programa',
        'nucleo-0/programa/2',
        'nucleo-0/programa/3',
        'nucleo-1/programa/1',
      ),
    ).toEqual(['3 de 4', 'hecha', 'espera al búfer', 'pendiente']);
    expect(valores(tras(CONFIGURACION, 'avanza 1', 'avanza 1'), 'nucleo-1')).toEqual(['ha terminado']);
  });

  it('dice de dónde ha salido cada registro', () => {
    const estado = tras(CONFIGURACION, 'avanza 1', 'avanza 0', 'avanza 0', 'avanza 0');
    expect(examinar(estado, 'nucleo-0/r1')).toMatchObject({
      valor: '2',
      explicacion: 'Lo tomó de su propio búfer, cuando nadie más podía verlo.',
      relaciones: [{ tipo: 'copia', hacia: 'escritura-0-1' }],
    });
    expect(examinar(estado, 'nucleo-1/r2')).toMatchObject({
      valor: '0',
      explicacion: 'Lo leyó en la memoria antes de que llegara ninguna escritura.',
      relaciones: [],
    });
    expect(valores(estado, 'nucleo-1/r3')).toEqual(['sin leer']);
  });

  it('sin búferes no enseña ninguno', () => {
    const estado = tras({ ...CONFIGURACION, modelo: 'sc' });
    expect(examinar(estado, 'nucleo-0')?.partes).toEqual(['nucleo-0/programa', 'nucleo-0/r1']);
    expect(examinar(estado, 'nucleo-0/bufer')).toBeNull();
  });
});

describe('el tablero', () => {
  it('tiene un hueco por final imaginable y no dice cuáles no salen hasta que están los demás', () => {
    const [, , , aviso] = escenariosDeOrden;
    const empieza = motorDeOrden.iniciar(aviso?.configuracion ?? CONFIGURACION);
    expect(examinar(empieza, 'finales')).toMatchObject({
      valor: '0 de 4',
      partes: ['finales/0-0', 'finales/0-1', 'finales/1-0', 'finales/1-1'],
    });
    expect(valores(empieza, 'finales/1-0')).toEqual(['en blanco']);
    const lleno: Estado = {
      ...empieza,
      conseguidos: [
        [0, 0],
        [0, 1],
        [1, 1],
      ],
    };
    expect(examinar(empieza, 'finales')?.explicacion).toContain('Puede que alguno no salga nunca.');
    expect(examinar(lleno, 'finales')?.explicacion).toBe(
      'Tienes todos los que pueden salir. Los huecos que quedan en blanco no salen en ningún orden.',
    );
    expect(examinar(lleno, 'finales/1-1')).toMatchObject({
      valor: 'conseguido',
      explicacion: 'Es el 3.º que has conseguido.',
    });
  });
});

describe('todas las piezas de todas las escenas', () => {
  it.each(escenariosDeOrden)('$id: cada parte existe y dice quién es su padre', ({ configuracion }) => {
    let estado = motorDeOrden.iniciar(configuracion);
    for (
      let accion = motorDeOrden.siguiente(estado);
      accion !== null;
      accion = motorDeOrden.siguiente(estado)
    ) {
      for (const pieza of todasLasPiezas({ piezas, examinar }, estado).values()) {
        for (const parte of pieza.partes) expect(examinar(estado, parte)?.padre).toBe(pieza.id);
      }
      estado = motorDeOrden.reducir(estado, accion).estado;
    }
  });

  it('lo que no existe no se puede mirar', () => {
    const estado = motorDeOrden.iniciar(CONFIGURACION);
    for (const id of [
      '',
      'nucleo-2',
      'nucleo-00',
      'nucleo-0-1',
      'nucleo-0/cache',
      'nucleo-0/r2',
      'nucleo-0/bufer/0',
      'nucleo-0/programa/4',
      'nucleo-0/programa/0/0',
      'escritura-0',
      'escritura-0-0/x',
      'memoria/z',
      'memoria/x/y',
      'finales/9-9-9-9',
      'otra-cosa',
    ]) {
      expect(examinar(estado, id), id).toBeNull();
    }
  });
});
