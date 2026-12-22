/** El contrato lo comprueba `pruebas/laboratorio`; aquí está lo que se lee en la mesa. */
import { describe, expect, it } from 'vitest';
import {
  guionDeEnsayos,
  guionDeMesa,
  guionDeOtrosFinales,
  guionDePiezas,
  idsQueSobran,
} from '../comun/_pruebas/guion.ts';
import { revisarRecorrido } from '#aplicacion/laboratorio/revision.ts';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenaComparada } from '#dominio/laboratorios/nucleo/historias.ts';
import { ensayos } from './_pruebas/ensayos.ts';
import { mesaDeTablas } from './mesa.ts';
import type { Configuracion, Estado } from './tipos.ts';

/** Lo que cuesta de media cada operación de una historia, de principio a fin. */
function costeMedio(configuracion: Configuracion): readonly number[] {
  const { motor } = mesaDeTablas;
  let estado: Final<Estado>['estado'] = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  const { terminadas } = estado;
  const media = (cuenta: 'lineas' | 'comparaciones' | 'saltos'): number =>
    terminadas.reduce((suma, { cuentas }) => suma + cuentas[cuenta], 0) / terminadas.length;
  return [media('lineas'), media('comparaciones'), media('saltos')];
}

describe('lo que se lee en la mesa', () => {
  it('es lo que dice su guion', async () => {
    await expect(guionDeMesa(mesaDeTablas)).toMatchFileSnapshot('_pruebas/guion.txt');
  });

  it('cada pieza cuenta cómo está', async () => {
    await expect(guionDePiezas(mesaDeTablas)).toMatchFileSnapshot('_pruebas/piezas.txt');
  });

  it('las operaciones que no salen en ninguna escena también se cuentan', async () => {
    await expect(guionDeEnsayos(mesaDeTablas, ensayos)).toMatchFileSnapshot('_pruebas/ensayos.txt');
  });

  it('las respuestas cambian si las historias acaban de otra manera', async () => {
    await expect(guionDeOtrosFinales(mesaDeTablas)).toMatchFileSnapshot('_pruebas/otros-finales.txt');
  });

  it('solo existen las piezas que se enseñan', () => {
    expect(idsQueSobran(mesaDeTablas)).toEqual([]);
  });
});

describe('las operaciones hechas de una vez', () => {
  // Dos historias por escena como mucho: con el doble de números salen todas.
  const historias = mesaDeTablas.escenarios.flatMap((_, orden) => [2 * orden, 2 * orden + 1]);

  it.each(historias)('la historia %i se cuenta igual de bien', (historia) => {
    const deUnaVez = Array.from({ length: 40 }, () => ({
      tipo: 'propia' as const,
      accion: { tipo: 'terminar' as const },
    }));
    expect(revisarRecorrido(mesaDeTablas, historia, deUnaVez)).toEqual([]);
  });

  // En unas historias la clave cabe y en otras la tabla tiene que crecer.
  it.each(historias)('poner otra clave en la historia %i también', (historia) => {
    const decisiones = [
      { tipo: 'pedir' as const, operacion: { tipo: 'poner' as const, clave: 0 } },
      { tipo: 'terminar' as const },
      { tipo: 'pedir' as const, operacion: { tipo: 'poner' as const, clave: 3 } },
      { tipo: 'terminar' as const },
    ].map((accion) => ({ tipo: 'propia' as const, accion }));
    expect(revisarRecorrido(mesaDeTablas, historia, decisiones)).toEqual([]);
  });
});

describe('las búsquedas de las escenas que comparan dos tablas', () => {
  it.each(['swisstable-frente-a-lista', 'encadenamiento-frente-a-sondeo'])(
    'en «%s» cuestan lo que la media de todas las claves',
    (id) => {
      const escena = mesaDeTablas.escenarios.find((una) => una.id === id);
      const otra = escena === undefined ? null : escenaComparada(escena);
      expect(otra).not.toBeNull();
      for (const { configuracion } of [escena, otra].filter((una) => una !== null && una !== undefined)) {
        const todas = configuracion.inicial.map((clave) => ({ tipo: 'buscar', clave }) as const);
        const deTodas = costeMedio({ ...configuracion, programa: todas });
        for (const [cual, coste] of costeMedio(configuracion).entries()) {
          expect(Math.abs(coste - (deTodas[cual] ?? NaN))).toBeLessThan(0.15);
        }
      }
    },
  );
});

describe('lo que cuentan las fichas en los casos raros', () => {
  const { motor } = mesaDeTablas;
  const tras = (configuracion: Partial<Configuracion>): Final<Estado>['estado'] => {
    const [escena] = mesaDeTablas.escenarios;
    let estado = motor.iniciar({ ...escena.configuracion, programa: [], ...configuracion });
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
      ({ estado } = motor.reducir(estado, accion));
    return estado;
  };
  const ficha = (estado: Final<Estado>['estado'], id: string): string =>
    motor.examinar(estado, id)?.explicacion ?? 'no existe';

  it('una clave repetida se enseña donde la encuentran las búsquedas', () => {
    const estado = tras({
      capacidad: 32,
      borrado: 'a-lo-bruto',
      inicial: [0, 2, 3, 5, 6, 7, 8, 9, 10, 12, 15, 16, 18, 21, 22, 23, 24],
      programa: [
        { tipo: 'quitar', clave: 5 },
        { tipo: 'poner', clave: 24 },
      ],
    });
    expect(motor.examinar(estado, 'clave-24')?.padre).toBe('casillas/19');
    expect(ficha(estado, 'casillas/19')).toBe('Por su huella le toca el grupo 1, y ahí está.');
    expect(ficha(estado, 'casillas/0')).toBe(
      'La 24 está repetida, y las búsquedas encuentran la de la casilla 19.',
    );
  });

  it('una clave puede quedar más de dos veces, y dejar de encontrarse aunque esté tres', () => {
    const programa = [
      ...(['quitar', 'poner', 'quitar', 'poner', 'quitar', 'quitar', 'poner', 'quitar'] as const).map(
        (tipo, orden) => ({ tipo, clave: [0, 5, 1, 5, 2, 3, 5, 4][orden] ?? 0 }),
      ),
    ];
    const forma = {
      estrategia: 'lineal',
      capacidad: 8,
      semilla: 19,
      carga: 95,
      borrado: 'a-lo-bruto',
    } as const;
    const cuatro = tras({ ...forma, inicial: [0, 1, 2, 3, 4, 5], programa });
    expect(ficha(cuatro, 'casillas/7')).toBe('Por su huella le toca la casilla 7, y ahí está.');
    for (const casilla of [0, 1, 2])
      expect(ficha(cuatro, `casillas/${casilla}`)).toBe(
        'La 5 está repetida, y las búsquedas encuentran la de la casilla 7.',
      );
    const tres = tras({
      ...forma,
      inicial: [0, 1, 2, 3, 4, 5],
      programa: [...programa, { tipo: 'quitar', clave: 5 }, { tipo: 'buscar', clave: 5 }],
    });
    expect(tres.terminadas.slice(-2).map(({ resultado }) => resultado.tipo)).toEqual([
      'queda-otra',
      'no-aparece',
    ]);
    for (const casilla of [0, 1, 2])
      expect(ficha(tres, `casillas/${casilla}`)).toBe(
        'La 5 está repetida, y las búsquedas no llegan a ninguna de las copias.',
      );
  });

  it.each([
    ['lineal', 16, 12, [], 'La próxima clave que necesite una casilla vacía la hará crecer.'],
    ['listas', 16, 12, [], 'La próxima clave nueva la hará crecer.'],
    [
      'lineal',
      16,
      12,
      [0, 1, 2, 3, 4, 5, 6, 7],
      'La próxima clave que necesite una casilla vacía obligará a hacer otra tabla igual, sin las lápidas.',
    ],
    ['lineal', 256, 192, [], 'Está llena, y esta mesa no pasa de 256 casillas.'],
    ['listas', 256, 192, [], 'Está llena, y esta mesa no pasa de 256 cubos.'],
    [
      'lineal',
      256,
      192,
      [0],
      'La próxima clave que necesite una casilla vacía obligará a hacer otra tabla igual, sin las lápidas.',
    ],
  ] as const)(
    'al llenarse una tabla %s de %i con %i claves y quitar %j',
    (estrategia, capacidad, claves, quitadas, dice) => {
      const estado = tras({
        estrategia,
        capacidad,
        carga: 75,
        borrado: 'lapidas',
        inicial: Array.from({ length: claves }, (_, clave) => clave),
        programa: quitadas.map((clave) => ({ tipo: 'quitar', clave })),
      });
      expect(ficha(estado, 'tabla')).toBe(dice);
    },
  );
});

describe('las comparaciones', () => {
  it('cuentan también las casillas que se miran al pasar las claves a otra tabla', () => {
    const { motor } = mesaDeTablas;
    const [escena] = mesaDeTablas.escenarios;
    const inicial = Array.from({ length: 12 }, (_, clave) => clave);
    for (const [estrategia, minimo] of [
      ['lineal', 12],
      ['robin-hood', 12],
      ['control', 14],
    ] as const) {
      const claves = estrategia === 'control' ? [...inicial, 12, 13] : inicial;
      const antes = motor.iniciar({
        ...escena.configuracion,
        estrategia,
        capacidad: 16,
        carga: 75,
        inicial: claves,
        programa: [{ tipo: 'poner', clave: 77 }],
      });
      const { estado } = motor.reducir(antes, { tipo: 'terminar' });
      expect(estado.datos.cabecera.tabla.capacidad).toBe(32);
      // Una por cada clave que se muda, como poco, y otra para la nueva.
      expect(estado.terminadas[0]?.cuentas.comparaciones).toBeGreaterThan(minimo);
    }
  });
});
