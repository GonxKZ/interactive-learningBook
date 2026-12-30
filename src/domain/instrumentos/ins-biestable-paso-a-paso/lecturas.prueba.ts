import { describe, expect, it } from 'vitest';
import { porCambiar, ventanasDelFlanco } from './lecturas.ts';
import { motor, queGuarda } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

/** Sigue el guion hasta que el circuito se calla, o hasta ese paso si no se calla. */
function hastaElPaso(configuracion: Configuracion, maximo: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    if (estado.paso >= maximo) break;
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

describe('las puertas que van a cambiar', () => {
  it('son las que no valen lo que mandan sus entradas', () => {
    const anillo: Configuracion = { circuito: 'anillo', inversores: 3, guarda: 0, entradas: {}, guion: [] };
    expect(porCambiar(motor.iniciar(anillo))).toEqual(['c1']);
    expect(porCambiar(motor.iniciar({ ...anillo, inversores: 2 }))).toEqual([]);
  });
});

const FLANCO = 12;
/** Un biestable al que le cambia D tantos pasos después del flanco. Antes, si el número es negativo. */
const conCambioEn = (lejos: number, eraUn: 0 | 1): Configuracion => {
  const cambio = { en: FLANCO + lejos, entrada: 'd', valor: eraUn === 1 ? 0 : 1 } as const;
  const sube = { en: FLANCO, entrada: 'reloj', valor: 1 } as const;
  return {
    circuito: 'flanco',
    guarda: eraUn,
    entradas: {},
    guion: lejos <= 0 ? [cambio, sube] : [sube, cambio],
  };
};

describe('la ventana del flanco', () => {
  it('va de dos pasos antes a uno después, y en ella D no puede cambiar', () => {
    expect(ventanasDelFlanco(hastaElPaso(conCambioEn(-1, 1), FLANCO + 3))).toEqual([
      { desde: FLANCO - 2, hasta: FLANCO + 1, cumplida: false },
    ]);
    expect(ventanasDelFlanco(hastaElPaso(conCambioEn(-2, 1), FLANCO + 3))).toEqual([
      { desde: FLANCO - 2, hasta: FLANCO + 1, cumplida: true },
    ]);
  });

  it('no hay ninguna antes de que suba el reloj, ni en los circuitos que no miran su flanco', () => {
    expect(ventanasDelFlanco(hastaElPaso(conCambioEn(-1, 1), FLANCO - 1))).toEqual([]);
    const latch: Configuracion = {
      circuito: 'latch',
      guarda: 0,
      entradas: {},
      guion: [{ en: 1, entrada: 'permiso', valor: 1 }],
    };
    expect(ventanasDelFlanco(hastaElPaso(latch, 9))).toEqual([]);
  });

  it.each([-6, -5, -4, -3, -2, 1, 2, 3, 4, 5, 6])(
    'si D cambia fuera, %i pasos después del flanco, guarda lo que valía al subir el reloj',
    (lejos) => {
      for (const eraUn of [0, 1] as const) {
        const fin = hastaElPaso(conCambioEn(lejos, eraUn), 60);
        const alSubir = fin.historia[FLANCO]?.['d'];
        expect(ventanasDelFlanco(fin).map(({ cumplida }) => cumplida)).toEqual([true]);
        expect(fin.quieto).toBe(true);
        expect(queGuarda(fin)).toBe(alSubir);
      }
    },
  );

  it.each([
    ['baja un paso antes', -1, 1],
    ['sube en el mismo paso', 0, 0],
  ] as const)('si D cambia dentro, puede no quedarse quieto nunca: %s', (_, lejos, eraUn) => {
    const fin = hastaElPaso(conCambioEn(lejos, eraUn), 60);
    expect(ventanasDelFlanco(fin).map(({ cumplida }) => cumplida)).toEqual([false]);
    expect(fin.quieto).toBe(false);
  });
});
