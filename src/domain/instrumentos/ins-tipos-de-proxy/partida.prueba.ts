import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { laMochila } from './mochila.ts';
import { alternativas, iniciar, reducir, siguiente } from './partida.ts';
import type { Estado, Mundo } from './partida.ts';
import { leidos, losRetratos } from './retratos.ts';
import type { DelMenu } from './retratos.ts';
import { EL_QUE_REPITE, laTienda, MS_POR_VIAJE } from './tienda.ts';
import type { Tienda } from './tienda.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const salidaDe = (ejemplo: string, paso: string): string =>
  guardado
    .parse(
      JSON.parse(readFileSync(`ejemplos/patrones-clasicos-de-estructura/${ejemplo}/resultados.json`, 'utf8')),
    )
    .pasos.find(({ id }) => id === paso)?.salida ?? '';

function hastaElFinal(mundo: Mundo): Estado {
  let estado = iniciar({ mundo });
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado))
    estado = reducir(estado, accion).estado;
  return estado;
}

describe('los retratos, como en `retratos.cpp`', () => {
  const mbLeidos = (conProxy: boolean, guion: readonly DelMenu[]): number => {
    const { mundo } = hastaElFinal(losRetratos(conProxy, guion));
    return mundo.clase === 'retratos' ? leidos(mundo) / 1e6 : Number.NaN;
  };
  it.each([
    ['de verdad', false],
    ['aplazados', true],
  ])('%s', (nombre, conProxy) => {
    const alAbrir = mbLeidos(conProxy, ['abre', 'anchos']);
    const alDibujar = mbLeidos(conProxy, ['abre', 'anchos', 0, 1, 2]) - alAbrir;
    expect(salidaDe('apoderados', 'retratos')).toMatch(
      new RegExp(
        `^${nombre} +${alAbrir.toFixed(1)} MB al abrir +${alDibujar.toFixed(1)} MB al dibujar tres$`,
        'm',
      ),
    );
  });
});

describe('la tienda, como en `tienda.py`', () => {
  const alFinal = (tienda: Tienda): Tienda => {
    const { mundo } = hastaElFinal(tienda);
    if (mundo.clase !== 'tienda') throw new Error('Ya no es la tienda');
    return mundo;
  };
  it('doscientos precios de uno en uno, y todos juntos', () => {
    const viajes = (juntos: boolean): string => {
      const { viajes: cuantos } = alFinal(laTienda('catalogo', juntos, { precios: 200 }));
      return `${cuantos} viajes +${cuantos * MS_POR_VIAJE} ms`;
    };
    const salida = salidaDe('remoto', 'catalogo');
    expect(salida).toMatch(new RegExp(`precio a precio +${viajes(false)}`));
    expect(salida).toMatch(new RegExp(`todos juntos +${viajes(true)}`));
  });
  it('una compra cuya respuesta se pierde, y con un recibo', () => {
    const quedan = (conRecibo: boolean, sePierden: readonly number[]): number =>
      alFinal(laTienda('compra', conRecibo, { sePierden })).monedas;
    const salida = salidaDe('remoto', 'compra');
    expect(salida).toContain(`en este ordenador quedan ${quedan(false, [])} monedas`);
    expect(salida).toMatch(new RegExp(`en el otro quedan +${quedan(false, [1])}\n`));
    expect(salida).toMatch(new RegExp(`y con un recibo +${quedan(true, [1])}`));
  });
  it('el juego compra una vez, y las demás llamadas las hace el proxy', () => {
    const { llamadas } = hastaElFinal(laTienda('compra', false, { sePierden: [1, 2, 3] }));
    expect(llamadas.map(({ quien, como }) => [quien, como])).toEqual([
      ['el juego', 'se-pierde'],
      [EL_QUE_REPITE, 'se-pierde'],
      [EL_QUE_REPITE, 'se-pierde'],
      [EL_QUE_REPITE, 'hecha'],
    ]);
    expect(new Set(llamadas.map(({ llama }) => llama)).size).toBe(1);
  });
  it('si se pierde un precio lo pide otra vez el proxy, y el siguiente lo pide el juego', () => {
    const { llamadas } = hastaElFinal(laTienda('catalogo', false, { precios: 2, sePierden: [2] }));
    expect(llamadas.map(({ quien, llama }) => `${quien}, ${llama}`)).toEqual([
      'el juego, cuantas()',
      'el juego, precio(0)',
      `${EL_QUE_REPITE}, precio(0)`,
      'el juego, precio(1)',
    ]);
  });
});

describe('la mochila', () => {
  /** Todas las maneras de acabar. */
  function finales(estado: Estado): readonly Estado[] {
    const pueden = alternativas(estado);
    return pueden.length === 0
      ? [estado]
      : pueden.flatMap((accion) => finales(reducir(estado, accion).estado));
  }
  const cuantasQuedan = (deUnaVez: boolean): readonly number[] => {
    const cuentas = finales(iniciar({ mundo: laMochila(deUnaVez) })).map(({ mundo }) =>
      mundo.clase === 'mochila' ? mundo.cosas.length : 0,
    );
    return [...new Set(cuentas)].toSorted();
  };

  it('con un cerrojo por llamada puede acabar con tres, y con la función que lo hace todo no', () => {
    expect(cuantasQuedan(false)).toEqual([2, 3]);
    expect(cuantasQuedan(true)).toEqual([2]);
  });

  it('un hilo solo cierra y abre dos veces, como en `cerrojo.cpp`', () => {
    const { llamadas, mundo } = hastaElFinal(laMochila(false, [], ['una cuerda']));
    expect(llamadas.map(({ llama }) => llama)).toEqual(['cuantas()', 'mete(cuerda)']);
    expect(salidaDe('apoderados', 'cerrojo')).toContain(
      '  cierra\n  abre\n  cierra\n  mete una cuerda\n  abre\n',
    );
    expect(mundo).toMatchObject({ cosas: ['una llave', 'una cuerda'], cerrojo: null });
  });
});
