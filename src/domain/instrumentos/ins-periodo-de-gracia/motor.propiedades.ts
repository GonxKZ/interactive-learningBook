import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { Manera } from './espera.ts';
import { mesaDeLaEspera } from './instrumento.ts';
import { DIBUJOS, estabaEn, INSTANTES, lecturasDe } from './lecturas.ts';
import type { NombreDeDibujo } from './lecturas.ts';
import type { Configuracion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDeLaEspera;

function historia(configuracion: Configuracion) {
  const pasos: { readonly estado: Estado; readonly dichos: readonly string[] }[] = [];
  let estado = motor.iniciar(configuracion);
  while (motor.siguiente(estado) !== null) {
    const paso = motor.reducir(estado, { tipo: 'avanza' });
    estado = paso.estado;
    pasos.push({ estado, dichos: paso.sucesos.map((suceso) => motor.narrar(suceso).texto) });
  }
  return { estado, pasos };
}

const con = (
  dibujo: NombreDeDibujo,
  retirado: number,
  manera: Manera = 'los-que-estaban',
): ReturnType<typeof historia> => historia({ dibujo, retirado, manera });

/** Lo que se dice al llegar a un instante. */
const alLlegarAl = (instante: number, { pasos }: ReturnType<typeof historia>): readonly string[] =>
  pasos.find(({ estado }) => estado.ahora === instante)?.dichos ?? [];

const DIBUJO = fc.constantFrom<NombreDeDibujo>('capitulo', 'ejercicio', 'sin-parar');
const INSTANTE = fc.integer({ min: 1, max: INSTANTES - 1 });

describe('los dibujos', () => {
  it('tienen todos los mismos instantes, y los corchetes se cierran', () => {
    for (const { lineas } of Object.values(DIBUJOS)) {
      for (const [, linea] of lineas) expect(linea).toHaveLength(INSTANTES);
    }
    expect(lecturasDe('capitulo').map(({ quien, desde, hasta }) => [quien, desde, hasta])).toEqual([
      ['Ana', 2, 8],
      ['Ana', 15, 20],
      ['Blas', 0, 3],
      ['Blas', 9, 12],
      ['Carla', 4, 17],
      ['Diego', 10, 15],
    ]);
  });

  it('en el que no paran de llegar siempre hay alguien', () => {
    const lecturas = lecturasDe('sin-parar');
    for (let instante = 0; instante < INSTANTES; instante++) {
      expect(lecturas.some((lectura) => estabaEn(lectura, instante))).toBe(true);
    }
  });
});

describe('cuándo se libera', () => {
  it('en los dos dibujos del capítulo, cuando dice el programa', () => {
    expect(con('capitulo', 6).estado.liberado).toBe(17);
    expect(con('ejercicio', 9).estado.liberado).toBe(19);
  });

  it('retirar más tarde no siempre es liberar más tarde', () => {
    expect([1, 6, 11, 16, 18].map((retirado) => con('capitulo', retirado).estado.liberado)).toEqual([
      ...[3, 17, 17, 20, 20],
    ]);
  });

  it('si no hay nadie dentro, en el acto', () => {
    const vacio = con('capitulo', 21);
    expect(vacio.estado.liberado).toBe(21);
    expect(alLlegarAl(21, vacio)).toEqual([
      'En el 21 se ponen los precios nuevos y se retiran los viejos. Dentro no hay nadie.',
      'Ya no queda nadie de los que estaban, y los viejos se liberan en el 21.',
    ]);
  });

  it('esperando a que no quede nadie, si no paran de llegar no se libera', () => {
    expect(con('sin-parar', 6).estado.liberado).toBe(10);
    expect(con('sin-parar', 6, 'nadie-dentro').estado.liberado).toBeNull();
    expect(con('capitulo', 6, 'nadie-dentro').estado.liberado).toBe(20);
  });

  propiedad.prop([DIBUJO, INSTANTE])(
    'cuando acaba la última de las que estaban, hecho de otra manera que el motor',
    (dibujo, retirado) => {
      const finales = lecturasDe(dibujo)
        .filter((lectura) => estabaEn(lectura, retirado))
        .map(({ hasta }) => hasta ?? Infinity);
      const fin = Math.max(retirado, ...finales);
      expect(con(dibujo, retirado).estado.liberado).toBe(fin === Infinity ? null : fin);
    },
  );

  propiedad.prop([DIBUJO, INSTANTE])(
    'esperar a que no quede nadie no libera nunca antes',
    (dibujo, retirado) => {
      const [una, otra] = [con(dibujo, retirado).estado, con(dibujo, retirado, 'nadie-dentro').estado];
      expect(otra.liberado ?? Infinity).toBeGreaterThanOrEqual(una.liberado ?? Infinity);
    },
  );
});

describe('cómo se cuenta', () => {
  it('quién entra, quién sale y quién falta', () => {
    const capitulo = con('capitulo', 6);
    expect(alLlegarAl(2, capitulo)).toEqual(['Ana entra en el 2 y coge los precios que hay.']);
    expect(alLlegarAl(6, capitulo)).toEqual([
      'En el 6 se ponen los precios nuevos y se retiran los viejos. Dentro están Ana y Carla, que podrían tenerlos.',
    ]);
    expect(alLlegarAl(8, capitulo)).toEqual(['Ana sale en el 8. Todavía está Carla.']);
    // Blas sale en el 12, pero a él no se le esperaba.
    expect(alLlegarAl(12, capitulo)).toEqual(['Blas sale en el 12.']);
    expect(alLlegarAl(15, capitulo)).toEqual([
      'Ana entra en el 15 y encuentra los precios nuevos.',
      'Diego sale en el 15.',
    ]);
    expect(alLlegarAl(17, capitulo)).toEqual([
      'Carla sale en el 17.',
      'Ya no queda nadie de los que estaban, y los viejos se liberan en el 17.',
    ]);
    // Ana sigue dentro cuando se liberan, y sale después.
    expect(alLlegarAl(20, capitulo)).toEqual(['Ana sale en el 20.']);
  });

  it('los que hacen lo mismo a la vez van en una frase', () => {
    const sinParar = con('sin-parar', 6, 'nadie-dentro');
    expect(alLlegarAl(8, sinParar)).toEqual(['Blas y Diego salen en el 8. Todavía está Carla.']);
    expect(alLlegarAl(19, sinParar)).toEqual([
      'Ana y Diego entran en el 19 y encuentran los precios nuevos.',
    ]);
    expect(alLlegarAl(20, sinParar)).toEqual(['Blas y Carla salen en el 20. Todavía están Ana y Diego.']);
    expect(alLlegarAl(20, con('capitulo', 6, 'nadie-dentro'))).toEqual([
      'Ana sale en el 20.',
      'Dentro no queda nadie, y los viejos se liberan en el 20.',
    ]);
    // La del 3 de Blas es la única que estaba.
    expect(alLlegarAl(1, con('capitulo', 1))).toEqual([
      'En el 1 se ponen los precios nuevos y se retiran los viejos. Dentro está Blas, que podría tenerlos.',
    ]);
  });

  it('adónde se pasa, y qué ocurre si no queda nada', () => {
    const inicio = motor.iniciar({ dibujo: 'capitulo', retirado: 6, manera: 'los-que-estaban' });
    expect(motor.describir({ tipo: 'avanza' }, inicio)).toBe('Pasar al instante 2');
    const { estado } = con('capitulo', 6);
    expect(motor.describir({ tipo: 'avanza' }, estado)).toBe('Seguir adelante');
    const { sucesos, estado: igual } = motor.reducir(estado, { tipo: 'avanza' });
    expect(igual).toBe(estado);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['El dibujo no llega más lejos.']);
    expect(motor.reloj?.describir(motor.reloj.momento(inicio))).toBe('instante 0');
  });
});

describe('las piezas', () => {
  const capitulo = con('capitulo', 6);
  const en = (instante: number): Estado =>
    capitulo.pasos.find(({ estado }) => estado.ahora === instante)?.estado ?? capitulo.estado;
  const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

  it('cada lectura dice cómo va y con qué precios', () => {
    expect(valor(en(4), 'lectura-carla-4')).toBe('dentro');
    expect(valor(en(6), 'lectura-carla-4')).toBe('dentro, con los precios viejos');
    expect(valor(en(6), 'lectura-diego-10')).toBe('empieza en el 10');
    expect(valor(en(10), 'lectura-diego-10')).toBe('dentro, con los precios nuevos');
    expect(valor(en(17), 'lectura-carla-4')).toBe('acabó en el 17');
    expect(motor.examinar(en(6), 'lectura-carla-4')).toMatchObject({
      nombre: 'La lectura de Carla que empieza en el 4',
      relaciones: [{ tipo: 'apunta', hacia: 'viejos' }],
    });
    expect(motor.examinar(en(10), 'lectura-diego-10')?.relaciones).toMatchObject([
      { tipo: 'apunta', hacia: 'nuevos' },
    ]);
  });

  it('los viejos esperan a quien falta', () => {
    expect(valor(en(4), 'viejos')).toBe('puestos');
    expect(motor.examinar(en(6), 'viejos')).toMatchObject({
      valor: 'retirados en el 6, y faltan Ana y Carla',
      explicacion: 'Se liberan cuando acaben las lecturas que estaban abiertas al retirarlos.',
      relaciones: [
        { tipo: 'espera', hacia: 'lectura-ana-2' },
        { tipo: 'espera', hacia: 'lectura-carla-4' },
      ],
    });
    expect(valor(en(10), 'viejos')).toBe('retirados en el 6, y falta Carla');
    expect(motor.examinar(en(17), 'viejos')).toMatchObject({
      valor: 'retirados en el 6 y liberados en el 17',
      relaciones: [],
    });
    const [paso] = con('capitulo', 1, 'nadie-dentro').pasos;
    expect(paso === undefined ? '' : motor.examinar(paso.estado, 'viejos')?.explicacion).toBe(
      'Se liberan cuando no haya nadie dentro, aunque los de ahora no puedan tenerlos.',
    );
  });

  it('los nuevos se ponen en el mismo instante', () => {
    expect([en(4), en(6)].map((estado) => valor(estado, 'nuevos'))).toEqual([
      'sin poner',
      'puestos desde el 6',
    ]);
    expect(motor.examinar(en(4), 'lectura-ana-3')).toBeNull();
  });
});

it('las escenas son tres', () => {
  expect(escenarios.map(({ id }) => id)).toEqual(['no-paran-de-llegar', 'dos-momentos', 'libre']);
});
