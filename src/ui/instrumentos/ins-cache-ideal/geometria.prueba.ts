import { describe, expect, it } from 'vitest';
import { dentro } from '#dominio/instrumentos/ins-cache-ideal/estado.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-cache-ideal/estado.ts';
import { mesaDeLaCacheIdeal } from '#dominio/instrumentos/ins-cache-ideal/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-cache-ideal/motor.ts';
import {
  CABIDAS,
  MATRICES,
  matrizDe,
  ordenDe,
  POR_PASO,
  TESELAS,
} from '#dominio/instrumentos/ins-cache-ideal/producto.ts';
import { ajustes } from './ajustes.ts';
import { huecos, lineasDentro, loTocado, rayas, trozoDeLinea } from './geometria.ts';
import { viajes } from './movimiento.ts';

const { motor } = mesaDeLaCacheIdeal;

interface Momento {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

function pasos(configuracion: Configuracion, cuantos: number): Momento {
  let momento: Momento = { estado: motor.iniciar(configuracion), sucesos: [] };
  for (let paso = 0; paso < cuantos; paso += 1) momento = motor.reducir(momento.estado, { tipo: 'seguir' });
  return momento;
}

describe('las líneas en sus matrices', () => {
  it('cada línea son ocho números seguidos de una fila, y entre todas cubren la matriz', () => {
    for (const desde of [0, 32, 64]) {
      const sitios = Array.from({ length: 32 }, (_, i) => trozoDeLinea(desde + i));
      const cubiertos = new Set(
        sitios.flatMap(({ fila, columna, ancho }) =>
          Array.from({ length: ancho }, (_, i) => `${fila}/${columna + i}`),
        ),
      );
      expect(cubiertos.size).toBe(256);
    }
  });

  it('las que se pintan son las que cuenta el motor, y cada una en su matriz', () => {
    const { estado } = pasos({ tesela: 8, cabida: 32 }, 5);
    const hay = dentro(estado);
    for (const matriz of MATRICES) {
      const suyas = lineasDentro(estado, matriz);
      expect(suyas).toHaveLength(hay[matriz]);
      expect(suyas.every((linea) => matrizDe(linea) === matriz)).toBe(true);
    }
    expect(huecos(estado)).toHaveLength(32);
  });
});

describe('lo que se acaba de tocar', () => {
  it('antes de empezar no se ha tocado nada', () => {
    expect(loTocado(pasos({ tesela: 8, cabida: 16 }, 0).estado, 'b')).toBeNull();
  });

  it('sin teselas, en cada paso se toca una fila de a, toda b y una fila de c', () => {
    const { estado } = pasos({ tesela: 16, cabida: 16 }, 3);
    expect(MATRICES.map((matriz) => loTocado(estado, matriz))).toEqual([
      { fila: 2, columna: 0, alto: 1, ancho: 16 },
      { fila: 0, columna: 0, alto: 16, ancho: 16 },
      { fila: 2, columna: 0, alto: 1, ancho: 16 },
    ]);
  });

  it.each(TESELAS)('con teselas de %d, en el recuadro no hay ningún número sin tocar', (tesela) => {
    for (const paso of [1, 2, 7, 16]) {
      const { estado } = pasos({ tesela, cabida: 16 }, paso);
      const hechas = ordenDe(tesela).slice(estado.hechas - POR_PASO, estado.hechas);
      const tocados = {
        a: new Set(hechas.map(({ i, k }) => `${i}/${k}`)),
        b: new Set(hechas.map(({ j, k }) => `${k}/${j}`)),
        c: new Set(hechas.map(({ i, j }) => `${i}/${j}`)),
      };
      for (const matriz of MATRICES) {
        const trozo = loTocado(estado, matriz);
        expect((trozo?.alto ?? 0) * (trozo?.ancho ?? 0)).toBe(tocados[matriz].size);
      }
    }
  });
});

it('las rayas parten la matriz en teselas, y sin teselas no hay ninguna', () => {
  expect(rayas(16)).toBe('');
  expect(rayas(8)).toBe('M8 0V16M0 8H16');
  expect(rayas(2).match(/M/gu)).toHaveLength(14);
});

it('cada matriz manda a la caché las líneas que ha tenido que traer', () => {
  const primero = viajes({ sucesos: pasos({ tesela: 16, cabida: 16 }, 1).sucesos });
  expect(primero.map(({ desde, hacia, que }) => [desde, hacia, que])).toEqual([
    ['a', 'cache', '2 líneas'],
    ['b', 'cache', '256 líneas'],
    ['c', 'cache', '2 líneas'],
  ]);
  const conSitio = viajes({ sucesos: pasos({ tesela: 16, cabida: 64 }, 2).sucesos });
  expect(conSitio.map(({ desde }) => desde)).toEqual(['a', 'c']);
});

it('los ajustes ofrecen todas las teselas y todas las cachés', () => {
  const partida: Configuracion = { tesela: 4, cabida: 32 };
  expect(ajustes.map((ajuste) => (ajuste.clase === 'elegir' ? ajuste.opciones.length : 0))).toEqual([
    TESELAS.length,
    CABIDAS.length,
  ]);
  for (const ajuste of ajustes) {
    if (ajuste.clase !== 'elegir') continue;
    for (const { valor } of ajuste.opciones) expect(ajuste.leer(ajuste.poner(partida, valor))).toBe(valor);
  }
});
