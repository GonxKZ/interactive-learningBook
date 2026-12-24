import { describe, expect, it } from 'vitest';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-lineas-por-disposicion/estado.ts';
import { cuentaDe } from '#dominio/instrumentos/ins-lineas-por-disposicion/estado.ts';
import { mesaDeLasDisposiciones } from '#dominio/instrumentos/ins-lineas-por-disposicion/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-lineas-por-disposicion/motor.ts';
import { ajustes } from './ajustes.ts';
import { laDeAhora, lineasDibujadas, porCiento } from './geometria.ts';
import { viajes } from './movimiento.ts';

const { motor } = mesaDeLasDisposiciones;

interface Momento {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

function pasos(configuracion: Configuracion, cuantos: number): Momento {
  let momento: Momento = { estado: motor.iniciar(configuracion), sucesos: [] };
  for (let paso = 0; paso < cuantos; paso += 1) {
    const accion = motor.siguiente(momento.estado);
    if (accion === null) break;
    momento = motor.reducir(momento.estado, accion);
  }
  return momento;
}

const dibujo = (configuracion: Configuracion, cuantos: number) => {
  const { estado, sucesos } = pasos(configuracion, cuantos);
  return lineasDibujadas(estado, sucesos);
};
const cuantos = (lineas: ReturnType<typeof dibujo>, cual: 'deMover' | 'usado' | 'ahora') =>
  lineas.map(({ numeros }) => numeros.filter((numero) => numero[cual]).length);

describe('las líneas', () => {
  it('lo de mover ocupa cuatro números de cada partícula entera, o las ocho primeras líneas', () => {
    expect(new Set(cuantos(dibujo({ disposicion: 'juntas', recorrido: 'mover' }, 0), 'deMover'))).toEqual(
      new Set([4]),
    );
    for (const disposicion of ['calientes', 'columnas', 'bloques'] as const)
      expect(cuantos(dibujo({ disposicion, recorrido: 'mover' }, 0), 'deMover')).toEqual(
        Array.from({ length: 32 }, (_, linea) => (linea < 8 ? 16 : 0)),
      );
  });

  it.each(['juntas', 'calientes', 'columnas', 'bloques'] as const)(
    'con «%s», lo que se ve en negro es lo que cuenta el motor',
    (disposicion) => {
      for (const recorrido of ['mover', 'solo-la-x', 'una-suelta', 'pintar'] as const)
        for (const paso of [1, 5, 32]) {
          const { estado, sucesos } = pasos({ disposicion, recorrido }, paso);
          const lineas = lineasDibujadas(estado, sucesos);
          const usados = cuantos(lineas, 'usado').reduce((suma, uno) => suma + uno, 0);
          expect(usados * 4).toBe(cuentaDe(estado).usados);
          expect(lineas.filter(({ traida }) => traida)).toHaveLength(cuentaDe(estado).lineas);
        }
    },
  );

  it('en columnas, los cuatro números de la 21 están en cuatro líneas que acaban de venir', () => {
    const lineas = dibujo({ disposicion: 'columnas', recorrido: 'una-suelta' }, 1);
    expect(lineas.flatMap(({ nueva }, linea) => (nueva ? [linea] : []))).toEqual([1, 3, 5, 7]);
    expect(cuantos(lineas, 'ahora').filter((uno) => uno > 0)).toEqual([1, 1, 1, 1]);
  });
});

describe('la cuenta y lo que se mueve', () => {
  it('sin nada traído no hay parte usada', () => {
    expect(porCiento(0, 0)).toBeNull();
    expect(porCiento(16, 64)).toBe(25);
  });

  it('solo viajan las líneas que no estaban', () => {
    const configuracion = { disposicion: 'calientes', recorrido: 'mover' } as const;
    const nuevas = (paso: number) => viajes({ sucesos: pasos(configuracion, paso).sucesos });
    expect(nuevas(1)).toEqual([{ desde: 'memoria/linea-0', hacia: 'cuenta', que: '64 bytes' }]);
    expect(nuevas(2)).toEqual([]);
    expect(nuevas(5).map(({ desde }) => desde)).toEqual(['memoria/linea-1']);
    expect(laDeAhora(pasos(configuracion, 5).sucesos)?.particula).toBe(4);
  });
});

it('los ajustes ofrecen las cuatro maneras y los cuatro trabajos, y cada uno pone lo suyo', () => {
  const partida: Configuracion = { disposicion: 'bloques', recorrido: 'solo-la-x' };
  for (const ajuste of ajustes) {
    if (ajuste.clase !== 'elegir') throw new Error('sobra un ajuste');
    expect(ajuste.opciones).toHaveLength(4);
    for (const { valor } of ajuste.opciones) expect(ajuste.leer(ajuste.poner(partida, valor))).toBe(valor);
  }
});
