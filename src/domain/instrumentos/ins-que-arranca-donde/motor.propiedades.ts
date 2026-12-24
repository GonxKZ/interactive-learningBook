import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mejorCubin, mesaDeQueArrancaDonde } from './instrumento.ts';
import type { Configuracion, Estado } from './instrumento.ts';
import { TARJETAS, ULTIMA_DE_LA_13, VIRTUALES, mirarCubin, mirarPtx } from './reglas.ts';
import type { Tarjeta, Virtual } from './reglas.ts';

const { motor, escenarios } = mesaDeQueArrancaDonde;

probarAccionesDelLector(
  mesaDeQueArrancaDonde,
  fc.record({ tipo: fc.constantFrom('mirar' as const, 'traducir' as const, 'lanzar' as const) }),
);

const [{ configuracion: base }] = escenarios;

/** Deja que la historia llegue a su final. */
function acabar(cambios: Partial<Configuracion>): Estado {
  let estado = motor.iniciar({ ...base, ...cambios });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

const comoAcaba = (cambios: Partial<Configuracion>): string | undefined => acabar(cambios).final?.tipo;

describe('lo que ha salido en una 8.9 con el controlador de la 13.2 y nvcc 13.4', () => {
  it.each<readonly [readonly Tarjeta[], Virtual | null, string]>([
    [[75], null, 'sin-nada-que-valga'],
    [[80], null, 'con-cubin'],
    [[86], null, 'con-cubin'],
    [[89], null, 'con-cubin'],
    [[90], null, 'sin-nada-que-valga'],
    [[], '75', 'ptx-demasiado-nuevo'],
    [[], '80', 'ptx-demasiado-nuevo'],
    [[], '89', 'ptx-demasiado-nuevo'],
    [[], '90', 'sin-nada-que-valga'],
    [[], '90a', 'sin-nada-que-valga'],
    [[75], '75', 'ptx-demasiado-nuevo'],
    [[80], '80', 'con-cubin'],
    [[90], '80', 'ptx-demasiado-nuevo'],
    [[90], '90', 'sin-nada-que-valga'],
  ])('con los cubins %j y el PTX %s, %s', (cubins, ptx, final) => {
    expect(comoAcaba({ cubins, ptx })).toBe(final);
  });

  it.each<readonly [readonly Tarjeta[], Tarjeta]>([
    [[80, 86], 86],
    [[80, 89], 89],
    [[80, 86, 89], 89],
    [[75, 80, 90], 80],
  ])('de %j coge el %i', (cubins, elegido) => {
    expect(mejorCubin({ ...base, cubins })).toBe(elegido);
  });
});

describe('la tabla del ejercicio', () => {
  const arrancan = (cambios: Partial<Configuracion>): readonly Tarjeta[] =>
    TARJETAS.filter((tarjeta) =>
      ['con-cubin', 'traducido'].includes(comoAcaba({ ...cambios, tarjeta }) ?? ''),
    );
  const LLEVAN: readonly (readonly [Partial<Configuracion>, readonly Tarjeta[]])[] = [
    [{ cubins: [80], ptx: null }, [80, 86, 89]],
    [{ cubins: [89], ptx: null }, [89]],
    [{ cubins: [], ptx: '80' }, [80, 86, 89, 90]],
    [{ cubins: [], ptx: '90a' }, [90]],
  ];
  it.each(LLEVAN)('%j', (lleva, donde) => {
    expect(arrancan({ ...lleva, controlador: 4 })).toEqual(donde);
    expect(arrancan({ ...lleva, controlador: 2 })).toEqual(lleva.ptx === null ? donde : []);
  });
});

const unaTarjeta = fc.constantFrom(...TARJETAS);
const unaCualquiera = fc.record({
  cubins: fc.subarray([...TARJETAS]),
  ptx: fc.option(fc.constantFrom(...VIRTUALES)),
  compilador: fc.nat(ULTIMA_DE_LA_13),
  controlador: fc.nat(ULTIMA_DE_LA_13),
  tarjeta: unaTarjeta,
});

describe('las reglas', () => {
  test.prop([unaTarjeta, unaTarjeta])('un cubin nunca sirve donde no serviría su PTX', (cubin, tarjeta) => {
    const virtual = VIRTUALES.find((una) => una === String(cubin));
    if (virtual === undefined) throw new Error('a cada tarjeta le toca una virtual');
    if (mirarCubin(cubin, tarjeta) === 'vale') expect(mirarPtx(virtual, tarjeta)).toBe('vale');
  });

  test.prop([unaCualquiera])('un controlador más nuevo no estropea nada', (con) => {
    const antes = comoAcaba(con);
    const despues = comoAcaba({ ...con, controlador: ULTIMA_DE_LA_13 });
    if (antes === 'ptx-demasiado-nuevo') expect(despues).toBe('traducido');
    else expect(despues).toBe(antes);
  });

  test.prop([unaCualquiera])('si algún cubin vale, la versión del controlador da igual', (con) => {
    if (mejorCubin(con) !== null) expect(comoAcaba(con)).toBe('con-cubin');
  });
});

it('cuenta por qué no vale cada cosa', () => {
  let estado = motor.iniciar({ ...base, cubins: [75, 90], ptx: '75' });
  const dichos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const { estado: nuevo, sucesos } = motor.reducir(estado, accion);
    dichos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = nuevo;
  }
  expect(dichos).toMatchInlineSnapshot(`
    [
      "El cubin \`sm_75\` no vale, porque una 8.9 es de otra generación.",
      "El cubin \`sm_90\` no vale, porque una 8.9 es de otra generación.",
      "No hay ningún cubin que valga y se mira el PTX. El de \`compute_75\` vale para una 8.9.",
      "El PTX es 9.4 y este controlador solo llega a 9.2. No lo traduce, y sale el error 222.",
    ]
  `);
});

describe('cada traducción dice por qué no se usa', () => {
  const explica = (cambios: Partial<Configuracion>, id: string): string =>
    motor.examinar(acabar(cambios), id)?.explicacion ?? '';

  it.each<readonly [Partial<Configuracion>, string, string]>([
    [{ cubins: [75], ptx: null }, 'ejecutable/cubin-75', 'una 8.9 es de otra generación'],
    [{ cubins: [89], ptx: null, tarjeta: 86 }, 'ejecutable/cubin-89', 'pide una 8.9 y esta es una 8.6'],
    [{ cubins: [], ptx: '90a' }, 'ejecutable/ptx', 'pide una 9.0 y esta es una 8.9'],
    [{}, 'ejecutable/ptx', 'No se ha usado, porque hay un cubin que vale.'],
    [{ cubins: [] }, 'ejecutable/ptx', 'no se ha traducido, porque este controlador lee hasta PTX 9.2.'],
    [
      { cubins: [80, 86, 89] },
      'ejecutable/cubin-80',
      'se ha usado el `sm_89`, que tiene el número más alto.',
    ],
  ])('%j, %s: %s', (cambios, id, dice) => {
    expect(explica(cambios, id)).toContain(dice);
  });

  it('el que se ha usado no da ninguna excusa', () => {
    expect(explica({ cubins: [80, 86, 89] }, 'ejecutable/cubin-89')).toMatch(/^De las cinco tarjetas/u);
    expect(explica({ cubins: [], controlador: 4 }, 'ejecutable/ptx')).toMatch(/^De las cinco tarjetas/u);
  });

  test.prop([unaCualquiera])('lo que aconseja con el error 209 lo arregla', (con) => {
    if (comoAcaba(con) !== 'sin-nada-que-valga') return;
    const virtual = VIRTUALES.find((una) => una === String(con.tarjeta));
    if (virtual === undefined) throw new Error('a cada tarjeta le toca una virtual');
    expect(comoAcaba({ ...con, cubins: [...con.cubins, con.tarjeta].toSorted() })).toBe('con-cubin');
    expect(comoAcaba({ ...con, ptx: virtual })).toBe(
      explica(con, 'final').includes('saldría el error 222') ? 'ptx-demasiado-nuevo' : 'traducido',
    );
  });
});
