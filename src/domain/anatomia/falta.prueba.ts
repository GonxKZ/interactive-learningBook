import { describe, expect, it } from 'vitest';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia, Pieza } from './anatomia.ts';
import { loQueFaltaSin } from './falta.ts';
import type { Falta } from './falta.ts';
import type { Relacion, TipoDeRelacion } from './relacion.ts';

const pieza = (id: string, padre: string | null = null): Pieza => ({
  id,
  padre,
  nombre: id,
  categoria: 'ilustracion',
  queEs: 'q',
  porQue: 'p',
  sinElla: 's',
});
const relacion = (
  desde: string,
  tipo: TipoDeRelacion,
  hacia: string,
  extra: Partial<Relacion> = {},
): Relacion => ({ desde, tipo, hacia, explicacion: 'Porque sí', ...extra });
const sin = (
  quitadas: readonly string[],
  piezas: readonly Pieza[],
  relaciones: readonly Relacion[],
): Falta => {
  const anatomia: Anatomia = { piezas, relaciones, recorridos: [] };
  return loQueFaltaSin(quitadas, anatomia, indexarAnatomia(anatomia));
};

const MEMORIA = [
  pieza('nucleo'),
  pieza('l1', 'nucleo'),
  pieza('linea', 'l1'),
  pieza('l2'),
  pieza('dram'),
  pieza('celda', 'dram'),
  pieza('condensador', 'celda'),
];
const CAMINO = [
  relacion('dram', 'alimenta', 'l2'),
  relacion('l2', 'necesita', 'dram'),
  relacion('l1', 'necesita', 'l2'),
  relacion('condensador', 'alimenta', 'celda'),
  relacion('linea', 'copia', 'celda'),
];

describe('lo que falta al quitar una pieza', () => {
  it('se va con todas sus partes, por hondas que estén', () => {
    expect(sin(['dram'], MEMORIA, CAMINO).seVan).toEqual(['dram', 'celda', 'condensador']);
  });

  it('se queda suelto lo que la unía a lo que sigue en pie, a ella y a sus partes', () => {
    expect(sin(['dram'], MEMORIA, CAMINO).sueltas).toEqual([
      { relacion: 0, tipo: 'alimenta', queda: 'l2', falta: 'dram' },
      { relacion: 1, tipo: 'necesita', queda: 'l2', falta: 'dram' },
      { relacion: 4, tipo: 'copia', queda: 'linea', falta: 'celda' },
    ]);
  });

  it('deja de funcionar lo que la necesita, en cadena, cada cosa después de la que la sostenía', () => {
    expect(sin(['dram'], MEMORIA, CAMINO).caidas).toEqual([
      { pieza: 'l2', orden: 1, causa: { tipo: 'necesita', de: 'dram', relacion: 1 } },
      { pieza: 'l1', orden: 2, causa: { tipo: 'necesita', de: 'l2', relacion: 2 } },
      { pieza: 'linea', orden: 2, causa: { tipo: 'parte', de: 'l1' } },
    ]);
  });

  it('a lo que solo recibe datos de ella se le corta el vínculo y no se apaga', () => {
    expect(sin(['l2'], MEMORIA, [relacion('l2', 'alimenta', 'l1')])).toEqual({
      seVan: ['l2'],
      sueltas: [{ relacion: 0, tipo: 'alimenta', queda: 'l1', falta: 'l2' }],
      caidas: [],
    });
  });

  it('un vínculo con otra lámina no se corta, aunque allí haya una pieza con el mismo nombre', () => {
    const fuera = relacion('l1', 'necesita', 'dram', { enLamina: 'lam-placa' });
    expect(sin(['dram'], MEMORIA, [fuera])).toMatchObject({ sueltas: [], caidas: [] });
  });

  it('sin quitar nada, o quitando algo que no está, no cambia nada', () => {
    const nada = { seVan: [], sueltas: [], caidas: [] };
    expect(sin([], MEMORIA, CAMINO)).toEqual(nada);
    expect(sin(['no-esta'], MEMORIA, CAMINO)).toEqual(nada);
  });

  it('entre dos que se van a la vez no queda nada suelto', () => {
    expect(sin(['dram', 'l2'], MEMORIA, CAMINO).sueltas).toEqual([
      { relacion: 2, tipo: 'necesita', queda: 'l1', falta: 'l2' },
      { relacion: 4, tipo: 'copia', queda: 'linea', falta: 'celda' },
    ]);
  });
});

describe('un grupo que aguanta mientras le queden las justas', () => {
  const dosDe = (...miembros: readonly string[]): Relacion[] =>
    miembros.map((uno) => relacion('lider', 'necesita', uno, { quorum: { grupo: 'mayoria', minimo: 2 } }));

  it('cae justo después de la primera que ya no puede perder', () => {
    const piezas = ['r1', 'r2', 'r3', 'rele', 'lider'].map((id) => pieza(id));
    const cadena = [
      ...dosDe('r1', 'r2', 'r3'),
      relacion('rele', 'necesita', 'r1'),
      relacion('r2', 'necesita', 'rele'),
    ];
    expect(sin(['r1'], piezas, cadena).caidas).toEqual([
      { pieza: 'rele', orden: 1, causa: { tipo: 'necesita', de: 'r1', relacion: 3 } },
      { pieza: 'r2', orden: 2, causa: { tipo: 'necesita', de: 'rele', relacion: 4 } },
      {
        pieza: 'lider',
        orden: 3,
        causa: { tipo: 'quorum', grupo: 'mayoria', minimo: 2, miembros: 3, perdidos: ['r1', 'r2'] },
      },
    ]);
  });

  it('las que se pierden de más no lo retrasan', () => {
    const piezas = ['r1', 'r2', 'r3', 'lider'].map((id) => pieza(id));
    const cadena = [...dosDe('r3', 'r1', 'r2'), relacion('r3', 'necesita', 'r1')];
    expect(sin(['r1', 'r2'], piezas, cadena).caidas.map(({ pieza: una, orden }) => [una, orden])).toEqual([
      ['r3', 1],
      ['lider', 1],
    ]);
  });
});
