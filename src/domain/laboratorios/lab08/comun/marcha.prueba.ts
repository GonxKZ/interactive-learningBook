import { describe, expect, it } from 'vitest';
import { crearCache, recorrer } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { estructuraDeCajones, motorDeCajones } from './_pruebas/cajones.ts';
import {
  cacheEntera,
  configuracionDeCache,
  cuentasDeAhora,
  iniciarMarcha,
  lineasEnCache,
  quedaAlgo,
  reducirMarcha,
} from './marcha.ts';
import type { Accion } from './marcha.ts';
import { enReposo } from './taller.ts';

const iniciar = (programa: readonly number[], lineas = 4) =>
  iniciarMarcha(estructuraDeCajones, { programa, lineas });

type EstaMarcha = ReturnType<typeof iniciar>;

type EstaTransicion = ReturnType<typeof motorDeCajones.reducir>;

/** Hace varias acciones seguidas y devuelve el estado en que queda y los sucesos de la última. */
function hacer(marcha: EstaMarcha, ...acciones: readonly Accion<number>[]): EstaTransicion {
  let ultima: EstaTransicion = { estado: marcha, sucesos: [] };
  for (const accion of acciones) ultima = reducirMarcha(estructuraDeCajones, ultima.estado, accion);
  return ultima;
}

const PASO: Accion<number> = { tipo: 'paso' };
const TERMINAR: Accion<number> = { tipo: 'terminar' };
const ENFRIAR: Accion<number> = { tipo: 'enfriar' };

describe('una operación paso a paso', () => {
  it('el primer paso la empieza, y el último la cierra con sus cuentas', () => {
    const primero = hacer(iniciar([1]), PASO);
    expect(primero.sucesos.map(({ tipo }) => tipo)).toEqual(['empieza', 'paso', 'trae']);
    expect(primero.estado.enCurso).toMatchObject({ operacion: 1, dados: 1 });
    expect(primero.estado.enCurso?.quedan).toHaveLength(1);
    expect(primero.estado.pendientes).toEqual([]);

    const segundo = hacer(primero.estado, PASO);
    expect(segundo.sucesos.map(({ tipo }) => tipo)).toEqual(['paso', 'termina']);
    expect(segundo.estado.enCurso).toBeNull();
    expect(segundo.estado.datos).toEqual([0, 1, 0, 0]);
    expect(segundo.estado.terminadas).toEqual([
      {
        operacion: 1,
        resultado: 'abierto',
        cuentas: {
          comparaciones: 1,
          fallos: 1,
          lecturas: 2,
          escrituras: 0,
          saltos: 1,
          lineas: 1,
          bytesUtiles: 16,
          bytesTraidos: 64,
        },
      },
    ]);
    expect(quedaAlgo(primero.estado)).toBe(true);
    expect(quedaAlgo(segundo.estado)).toBe(false);
  });

  it('las cuentas se quedan a la vista al acabar y se ponen a cero al empezar la siguiente', () => {
    const { estado } = hacer(iniciar([1, 2]), PASO, PASO);
    expect(cuentasDeAhora(estado)).toMatchObject({ lecturas: 2, comparaciones: 1, fallos: 1 });
    expect(cuentasDeAhora(hacer(estado, PASO).estado)).toMatchObject({
      lecturas: 1,
      comparaciones: 1,
      fallos: 1,
    });
  });

  it('una operación sin pasos empieza y acaba a la vez, sin tocar nada', () => {
    const { estado, sucesos } = hacer(iniciar([3]), PASO);
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['empieza', 'termina']);
    expect(estado.terminadas[0]?.cuentas.lineas).toBe(0);
    expect(estado.traidas).toBe(0);
  });

  it('terminar da todos los pasos que quedan, y solo los de esa operación', () => {
    const { estado, sucesos } = hacer(iniciar([1, 2]), TERMINAR);
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['empieza', 'paso', 'trae', 'paso', 'termina']);
    expect(estado.terminadas).toHaveLength(1);
    expect(estado.pendientes).toEqual([2]);
    const aMedias = hacer(iniciar([1, 2]), PASO, TERMINAR);
    expect(aMedias.sucesos.map(({ tipo }) => tipo)).toEqual(['paso', 'termina']);
    expect(aMedias.estado).toEqual(estado);
  });

  it('sin nada en la lista, no cambia y lo dice', () => {
    const vacia = iniciar([]);
    for (const accion of [PASO, TERMINAR]) {
      const { estado, sucesos } = hacer(vacia, accion);
      expect(estado).toBe(vacia);
      expect(sucesos).toEqual([{ tipo: 'nada' }]);
    }
    expect(motorDeCajones.siguiente(vacia)).toBeNull();
    expect(motorDeCajones.siguiente(iniciar([1]))).toEqual(PASO);
  });
});

describe('lo que pide el lector', () => {
  it('se pone delante de lo que quedaba, aunque haya una operación a medias', () => {
    const { estado, sucesos } = hacer(iniciar([1, 2]), PASO, { tipo: 'pedir', operacion: 0 });
    expect(sucesos).toEqual([{ tipo: 'pide', operacion: 0 }]);
    expect(estado.pendientes).toEqual([0, 2]);
    expect(estado.enCurso?.operacion).toBe(1);
  });

  it('si no se puede hacer, se rechaza en el acto y no cambia nada', () => {
    const marcha = iniciar([1]);
    const { estado, sucesos } = hacer(marcha, { tipo: 'pedir', operacion: 9 });
    expect(estado).toBe(marcha);
    expect(sucesos).toEqual([{ tipo: 'rechaza', operacion: 9, motivo: 'Solo hay 4 cajones.' }]);
  });

  it('con una operación a medias espera, y al llegarle el turno sale de la lista si no se puede', () => {
    const { estado } = hacer(iniciar([1]), PASO, { tipo: 'pedir', operacion: 9 });
    expect(estado.pendientes).toEqual([9]);
    const despues = hacer(estado, PASO, PASO);
    expect(despues.sucesos).toEqual([{ tipo: 'rechaza', operacion: 9, motivo: 'Solo hay 4 cajones.' }]);
    expect(despues.estado.pendientes).toEqual([]);
    expect(despues.estado.enCurso).toBeNull();
    expect(despues.estado.terminadas).toHaveLength(1);
  });
});

describe('la caché por la que pasan los accesos', () => {
  it('trae cada línea la primera vez y la encuentra después', () => {
    const { estado } = hacer(iniciar([1, 1, 2]), TERMINAR, TERMINAR, TERMINAR);
    expect(estado.terminadas.map(({ cuentas }) => cuentas.fallos)).toEqual([1, 0, 1]);
    expect(estado.traidas).toBe(2);
    expect(lineasEnCache(estado.cache)).toBe(2);
  });

  it('dice la dirección de las líneas que trae', () => {
    const { sucesos } = hacer(iniciar([2]), PASO);
    expect(sucesos.at(-1)).toEqual({ tipo: 'trae', lineas: [0x180] });
  });

  it('si solo cabe una línea, alternar entre dos cajones falla siempre', () => {
    const { estado } = hacer(iniciar([1, 2, 1, 2], 1), TERMINAR, TERMINAR, TERMINAR, TERMINAR);
    expect(estado.terminadas.map(({ cuentas }) => cuentas.fallos)).toEqual([1, 1, 1, 1]);
    expect(estado.traidas).toBe(4);
  });

  it('enfriar la vacía sin que el reloj retroceda, y una caché vacía no se enfría', () => {
    const caliente = hacer(iniciar([1, 1]), TERMINAR).estado;
    const { estado, sucesos } = hacer(caliente, ENFRIAR);
    expect(sucesos).toEqual([{ tipo: 'enfria', lineas: 1 }]);
    expect(lineasEnCache(estado.cache)).toBe(0);
    expect(estado.traidas).toBe(1);
    expect(hacer(estado, TERMINAR).estado.terminadas.at(-1)?.cuentas.fallos).toBe(1);
    const otraVez = hacer(estado, ENFRIAR);
    expect(otraVez.estado).toBe(estado);
    expect(otraVez.sucesos).toEqual([{ tipo: 'ya-fria' }]);
  });
});

describe('una caché entera', () => {
  // Cuatro vías en un solo conjunto: dos con una línea y dos libres.
  const configuracion = configuracionDeCache({ bytes: 256, vias: 4, bytesPorLinea: 64 });
  const vacia = crearCache(configuracion);
  const { estado: cache } = recorrer(configuracion, vacia, [
    { tipo: 'lectura', direccion: 0, bytes: 8 },
    { tipo: 'lectura', direccion: 64, bytes: 8 },
  ]);
  const [primero] = cache.niveles;
  const con = (cambios: Partial<(typeof primero.conjuntos)[number]>): typeof cache => ({
    ...cache,
    niveles: [{ ...primero, conjuntos: primero.conjuntos.map((uno) => ({ ...uno, ...cambios })) }],
  });
  const { vias = [], orden = [] } = primero.conjuntos[0] ?? {};
  const [una = null, , ...libres] = vias;

  it('lo está al empezar y después de usarla', () => {
    expect(orden).toEqual([1, 0]);
    expect(cacheEntera(vacia)).toBe(true);
    expect(cacheEntera(cache)).toBe(true);
  });

  it.each([
    ['repite una línea', { vias: [una, una, ...libres] }],
    ['olvida una vía ocupada', { orden: orden.slice(1) }],
    ['apunta dos veces la misma', { orden: [0, 0] }],
    ['apunta una que está libre', { orden: [...orden, 2] }],
    ['pierde una línea sin quitarla del orden', { vias: [una, null, ...libres] }],
  ])('no lo está si %s', (_, cambios) => {
    expect(cacheEntera(con(cambios))).toBe(false);
  });
});

describe('un invariante en reposo', () => {
  it('no se mira mientras hay una operación a medias', () => {
    const nunca = enReposo<EstaMarcha['datos'], number, object, string>(() => false);
    expect(nunca(hacer(iniciar([1]), PASO).estado)).toBe(true);
    expect(nunca(iniciar([1]))).toBe(false);
  });
});
