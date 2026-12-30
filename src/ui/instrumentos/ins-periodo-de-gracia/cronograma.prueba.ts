import { describe, expect, it } from 'vitest';
import { mesaDeLaEspera } from '#dominio/instrumentos/ins-periodo-de-gracia/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-periodo-de-gracia/motor.ts';
import {
  extremosDe,
  frente,
  renglonDelUltimo,
  trozosDe,
  trozosDeLosNuevos,
  trozosDeLosViejos,
} from './cronograma.ts';
import type { Trozo } from './cronograma.ts';

const { motor } = mesaDeLaEspera;
const CAPITULO: Configuracion = { dibujo: 'capitulo', retirado: 6, manera: 'los-que-estaban' };

/** La historia parada en un instante, o en el último antes de él. */
function en(instante: number, configuracion: Configuracion = CAPITULO): Estado {
  let estado = motor.iniciar(configuracion);
  for (;;) {
    const { estado: siguiente } = motor.reducir(estado, { tipo: 'avanza' });
    if (siguiente === estado || siguiente.ahora > instante) return estado;
    estado = siguiente;
  }
}

const escritos = (trozos: readonly Trozo[]): readonly string[] =>
  trozos.map(({ como, desde, hasta }) => `${como} ${desde}-${hasta}`);
const deLaLectura = (estado: Estado, id: string): readonly string[] => {
  const lectura = estado.lecturas.find((una) => una.id === id);
  return lectura === undefined ? ['no está'] : escritos(trozosDe(estado, lectura));
};

describe('las lecturas', () => {
  it('no se ve nada de la que no ha empezado, y de la que va, hasta donde va', () => {
    expect(deLaLectura(en(0), 'lectura-ana-2')).toEqual([]);
    expect(deLaLectura(en(4), 'lectura-ana-2')).toEqual(['antes 2-5']);
    expect(frente(en(4))).toBe(5);
  });

  it('el corte parte las que estaban dentro, y lo que queda es lo que se espera', () => {
    expect(deLaLectura(en(6), 'lectura-carla-4')).toEqual(['antes 4-6.5', 'espera 6.5-7']);
    expect(deLaLectura(en(20), 'lectura-carla-4')).toEqual(['antes 4-6.5', 'espera 6.5-18']);
    expect(deLaLectura(en(20), 'lectura-blas-0')).toEqual(['antes 0-4']);
    expect(deLaLectura(en(20), 'lectura-diego-10')).toEqual(['nuevos 10-16']);
  });

  it('la que no acaba llega hasta el borde', () => {
    const sinParar = en(22, { ...CAPITULO, dibujo: 'sin-parar' });
    const abierta = sinParar.lecturas.find(({ hasta }) => hasta === null);
    expect(abierta === undefined ? null : extremosDe(abierta)).toEqual([19, 23]);
  });
});

describe('los precios', () => {
  it('los viejos se quedan hasta que acaba la última', () => {
    expect(escritos(trozosDeLosViejos(en(4)))).toEqual(['antes 0-5']);
    expect(escritos(trozosDeLosViejos(en(10)))).toEqual(['antes 0-6.5', 'espera 6.5-11']);
    expect(escritos(trozosDeLosViejos(en(20)))).toEqual(['antes 0-6.5', 'espera 6.5-18']);
  });

  it('los nuevos empiezan en el corte', () => {
    expect(trozosDeLosNuevos(en(4))).toEqual([]);
    expect(escritos(trozosDeLosNuevos(en(20)))).toEqual(['nuevos 6.5-21']);
  });

  it('la última se busca por su renglón, y sin nadie dentro no hay', () => {
    expect([en(15), en(17)].map(renglonDelUltimo)).toEqual([null, 2]);
    expect(renglonDelUltimo(en(21, { ...CAPITULO, retirado: 21 }))).toBeNull();
  });
});
