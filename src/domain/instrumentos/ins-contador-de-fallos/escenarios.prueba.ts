import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Quien } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const FORK: Accion = { tipo: 'fork' };
const escribir = (proceso: Quien, ...paginas: readonly number[]): readonly Accion[] =>
  paginas.map((pagina) => ({ tipo: 'escribir', proceso, pagina }));
const compartiendo = (...guion: readonly Accion[]): Configuracion => ({
  paginas: 4,
  alDividirse: 'compartir',
  guion,
});

function escena(id: string): Escena {
  const encontrada = escenarios.find((otra) => otra.id === id);
  if (encontrada === undefined) throw new Error(`No existe la escena ${id}`);
  return encontrada;
}

/** Lo que contesta la escena, o lo que contestaría si se le cambiaran los datos. */
function contesta(id: string, cambios: Partial<Escena> = {}): { opcion: string; explicacion: string } {
  const cambiada: Escena = { ...escena(id), ...cambios };
  const respuesta = responder(motor, cambiada, { claveDe: (estado) => JSON.stringify(estado), maximo: 200 });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

/** Las dos historias de una escena, cambiadas de orden. */
function alReves(id: string): Partial<Escena> {
  const { configuracion, comparar } = escena(id);
  if (comparar === undefined) throw new Error(`La escena ${id} tiene que comparar`);
  return { configuracion: comparar.configuracion, comparar: { ...comparar, configuracion } };
}

/** Las dos historias iguales. */
function consigoMisma(id: string): Partial<Escena> {
  const { configuracion, comparar } = escena(id);
  if (comparar === undefined) throw new Error(`La escena ${id} tiene que comparar`);
  return { comparar: { ...comparar, configuracion } };
}

describe('la escena del fork y las cinco escrituras', () => {
  it('copia dos páginas, las del hijo', () => {
    const { opcion, explicacion } = contesta('fork-y-escribir');
    expect(opcion).toBe('Menos páginas que escrituras');
    expect(explicacion).toContain('Se copian 2.');
  });

  it('copia una por escritura si solo escribe el hijo', () => {
    const configuracion = compartiendo(FORK, ...escribir('hijo', 0, 1, 2));
    expect(contesta('fork-y-escribir', { configuracion }).opcion).toBe('Una por cada escritura');
  });

  it('copia todas si los dos escriben en todas', () => {
    const configuracion = compartiendo(FORK, ...escribir('hijo', 0, 1, 2, 3), ...escribir('padre', 0));
    expect(contesta('fork-y-escribir', { configuracion }).opcion).toBe('Todas las del padre');
  });
});

describe('la escena de leer antes de escribir', () => {
  it('leer dobla los fallos', () => {
    const { opcion, explicacion } = contesta('leer-antes-de-escribir');
    expect(opcion).toBe('El que lee y escribe');
    expect(explicacion).toContain('Leyendo antes hay 8 fallos, y escribiendo directamente, 4.');
  });

  it('contesta según los fallos de cada historia', () => {
    const id = 'leer-antes-de-escribir';
    expect(contesta(id, alReves(id)).opcion).toBe('El que solo escribe');
    expect(contesta(id, consigoMisma(id)).opcion).toBe('Los dos tienen los mismos');
  });
});

describe('la escena del hijo que se va', () => {
  it('cuesta cuatro fallos más y ahorra cuatro copias', () => {
    const { opcion, explicacion } = contesta('el-hijo-se-va');
    expect(opcion).toBe('Prometer la copia');
    expect(explicacion).toBe(
      'Prometiendo la copia, el padre acaba con 8 fallos, y copiando todo, con 4. A cambio, la primera copia 0 páginas, y la segunda, 4 que nadie llega a usar.',
    );
  });

  it('contesta según los fallos de cada historia', () => {
    expect(contesta('el-hijo-se-va', alReves('el-hijo-se-va')).opcion).toBe('Copiar todo');
    expect(contesta('el-hijo-se-va', consigoMisma('el-hijo-se-va')).opcion).toBe(
      'Las dos le cuestan los mismos',
    );
  });
});

describe('la escena en la que escriben los dos', () => {
  it('copia lo mismo de las dos maneras y falla ocho veces más con la promesa', () => {
    const { opcion, explicacion } = contesta('los-dos-escriben');
    expect(opcion).toBe('Las dos copian las mismas');
    expect(explicacion).toContain('se copian 4, y copiando todo, 4.');
    expect(explicacion).toContain('12 con la promesa y 4 sin ella');
  });

  it('contesta que copiar todo copia más si el hijo no escribe en todas', () => {
    const configuracion = compartiendo(FORK, ...escribir('hijo', 0));
    expect(contesta('los-dos-escriben', { configuracion }).opcion).toBe('Copiar todo');
  });
});

describe('la escena libre', () => {
  it('empieza con el hijo recién nacido y todo compartido', () => {
    const { configuracion, preparacion = [] } = escena('libre');
    const partida = preparacion.reduce(
      (estado, accion) => motor.reducir(estado, accion).estado,
      motor.iniciar(configuracion),
    );
    expect(partida.hijo?.vivo).toBe(true);
    expect(partida.marcos.map(({ usos }) => usos)).toEqual([0, 2, 2, 2, 2, 0, 0, 0, 0]);
  });
});
