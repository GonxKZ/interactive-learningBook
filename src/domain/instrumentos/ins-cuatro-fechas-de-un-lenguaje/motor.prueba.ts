import { describe, expect, it } from 'vitest';
import { FECHAS, LENGUAJES, esFechada } from './lenguajes.ts';
import type { Fecha, IdLenguaje } from './lenguajes.ts';
import { TODOS, cruces, enumerar, motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const pila = (lenguajes: readonly IdLenguaje[] = TODOS, guion: readonly Fecha[] = []): Estado =>
  motor.iniciar({ lenguajes, guion });

const hacer = (estado: Estado, ...acciones: readonly Accion[]) => {
  let ahora = estado;
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(ahora, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ahora = paso.estado;
  }
  return { estado: ahora, textos };
};

describe('los datos', () => {
  it('la pila entera los lleva a todos', () => {
    expect(TODOS.toSorted()).toEqual(Object.keys(LENGUAJES).toSorted());
  });

  it.each(TODOS)('en %s, ninguna fecha va antes de que se empezara', (cual) => {
    const fechas = FECHAS.map((fecha) => LENGUAJES[cual].marcas[fecha]).filter(esFechada);
    const [primera] = fechas;
    for (const una of fechas) expect(una.ano).toBeGreaterThanOrEqual(primera?.ano ?? 0);
  });
});

describe('ordenar', () => {
  it.each([
    ['invencion', 'fortran c ml scheme cpp erlang haskell python javascript rust go java'],
    ['primera', 'fortran c ml cpp erlang python haskell java javascript rust scheme go'],
    ['norma', 'c scheme javascript cpp'],
    ['adopcion', 'fortran c scheme cpp python erlang java javascript rust'],
  ] as const)('por %s', (por, orden) => {
    const esperado = orden.split(' ');
    const { estado } = hacer(pila(), { tipo: 'ordena', por });
    expect(estado.orden.slice(0, esperado.length).toSorted()).toEqual(esperado.toSorted());
    expect(estado.orden.filter((cual) => esFechada(LENGUAJES[cual].marcas[por]))).toEqual(
      esperado.filter((cual) =>
        estado.orden.some((uno) => uno === cual && esFechada(LENGUAJES[uno].marcas[por])),
      ),
    );
  });

  it('cuenta las parejas que se dan la vuelta', () => {
    expect(cruces(['c', 'scheme', 'cpp', 'javascript'], 'invencion', 'norma')).toEqual([
      ['cpp', 'javascript'],
    ]);
    expect(cruces(TODOS, 'invencion', 'invencion')).toEqual([]);
    // Python se empezó dos años después que Haskell y funcionó antes.
    expect(cruces(TODOS, 'invencion', 'primera')).toEqual([['haskell', 'python']]);
  });

  it('lo cuenta', () => {
    const { textos } = hacer(
      pila(['c', 'cpp', 'javascript', 'go'], ['invencion', 'norma']),
      { tipo: 'sigue' },
      { tipo: 'sigue' },
      { tipo: 'sigue' },
    );
    expect(textos).toEqual([
      'Las fichas van por cuándo se empezó.',
      'Las fichas van por cuándo tuvo norma. Debajo queda la de Go, sin fecha. Se da la vuelta una pareja respecto a ordenar por cuándo se empezó.',
      'No queda ninguna fecha en la lista. Elige tú una.',
    ]);
  });

  it('por la misma fecha no hace nada', () => {
    const { estado, textos } = hacer(
      pila(),
      { tipo: 'ordena', por: 'norma' },
      { tipo: 'ordena', por: 'norma' },
    );
    expect(textos.at(-1)).toBe('Ya están ordenadas por esa fecha.');
    expect(estado.antes).toBeNull();
  });
});

describe('las fichas', () => {
  it('dicen lo que falta y por qué', () => {
    const { estado } = hacer(pila(), { tipo: 'ordena', por: 'norma' });
    expect(motor.examinar(estado, 'pila/go')?.valor).toBe(
      'la 12.ª de 12, no tiene'.replace('12.ª', `${estado.orden.indexOf('go') + 1}.ª`),
    );
    expect(motor.examinar(estado, 'pila/fortran/norma')?.valor).toBe('no se sabe');
    expect(motor.examinar(estado, 'pila/cpp/norma')?.valor).toBe('1998');
    expect(motor.examinar(estado, 'pila/cobol')).toBeNull();
    expect(motor.examinar(estado, 'pila/cpp/precio')).toBeNull();
  });

  it('se quitan y se ponen', () => {
    const { estado, textos } = hacer(
      pila(['c', 'go', 'rust'], ['invencion']),
      { tipo: 'sigue' },
      { tipo: 'quita', cual: 'rust' },
      { tipo: 'quita', cual: 'go' },
      { tipo: 'pone', cual: 'c' },
      { tipo: 'pone', cual: 'fortran' },
    );
    expect(estado.orden).toEqual(['fortran', 'c', 'go']);
    expect(textos.slice(1)).toEqual([
      'Sale de la pila la ficha de Rust.',
      'Con una ficha sola no hay nada que ordenar.',
      'La ficha de C ya está en la pila.',
      'Entra en la pila la ficha de FORTRAN.',
    ]);
  });

  it('enumera como se escribe', () => {
    expect([[], ['uno'], ['uno', 'dos'], ['uno', 'dos', 'tres']].map(enumerar)).toEqual([
      '',
      'uno',
      'uno y dos',
      'uno, dos y tres',
    ]);
  });
});
