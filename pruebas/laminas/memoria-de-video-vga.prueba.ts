/** Los bytes de los planos, los latches y los puntos del monitor son los mismos píxeles, repartidos como en el modo X. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-memoria-de-video-vga/lamina.ts';
import {
  byteEn,
  EL_NUEVO,
  estadoDelPaso,
  LATCHES_VACIOS,
  linea,
  montaje,
  REPOSO,
} from '#contenido/laminas/lam-memoria-de-video-vga/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-memoria-de-video-vga/montaje.ts';

const CUATRO = [0, 1, 2, 3] as const;
const pasos = (recorrido: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, i) =>
    estadoDelPaso(recorrido, i),
  );
const loQueDice = (estado: Estado, cual: string): string => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return (solido.impresos ?? []).map(({ texto }) => texto).join(' ');
};
const enLosPlanos = (estado: Estado, direccion: number): readonly string[] =>
  CUATRO.map((plano) => loQueDice(estado, `byte-${String(plano)}-${String(direccion)}`));

describe('los cuatro planos', () => {
  test.prop([fc.boolean(), fc.boolean(), fc.nat(15)])(
    'el píxel de la columna x está en la dirección x entre 4 y en el plano que sobra',
    (pintado, copiado, x) => {
      const como = { pintado, copiado };
      expect(byteEn(como, x % 4, Math.floor(x / 4))).toBe(linea(como)[x]);
    },
  );

  it('los números que se leen en ellos son esos', () => {
    for (const estado of [REPOSO, ...pasos('un-pixel'), ...pasos('copiar-cuatro')])
      for (const direccion of CUATRO)
        expect(enLosPlanos(estado, direccion)).toEqual(
          linea(estado)
            .slice(4 * direccion, 4 * direccion + 4)
            .map(String),
        );
  });
});

describe('pintar el píxel de la columna 6', () => {
  const [, , enLaVentana, escrito, visto] = pasos('un-pixel');

  it('solo cambia un byte de la dirección 1, el del plano que deja pasar el Map Mask', () => {
    if (enLaVentana === undefined || escrito === undefined) throw new Error('el píxel tiene cinco pasos');
    const cambian = linea(escrito).flatMap((color, x) => (color === linea(enLaVentana)[x] ? [] : [x]));
    expect(cambian).toEqual([6]);
    expect(linea(escrito)[6]).toBe(EL_NUEVO);
    expect(CUATRO.map((plano) => loQueDice(escrito, `map-mask-${String(plano)}`))).toEqual([
      '0',
      '0',
      '1',
      '0',
    ]);
  });

  it('por la derecha sale el color de antes hasta que se vuelve a leer', () => {
    if (escrito === undefined || visto === undefined) throw new Error('el píxel tiene cinco pasos');
    expect(loQueDice(escrito, 'sale-2')).not.toBe(String(EL_NUEVO));
    expect(loQueDice(visto, 'sale-2')).toBe(String(EL_NUEVO));
  });
});

describe('copiar cuatro píxeles', () => {
  const [alEmpezar, leyendo, leido, escribiendo, copiado] = pasos('copiar-cuatro');
  const enLosLatches = (estado: Estado | undefined): readonly string[] =>
    estado === undefined ? [] : CUATRO.map((plano) => loQueDice(estado, `latch-${String(plano)}`));

  it('los latches están vacíos hasta que se lee, y entonces tienen la dirección 1', () => {
    const vacios = CUATRO.map(() => LATCHES_VACIOS);
    expect([enLosLatches(alEmpezar), enLosLatches(leyendo)]).toEqual([vacios, vacios]);
    expect(leido && enLosPlanos(leido, 1)).toEqual(enLosLatches(leido));
  });

  it('al escribir en la 3 queda lo que había en los latches', () => {
    if (escribiendo === undefined || copiado === undefined) throw new Error('la copia tiene cinco pasos');
    expect(enLosPlanos(escribiendo, 3)).not.toEqual(enLosLatches(escribiendo));
    expect(enLosPlanos(copiado, 3)).toEqual(enLosLatches(copiado));
    expect(enLosPlanos(copiado, 1)).toEqual(enLosPlanos(escribiendo, 1));
  });
});

it('la casilla 4 tiene mucho rojo y nada más', () => {
  expect(loQueDice(REPOSO, 'casilla-numero')).toBe(String(EL_NUEVO));
  expect(['rojo', 'verde', 'azul'].map((cual) => loQueDice(REPOSO, `casilla-${cual}`))).toEqual([
    '63 rojo',
    '0 verde',
    '0 azul',
  ]);
});
