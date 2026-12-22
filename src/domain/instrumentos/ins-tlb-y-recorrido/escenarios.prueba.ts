import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const LEER: Accion = { tipo: 'leer' };
const VACIAR: Accion = { tipo: 'vaciar' };

function escena(id: string): Escena {
  const encontrada = escenarios.find((otra) => otra.id === id);
  if (encontrada === undefined) throw new Error(`No existe la escena ${id}`);
  return encontrada;
}

/** Lo que contesta la escena, o lo que contestaría si se le cambiaran los datos. */
function contesta(id: string, cambios: Partial<Escena> = {}): { opcion: string; explicacion: string } {
  const cambiada: Escena = { ...escena(id), horizonte: 200, ...cambios };
  const respuesta = responder(motor, cambiada, { claveDe: (estado) => JSON.stringify(estado), maximo: 1000 });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

const enteros = (cuantos: number, paso: number): Configuracion => ({
  entradas: 8,
  reemplazo: 'la-mas-antigua',
  semilla: 7,
  recorrido: { forma: 'array', enteros: cuantos, paso, vueltas: 1 },
});

describe('la escena de leer seguido', () => {
  it('reparte ocho fallos entre 8192 enteros', () => {
    // 8192 lecturas de datos y 8 × 4 de tablas son 8224, y entre 8192 dan 1,0039.
    const { opcion, explicacion } = contesta('seguido');
    expect(opcion).toBe('Una y un poco más');
    expect(explicacion).toContain('Salen 1,004. Hubo 8 fallos');
    expect(explicacion).toContain('Repartidas entre 8192 enteros');
  });

  it('contesta cinco si cada lectura estrena página', () => {
    const { opcion, explicacion } = contesta('seguido', { configuracion: enteros(8 * 1024, 1024) });
    expect(opcion).toBe('Cinco');
    expect(explicacion).toContain('Salen 5. Hubo 8 fallos');
  });

  it('con cuatro lecturas por página ya no es «un poco más»', () => {
    // Cuatro datos y cuatro entradas de las tablas: ocho lecturas para cuatro enteros.
    const { opcion, explicacion } = contesta('seguido', { configuracion: enteros(1024, 256) });
    expect(opcion).toBe('Cinco');
    expect(explicacion).toContain('Salen 2. Hubo 1 fallos');
  });
});

describe('la escena de la página de más', () => {
  const { configuracion } = escena('una-pagina-de-mas');
  const alAzar: Configuracion = { ...configuracion, reemplazo: 'al-azar' };

  it('falla siempre echando la más antigua, y al azar acierta algo', () => {
    const { opcion, explicacion } = contesta('una-pagina-de-mas');
    expect(opcion).toBe('Echar una al azar');
    expect(explicacion).toContain('Echando la más antigua hay 36 fallos en 36 lecturas');
  });

  it('contesta según los fallos de cada historia', () => {
    const rotulos = ['Una', 'Otra'] as const;
    const cambiadas = { configuracion: alAzar, comparar: { rotulos, configuracion } };
    expect(contesta('una-pagina-de-mas', cambiadas).opcion).toBe('Echar la más antigua');
    const iguales = { comparar: { rotulos, configuracion } };
    expect(contesta('una-pagina-de-mas', iguales).opcion).toBe('Aciertan lo mismo');
  });
});

describe('la escena de la matriz', () => {
  it('hace dos veces y media más lecturas por columnas', () => {
    // Por columnas fallan las 64, a cinco lecturas. Por filas, la primera de cada una de las 16.
    const { opcion, explicacion } = contesta('filas-y-columnas');
    expect(opcion).toBe('Más del doble');
    expect(explicacion).toContain('Por columnas son 320 y por filas, 128.');
    expect(explicacion).toContain('fallan las 64 lecturas');
    expect(explicacion).toContain('la primera de cada fila, 16 en total');
  });

  it('contesta que las mismas si caben todas las filas', () => {
    const { configuracion, comparar } = escena('filas-y-columnas');
    if (comparar === undefined) throw new Error('La escena de la matriz tiene que comparar');
    const sinApuros = { entradas: 16 };
    const { opcion } = contesta('filas-y-columnas', {
      configuracion: { ...configuracion, ...sinApuros },
      comparar: { ...comparar, configuracion: { ...comparar.configuracion, ...sinApuros } },
    });
    expect(opcion).toBe('Las mismas');
  });
});

describe('la escena de volver de otro proceso', () => {
  const dosVueltas = (paginas: number): Partial<Escena> => {
    const vuelta = Array.from({ length: paginas }, () => LEER);
    const configuracion: Configuracion = {
      ...enteros(paginas * 1024, 1024),
      recorrido: { forma: 'array', enteros: paginas * 1024, paso: 1024, vueltas: 2 },
    };
    return {
      configuracion,
      preparacion: [...vuelta, VACIAR],
      comparar: { rotulos: ['Se ha vaciado', 'Sigue como estaba'], configuracion, preparacion: vuelta },
    };
  };

  it('cobra cuatro lecturas de más por cada una de las cuatro páginas', () => {
    const { opcion, explicacion } = contesta('volver-de-otro-proceso');
    expect(opcion).toBe('Dieciséis');
    expect(explicacion).toContain('Son 16, cuatro por cada una');
  });

  it('con una sola página cobra cuatro, y con dos ya son más', () => {
    expect(contesta('volver-de-otro-proceso', dosVueltas(1)).opcion).toBe('Cuatro');
    expect(contesta('volver-de-otro-proceso', dosVueltas(2)).explicacion).toContain('Son 8,');
    expect(contesta('volver-de-otro-proceso', dosVueltas(2)).opcion).toBe('Dieciséis');
  });

  it('no cobra nada si no se ha vaciado', () => {
    const intacta = { preparacion: [LEER, LEER, LEER, LEER] };
    expect(contesta('volver-de-otro-proceso', intacta).opcion).toBe(
      'Ninguna, porque las páginas siguen en la memoria',
    );
  });
});
