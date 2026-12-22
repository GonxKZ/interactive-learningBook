import { describe, expect, it } from 'vitest';
import { crearRed } from './red.ts';
import type { VinculoEntreTerminos } from './termino.ts';

/** `a: 'b c'` quiere decir que para entender «a» hacen falta «b» y «c». */
function red(apoyos: Readonly<Record<string, string>>, vinculo: VinculoEntreTerminos = 'presupone') {
  return crearRed(
    Object.entries(apoyos).map(([id, necesita]) => ({
      id,
      nombre: id,
      vecinos: necesita
        .split(' ')
        .filter((otro) => otro !== '')
        .map((termino) => ({ termino, vinculo, explicacion: 'Porque sí.' })),
    })),
  );
}
const MEMORIA = red({
  puntero: 'direccion objeto',
  bit: '',
  byte: 'bit',
  memoria: 'byte',
  direccion: 'memoria',
  objeto: 'memoria',
  'vida-util': 'objeto',
});

describe('la red de palabras', () => {
  it('están todas, por orden alfabético y con la ordenación del español', () => {
    expect(red({ zeta: '', ñu: '', nube: '', árbol: '' }).palabras).toEqual(['árbol', 'nube', 'ñu', 'zeta']);
  });

  it('dice qué hay que saber antes, en el orden en que conviene leerlo', () => {
    expect(MEMORIA.necesita('puntero')).toEqual(['direccion', 'objeto']);
    expect(MEMORIA.antes('puntero')).toEqual(['bit', 'byte', 'memoria', 'direccion', 'objeto']);
    expect(MEMORIA.antes('bit')).toEqual([]);
  });

  it('dice todo lo que se vendría abajo sin una palabra', () => {
    expect(MEMORIA.necesitan('memoria')).toEqual(['direccion', 'objeto']);
    expect(MEMORIA.despues('memoria')).toEqual(['direccion', 'objeto', 'puntero', 'vida-util']);
    expect(MEMORIA.despues('puntero')).toEqual([]);
  });

  it('cada palabra está justo encima de la más alta que necesita', () => {
    expect(MEMORIA.palabras.map((id) => `${id} ${MEMORIA.estrato(id)}`)).toEqual([
      'bit 0',
      'byte 1',
      'direccion 3',
      'memoria 2',
      'objeto 3',
      'puntero 4',
      'vida-util 4',
    ]);
  });

  it('entender lo particular pide lo general; las partes, los parecidos y las alternativas, no', () => {
    expect(red({ a: 'b', b: '' }, 'es-un').necesita('a')).toEqual(['b']);
    for (const vinculo of ['parte-de', 'se-implementa-con', 'se-distingue-de', 'alternativa-a'] as const) {
      expect(red({ a: 'b', b: '' }, vinculo).necesita('a'), vinculo).toEqual([]);
    }
  });

  it('una palabra sin ficha todavía no cuenta, ni una que se necesita a sí misma', () => {
    const { necesita, estrato } = red({ a: 'a b sin-ficha b', b: '' });
    expect(necesita('a')).toEqual(['b']);
    expect(estrato('a')).toBe(1);
  });

  it('dos que se explican la una a la otra están a la misma altura, encima de lo que pide cualquiera', () => {
    const { estrato, antes } = red({ alu: 'bandera', bandera: 'alu bit', bit: '', salto: 'alu' });
    expect(['bit', 'alu', 'bandera', 'salto'].map(estrato)).toEqual([0, 1, 1, 2]);
    expect(antes('alu')).toEqual(['bit', 'bandera']);
  });

  it('de una palabra que no está no se sabe nada, y su nombre es su identificador', () => {
    expect([MEMORIA.necesita('x'), MEMORIA.antes('x'), MEMORIA.despues('x')]).toEqual([[], [], []]);
    expect(MEMORIA.nombre('x')).toBe('x');
  });
});
