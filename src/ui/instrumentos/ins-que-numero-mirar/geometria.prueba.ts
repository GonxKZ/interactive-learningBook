import { describe, expect, it } from 'vitest';
import { mesaDeQueNumeroMirar } from '#dominio/instrumentos/ins-que-numero-mirar/instrumento.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-que-numero-mirar/motor.ts';
import {
  anchoDeLoSuyo,
  barrasDe,
  cuentasJuntas,
  escribirCopias,
  topeDelGrupo,
  tramosDeLaBarra,
  tramosDeLaMaquina,
  tramosDelGrupo,
} from './geometria.ts';

const { motor, escenarios } = mesaDeQueNumeroMirar;

function escena(id: string, ...acciones: readonly Accion[]): Estado {
  const buscada = escenarios.find((una) => una.id === id);
  if (buscada === undefined) throw new Error(`No hay escena «${id}»`);
  return acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar(buscada.configuracion),
  );
}

const escribe = (proceso: number, trozo: number): Accion => ({ tipo: 'escribir', proceso, trozo });

describe('las barras', () => {
  it('al empezar, cada trozo cruza todas las filas', () => {
    const barras = barrasDe(escena('cerrar-una-a-una'));
    expect(barras).toHaveLength(10);
    expect(barras[2]).toEqual({
      id: 'trozo-3',
      trozo: 3,
      columna: 2,
      desde: 0,
      filas: [true, true, true, true],
      cuantas: 4,
    });
  });

  it('al escribir, la copia se queda con una para ella y la de antes pasa por detrás', () => {
    const enLaPrimera = barrasDe(escena('escribir-lo-compartido', escribe(2, 0), escribe(3, 0))).filter(
      ({ columna }) => columna === 0,
    );
    expect(enLaPrimera.map(({ desde, filas, cuantas }) => [desde, filas, cuantas])).toEqual([
      [0, [true, false, false, true], 2],
      [1, [true], 1],
      [2, [true], 1],
    ]);
  });

  it('una barra con huecos se dibuja a tramos, y entre todos están las filas que la ven', () => {
    expect(tramosDeLaBarra({ desde: 1, filas: [true, true, false, true] })).toEqual([
      { desde: 1, cuantas: 2 },
      { desde: 4, cuantas: 1 },
    ]);
    expect(tramosDeLaBarra({ desde: 2, filas: [true, false, false, true, true] })).toEqual([
      { desde: 2, cuantas: 1 },
      { desde: 5, cuantas: 2 },
    ]);
    expect(tramosDeLaBarra({ desde: 0, filas: [] })).toEqual([]);
  });

  it('en cada fila hay una parte de cada columna, y entre todas las filas suman la barra entera', () => {
    const estado = escena('escribir-lo-compartido', escribe(2, 0), escribe(3, 4), escribe(1, 0));
    for (const fila of estado.procesos.keys()) {
      const pasan = barrasDe(estado).filter(({ desde, filas }) => filas[fila - desde] === true);
      expect(pasan.map(({ columna }) => columna).sort((a, b) => a - b)).toEqual([
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
      ]);
    }
  });
});

describe('las cuentas', () => {
  it('se dicen una vez si son las mismas', () => {
    const iguales = cuentasJuntas(escena('cerrar-una-a-una'));
    expect(iguales).toEqual([
      { copias: [1, 2, 3, 4], cuentas: { residente: 104, proporcional: 29, unica: 4 } },
    ]);
    const distintas = cuentasJuntas(escena('escribir-lo-compartido', escribe(2, 0)));
    expect(distintas.map(({ copias }) => copias)).toEqual([[1, 3, 4], [2]]);
  });

  it.each([
    [[1], '1'],
    [[1, 2], '1 y 2'],
    [[1, 2, 3, 4], '1 a 4'],
    [[1, 4], '1 y 4'],
    [[1, 3, 4], '1, 3 y 4'],
    [[1, 2, 3, 6, 7, 8], '1 a 3 y 6 a 8'],
    [[], ''],
  ])('%j se escribe «%s»', (copias, escrito) => {
    expect(escribirCopias(copias)).toBe(escrito);
  });
});

describe('las reglas', () => {
  it('el grupo se mide sobre su máximo, o sobre lo que deja libre el sistema', () => {
    expect(topeDelGrupo(escena('cuantas-caben'))).toBe(256);
    expect(topeDelGrupo(escena('libre'))).toBe(800);
  });

  it('cada trozo de la tabla cuenta una vez, y lo que no ocupa nada no sale', () => {
    const estado = escena('el-grupo-esta-lleno');
    expect(tramosDelGrupo(estado).map(({ que, mib }) => [que, mib])).toEqual([
      ['tabla', 100],
      ['propia', 8],
    ]);
    const lleno = motor.reducir(estado, { tipo: 'leer', mib: 300 }).estado;
    expect(tramosDelGrupo(lleno).map(({ que, mib }) => [que, mib])).toEqual([
      ['tabla', 100],
      ['propia', 8],
      ['archivos', 148],
    ]);
    expect(tramosDelGrupo(lleno).reduce((suma, { parte }) => suma + parte, 0)).toBeCloseTo(1);
    expect(tramosDeLaMaquina(lleno).map(({ mib }) => mib)).toEqual([224, 256]);
  });

  it('lo de cada copia se mide como un trozo de la tabla', () => {
    expect(anchoDeLoSuyo(escena('cuantas-caben'))).toBe(1.2);
  });
});
