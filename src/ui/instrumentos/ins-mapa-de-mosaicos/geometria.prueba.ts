import { describe, expect, it } from 'vitest';
import { mesaDelMapaDeMosaicos } from '#dominio/instrumentos/ins-mapa-de-mosaicos/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-mapa-de-mosaicos/motor.ts';
import { losasDe, trazoDe, trazoDeLaTesela, trazoDelTrozo, ventanas, viajes } from './geometria.ts';

const { motor } = mesaDelMapaDeMosaicos;
const ANDAR: Configuracion = { manera: 'numeros', velocidad: 2, sopla: false };

function tras(configuracion: Configuracion, imagenes: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < imagenes; i++) estado = motor.reducir(estado, { tipo: 'imagen' }).estado;
  return estado;
}

describe('los trazos', () => {
  it('llevan un rectángulo por tira', () => {
    expect(trazoDe((x, y) => y === 2 && x !== 3)).toBe('M0 2h3v1h-3zM4 2h4v1h-4z');
    expect(trazoDeLaTesela(0, 0)).toBe('');
  });

  it('un trozo sin correr es su tesela', () => {
    expect(trazoDelTrozo(tras(ANDAR, 0), 1)).toBe(trazoDeLaTesela(1, 0));
    expect(trazoDelTrozo(tras(ANDAR, 1), 1)).not.toBe(trazoDeLaTesela(1, 0));
  });
});

it('las losas se corren con el registro, y la tapada asoma', () => {
  expect(losasDe(tras(ANDAR, 0))[6]).toEqual({ tesela: 0, x: 48, y: 0 });
  expect(losasDe(tras(ANDAR, 3))[7]).toEqual({ tesela: 0, x: -6, y: 8 });
});

it('la ventana se parte en dos cuando pasa del final del nivel', () => {
  expect(ventanas({ origen: 12 })).toEqual([1.5]);
  expect(ventanas({ origen: 124 })).toEqual([15.5, -4.5]);
});

it('del nivel solo sale algo cuando entra una columna', () => {
  const que = (configuracion: Configuracion, imagenes: number): readonly string[] => {
    const { estado, sucesos } = motor.reducir(tras(configuracion, imagenes), { tipo: 'imagen' });
    return viajes({ estado, sucesos }).map((viaje) => viaje.que);
  };
  expect([que(ANDAR, 0), que(ANDAR, 3), que({ ...ANDAR, manera: 'puntos' }, 3)]).toEqual([
    [],
    ['3 números'],
    [],
  ]);
});
