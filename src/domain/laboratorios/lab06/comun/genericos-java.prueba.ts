import { describe, expect, it } from 'vitest';
import {
  borrar,
  clase,
  compilar,
  descriptorDe,
  escribirTipo,
  firmaDe,
  INT,
  variable,
  VOID,
} from './genericos-java.ts';
import type { ClaseGenerica, MetodoGenerico } from './genericos-java.ts';

const T = variable('T');
const metodo = (
  nombre: string,
  parametros: MetodoGenerico['parametros'],
  devuelve: MetodoGenerico['devuelve'],
  abstracto = false,
): MetodoGenerico => ({ nombre, parametros, devuelve, abstracto });

const COMPARABLE: ClaseGenerica = {
  nombre: 'Comparable',
  esInterfaz: true,
  variables: [{ nombre: 'T', cota: null }],
  padre: null,
  interfaces: [],
  metodos: [metodo('compareTo', [T], INT, true)],
};
const CAJA: ClaseGenerica = {
  nombre: 'Caja',
  esInterfaz: false,
  variables: [{ nombre: 'T', cota: clase('Comparable', T) }],
  padre: null,
  interfaces: [clase('Comparable', clase('Caja', T))],
  metodos: [metodo('compareTo', [clase('Caja', T)], INT), metodo('poner', [T], VOID), metodo('dame', [], T)],
};
const sencilla = (nombre: string, cambios: Partial<ClaseGenerica>): ClaseGenerica => ({
  nombre,
  esInterfaz: false,
  variables: [],
  padre: null,
  interfaces: [],
  metodos: [],
  ...cambios,
});

describe('borrar los tipos', () => {
  it('cambia cada variable por su límite, o por `Object` si no tiene', () => {
    expect(escribirTipo(borrar(T, [{ nombre: 'T', cota: null }]))).toBe('Object');
    expect(escribirTipo(borrar(T, CAJA.variables))).toBe('Comparable');
    expect(
      escribirTipo(
        borrar(variable('U'), [
          { nombre: 'T', cota: clase('Integer') },
          { nombre: 'U', cota: T },
        ]),
      ),
    ).toBe('Integer');
  });

  it('quita los argumentos y deja los primitivos', () => {
    expect(escribirTipo(borrar(clase('Caja', clase('Caja', T)), CAJA.variables))).toBe('Caja');
    expect(escribirTipo(borrar(INT, []))).toBe('int');
  });
});

describe('los descriptores y las firmas', () => {
  it('el descriptor lleva los tipos borrados y la firma, los de verdad', () => {
    const [comparar, , dame] = CAJA.metodos;
    if (comparar === undefined || dame === undefined) throw new Error('Faltan métodos');
    expect(descriptorDe(comparar, CAJA.variables)).toBe('(LCaja;)I');
    expect(firmaDe(comparar)).toBe('(LCaja<TT;>;)I');
    expect(descriptorDe(dame, CAJA.variables)).toBe('()Ljava/lang/Comparable;');
    expect(firmaDe(dame)).toBe('()TT;');
    expect(firmaDe(metodo('igual', [clase('Object')], INT))).toBeNull();
  });
});

describe('los puentes', () => {
  it('unen el método de la interfaz con el de la clase', () => {
    const caja = compilar([COMPARABLE, CAJA]).find(({ nombre }) => nombre === 'Caja');
    expect(caja?.puentes).toEqual([
      {
        nombre: 'compareTo',
        descriptor: '(Ljava/lang/Object;)I',
        por: 'Comparable',
        llama: { clase: 'Caja', descriptor: '(LCaja;)I' },
        conversiones: ['Caja'],
        alVolver: null,
      },
    ]);
  });

  it('también cuando solo cambia lo que devuelve', () => {
    const deTexto = sencilla('CajaDeTexto', {
      padre: clase('Caja', clase('String')),
      metodos: [metodo('dame', [], clase('String'))],
    });
    const hecha = compilar([COMPARABLE, CAJA, deTexto]).at(-1);
    expect(hecha?.puentes).toEqual([
      {
        nombre: 'dame',
        descriptor: '()Ljava/lang/Comparable;',
        por: 'Caja',
        llama: { clase: 'CajaDeTexto', descriptor: '()Ljava/lang/String;' },
        conversiones: [],
        alVolver: null,
      },
    ]);
  });

  it('no hacen falta si al borrar queda lo mismo', () => {
    const hija = sencilla('Hija', {
      variables: [{ nombre: 'T', cota: clase('Comparable', T) }],
      padre: clase('Caja', T),
      metodos: [metodo('dame', [], T)],
    });
    expect(compilar([COMPARABLE, CAJA, hija]).at(-1)?.puentes).toEqual([]);
  });

  it('se repiten en la nieta solo si vuelve a escribir el método', () => {
    const NODO = sencilla('Nodo', {
      variables: [{ nombre: 'T', cota: null }],
      metodos: [metodo('poner', [T], VOID)],
    });
    const deEnteros = sencilla('DeEnteros', {
      padre: clase('Nodo', clase('Integer')),
      metodos: [metodo('poner', [clase('Integer')], VOID)],
    });
    const nieta = sencilla('Nieta', { padre: clase('DeEnteros') });
    const terca = sencilla('Terca', { ...nieta, nombre: 'Terca', metodos: deEnteros.metodos });
    const puentes = compilar([NODO, deEnteros, nieta, terca]).map((una) => una.puentes.length);
    expect(puentes).toEqual([0, 1, 0, 1]);
  });

  it('los pone la clase que junta un método heredado con una interfaz', () => {
    const FUENTE = sencilla('Fuente', {
      esInterfaz: true,
      variables: [{ nombre: 'T', cota: null }],
      metodos: [metodo('dame', [], T, true)],
    });
    const base = sencilla('Base', { metodos: [metodo('dame', [], clase('String'))] });
    const junta = sencilla('Junta', {
      padre: clase('Base'),
      interfaces: [clase('Fuente', clase('String'))],
    });
    expect(compilar([FUENTE, base, junta]).at(-1)?.puentes).toMatchObject([
      { descriptor: '()Ljava/lang/Object;', llama: { clase: 'Base', descriptor: '()Ljava/lang/String;' } },
    ]);
  });

  it('los llevan también las interfaces y los métodos sin cuerpo', () => {
    const FUENTE = sencilla('Fuente', {
      esInterfaz: true,
      variables: [{ nombre: 'T', cota: null }],
      metodos: [metodo('dame', [], T, true)],
    });
    const deTextos = sencilla('DeTextos', {
      esInterfaz: true,
      interfaces: [clase('Fuente', clase('String'))],
      metodos: [metodo('dame', [], clase('String'), true)],
    });
    const abstracta = sencilla('Abstracta', { interfaces: [clase('DeTextos')] });
    const compiladas = compilar([FUENTE, deTextos, abstracta]);
    expect(compiladas.map(({ puentes }) => puentes.length)).toEqual([0, 1, 0]);
  });

  it('convierten lo que devuelve el método si promete menos de lo que se pide', () => {
    const FUENTE = sencilla('Fuente', {
      esInterfaz: true,
      metodos: [metodo('dame', [], clase('Integer'), true), metodo('poner', [clase('Integer')], VOID, true)],
    });
    const base = sencilla('Base', {
      variables: [{ nombre: 'T', cota: null }],
      metodos: [metodo('dame', [], T), metodo('poner', [T], VOID)],
    });
    const junta = sencilla('Junta', {
      padre: clase('Base', clase('Integer')),
      interfaces: [clase('Fuente')],
    });
    expect(compilar([FUENTE, base, junta]).at(-1)?.puentes).toMatchObject([
      { nombre: 'dame', descriptor: '()Ljava/lang/Integer;', alVolver: 'Integer' },
      { nombre: 'poner', descriptor: '(Ljava/lang/Integer;)V', conversiones: [null], alVolver: null },
    ]);
  });

  it('hacen falta también si el método encaja con el heredado después de borrarlo', () => {
    const NODO = sencilla('Nodo', {
      variables: [{ nombre: 'T', cota: null }],
      metodos: [metodo('poner', [T], VOID)],
    });
    const acotado = sencilla('Acotado', {
      variables: [{ nombre: 'T', cota: clase('Integer') }],
      padre: clase('Nodo', T),
      metodos: [metodo('poner', [clase('Integer')], VOID)],
    });
    expect(compilar([NODO, acotado]).at(-1)?.puentes).toMatchObject([{ conversiones: ['Integer'] }]);
  });

  it('no se añaden si otro método ya tiene ese descriptor', () => {
    const PONEDOR = sencilla('Ponedor', {
      esInterfaz: true,
      variables: [{ nombre: 'T', cota: null }],
      metodos: [metodo('poner', [T], VOID, true)],
    });
    const abuela = sencilla('Abuela', { metodos: [metodo('poner', [clase('Integer')], VOID)] });
    const madre = sencilla('Madre', {
      padre: clase('Abuela'),
      metodos: [metodo('poner', [clase('Object')], VOID)],
    });
    const hija = (padre: string): ClaseGenerica =>
      sencilla('Hija', { padre: clase(padre), interfaces: [clase('Ponedor', clase('Integer'))] });
    const cuantos = (padre: string): number | undefined =>
      compilar([PONEDOR, abuela, madre, hija(padre)]).at(-1)?.puentes.length;
    expect([cuantos('Abuela'), cuantos('Madre')]).toEqual([1, 0]);
  });
});
