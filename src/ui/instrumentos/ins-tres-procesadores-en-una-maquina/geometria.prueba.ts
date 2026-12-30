import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-tres-procesadores-en-una-maquina/motor.ts';
import type {
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-tres-procesadores-en-una-maquina/motor.ts';
import { ajustes } from './ajustes.ts';
import { subgruposDe, viajesDe, vueltasDe } from './geometria.ts';

const RTX: Configuracion = { ancho: 32, pregunta: false };
const RADEON: Configuracion = { ancho: 64, pregunta: false };
const CPU: Configuracion = { ancho: 4, pregunta: false };

/** El principio y cada paso, hasta el final. */
function historia(configuracion: Configuracion): readonly Estado[] {
  const estados = [motor.iniciar(configuracion)];
  for (;;) {
    const ultimo = estados.at(-1) ?? motor.iniciar(configuracion);
    const accion = motor.siguiente(ultimo);
    if (accion === null) return estados;
    estados.push(motor.reducir(ultimo, accion).estado);
  }
}

function paso(configuracion: Configuracion, cual: number): { ahora: Estado; antes: Estado } {
  const pasos = historia(configuracion);
  const inicio = motor.iniciar(configuracion);
  return { ahora: pasos.at(cual) ?? inicio, antes: pasos.at(cual - 1) ?? inicio };
}

const numeros = (casillas: readonly { readonly numero: number }[]): readonly number[] =>
  casillas.map(({ numero }) => numero);

describe('las casillas', () => {
  it('se parten en subgrupos, y el primero de cada uno está señalado', () => {
    const subgrupos = subgruposDe(motor.iniciar(CPU), null);
    expect(subgrupos).toHaveLength(16);
    expect(numeros(subgrupos[1] ?? [])).toEqual([4, 5, 6, 7]);
    expect(numeros(subgrupos.flat().filter(({ primero }) => primero)).slice(0, 3)).toEqual([0, 4, 8]);
  });

  it('se pintan según llegan al primero', () => {
    const { ahora, antes } = paso(RADEON, 2);
    const todas = subgruposDe(ahora, antes).flat();
    expect(numeros(todas.filter(({ recogido }) => recogido))).toEqual([0, 8, 16, 24]);
    expect(numeros(todas.filter(({ yaRecogido }) => yaRecogido))).toEqual([0, 16]);
    expect(todas.every(({ lleva }) => lleva === 4)).toBe(true);
  });

  it('las perdidas no se saben hasta que está el total', () => {
    const perdidas = (cual: number): number =>
      subgruposDe(paso(RADEON, cual).ahora, null)
        .flat()
        .filter(({ perdido }) => perdido).length;
    expect([0, 5, 6].map(perdidas)).toEqual([0, 0, 32]);
  });

  it('a quien pide el dato de uno que no existe se le nota mientras dura la vuelta', () => {
    const sinRespuesta = (cual: number): number =>
      subgruposDe(paso(CPU, cual).ahora, null)
        .flat()
        .filter((casilla) => casilla.sinRespuesta).length;
    expect([0, 1, 3, 4, 6].map(sinRespuesta)).toEqual([0, 64, 64, 0, 0]);
  });
});

describe('las distancias', () => {
  it('se tachan después de verlas, no antes', () => {
    const tachadas = (cual: number): readonly number[] =>
      vueltasDe(paso(CPU, cual).ahora)
        .filter(({ enVano }) => enVano)
        .map(({ distancia }) => distancia);
    expect([0, 1, 5].map(tachadas)).toEqual([[], [16], [16, 8, 4]]);
  });

  it('una es la de ahora, y al sumar el total están todas hechas', () => {
    const cuando = (cual: number): readonly string[] =>
      vueltasDe(paso(RTX, cual).ahora).map((vuelta) => vuelta.cuando);
    expect(cuando(2)).toEqual(['hecha', 'ahora', 'falta', 'falta', 'falta']);
    expect(new Set(cuando(6))).toEqual(new Set(['hecha']));
  });
});

describe('lo que viaja', () => {
  it('lo que recibe el primero de cada subgrupo, y después lo que añade al total', () => {
    const viajes = (configuracion: Configuracion, cual: number): readonly string[] => {
      const { ahora, antes } = paso(configuracion, cual);
      return viajesDe(ahora, antes).map(({ desde, hacia, que }) => `${desde} ${hacia} ${que}`);
    };
    expect(viajes(RTX, 1)).toEqual(['hilo-16 hilo-0 1', 'hilo-48 hilo-32 1']);
    expect(viajes(RADEON, 5)).toEqual(['hilo-1 hilo-0 16']);
    expect(viajes(RADEON, 6)).toEqual(['hilo-0 total 32']);
    expect(viajes(CPU, 1)).toEqual([]);
  });
});

describe('los ajustes', () => {
  it('ponen lo que luego leen, y con un valor que no existe no cambian nada', () => {
    const elegir = ajustes.flatMap((ajuste) => (ajuste.clase === 'elegir' ? [ajuste] : []));
    expect(elegir).toHaveLength(2);
    for (const { opciones, leer, poner } of elegir)
      for (const { valor } of opciones) expect(leer(poner(RTX, valor))).toBe(valor);
    expect(elegir[0]?.poner(RTX, '7')).toEqual(RTX);
  });
});
