import { describe, expect, it } from 'vitest';

import {
  type ClaseJava,
  disponerArregloJava,
  disponerObjetoJava,
  tablaDeInterfaces,
  tablaJava,
} from './java.ts';

const desplazamientos = (clases: readonly ClaseJava[], nombre: string): Record<string, number> =>
  Object.fromEntries(
    disponerObjetoJava(clases, nombre).campos.map((campo) => [campo.nombre, campo.desplazamiento]),
  );

const mezcla: ClaseJava = {
  nombre: 'Mix',
  padre: null,
  campos: [
    { nombre: 'z', tipo: 'boolean' },
    { nombre: 'ch', tipo: 'char' },
    { nombre: 's', tipo: 'short' },
    { nombre: 'f', tipo: 'float' },
    { nombre: 'l', tipo: 'long' },
    { nombre: 'o', tipo: 'referencia' },
    { nombre: 'i', tipo: 'int' },
    { nombre: 'b2', tipo: 'byte' },
    { nombre: 'd', tipo: 'double' },
    { nombre: 'o2', tipo: 'referencia' },
  ],
  metodos: [],
};

describe('disponerObjetoJava, con el reparto de campos de HotSpot en el JDK 21', () => {
  it('deja en dieciséis bytes un objeto sin campos: la cabecera y el relleno', () => {
    expect(disponerObjetoJava([], 'Object')).toEqual({ clase: 'Object', tamano: 16, campos: [] });
  });

  it('ordena por tamaño y mete en los huecos lo que cabe', () => {
    const particula: ClaseJava = {
      nombre: 'Particula',
      padre: null,
      campos: [
        { nombre: 'vivo', tipo: 'byte' },
        { nombre: 'x', tipo: 'double' },
        { nombre: 'id', tipo: 'int' },
        { nombre: 'etiqueta', tipo: 'referencia' },
      ],
      metodos: [],
    };
    expect(desplazamientos([particula], 'Particula')).toEqual({ id: 12, x: 16, vivo: 24, etiqueta: 28 });
    expect(disponerObjetoJava([particula], 'Particula').tamano).toBe(32);
  });

  it('coincide con lo medido en una clase con un campo de cada tipo', () => {
    expect(desplazamientos([mezcla], 'Mix')).toEqual({
      f: 12,
      l: 16,
      d: 24,
      i: 32,
      ch: 36,
      s: 38,
      z: 40,
      b2: 41,
      o: 44,
      o2: 48,
    });
    expect(disponerObjetoJava([mezcla], 'Mix').tamano).toBe(56);
  });

  it('deja que una clase hija rellene los huecos que dejó su madre', () => {
    const hija: ClaseJava = {
      nombre: 'Hija',
      padre: 'Mix',
      campos: [
        { nombre: 'h1', tipo: 'byte' },
        { nombre: 'h2', tipo: 'int' },
        { nombre: 'h3', tipo: 'long' },
        { nombre: 'h4', tipo: 'referencia' },
      ],
      metodos: [],
    };
    expect(desplazamientos([mezcla, hija], 'Hija')).toMatchObject({ h1: 42, h2: 52, h3: 56, h4: 64 });
    expect(disponerObjetoJava([mezcla, hija], 'Hija').tamano).toBe(72);
  });

  it('usa el hueco de la cabecera en la clase hija aunque la madre no lo usara', () => {
    const a: ClaseJava = { nombre: 'A', padre: null, campos: [{ nombre: 'a', tipo: 'long' }], metodos: [] };
    const b: ClaseJava = { nombre: 'B', padre: 'A', campos: [{ nombre: 'b', tipo: 'int' }], metodos: [] };
    const c: ClaseJava = {
      nombre: 'C2',
      padre: 'B',
      campos: [
        { nombre: 'c', tipo: 'short' },
        { nombre: 'd', tipo: 'byte' },
      ],
      metodos: [],
    };
    expect(desplazamientos([a, b, c], 'C2')).toEqual({ a: 16, b: 12, c: 24, d: 26 });
    expect(disponerObjetoJava([a, b], 'B').tamano).toBe(24);
    expect(disponerObjetoJava([a, b, c], 'C2').tamano).toBe(32);
  });
});

describe('disponerArregloJava', () => {
  it('pone los elementos a partir del byte dieciséis y redondea a ocho', () => {
    expect(disponerArregloJava('referencia', 3)).toEqual({ base: 16, escala: 4, tamano: 32 });
    expect(disponerArregloJava('long', 3)).toEqual({ base: 16, escala: 8, tamano: 40 });
    expect(disponerArregloJava('byte', 0)).toEqual({ base: 16, escala: 1, tamano: 16 });
  });
});

describe('tablaJava, con las reglas de HotSpot para la tabla de métodos virtuales', () => {
  const forma: ClaseJava = {
    nombre: 'Forma',
    padre: null,
    campos: [],
    metodos: [{ nombre: 'area', acceso: 'public' }],
  };

  it('empieza con los cinco métodos de Object y añade al final los nuevos', () => {
    const tabla = tablaJava([forma], 'Forma');
    expect(tabla.entradas.map(({ clase, metodo }) => `${clase}.${metodo}`)).toEqual([
      'Object.finalize',
      'Object.equals',
      'Object.toString',
      'Object.hashCode',
      'Object.clone',
      'Forma.area',
    ]);
    expect(tabla.indices).toEqual({ area: 5 });
  });

  it('reutiliza el hueco de la madre cuando un método público la redefine', () => {
    const circulo: ClaseJava = {
      nombre: 'Circulo',
      padre: 'Forma',
      campos: [{ nombre: 'r', tipo: 'double' }],
      metodos: [{ nombre: 'area', acceso: 'public' }],
      final: true,
    };
    const tabla = tablaJava([forma, circulo], 'Circulo');
    expect(tabla.entradas).toHaveLength(6);
    expect(tabla.entradas[5]).toEqual({ clase: 'Circulo', metodo: 'area' });
    expect(tabla.indices).toEqual({ area: 5 });
  });

  it('da un hueco nuevo a un método de paquete aunque redefina otro', () => {
    const deCasa: ClaseJava = { ...forma, metodos: [{ nombre: 'area', acceso: 'paquete' }] };
    const rectangulo: ClaseJava = {
      nombre: 'Rectangulo',
      padre: 'Forma',
      campos: [],
      metodos: [{ nombre: 'area', acceso: 'paquete' }],
    };
    const tabla = tablaJava([deCasa, rectangulo], 'Rectangulo');
    expect(tabla.entradas.slice(5)).toEqual([
      { clase: 'Rectangulo', metodo: 'area' },
      { clase: 'Rectangulo', metodo: 'area' },
    ]);
    expect(tabla.indices).toEqual({ area: 6 });
  });

  it('no da hueco a los métodos finales, privados o estáticos que no redefinen nada', () => {
    const clase: ClaseJava = {
      nombre: 'K',
      padre: null,
      campos: [],
      metodos: [
        { nombre: 'fijo', acceso: 'public', final: true },
        { nombre: 'oculto', acceso: 'private' },
        { nombre: 'deClase', acceso: 'public', estatico: true },
        { nombre: 'normal', acceso: 'public' },
      ],
    };
    const tabla = tablaJava([clase], 'K');
    expect(tabla.entradas).toHaveLength(6);
    expect(tabla.indices).toEqual({ fijo: null, oculto: null, deClase: null, normal: 5 });
  });

  it('no da hueco nuevo a nada de una clase final', () => {
    const clase: ClaseJava = {
      nombre: 'K',
      padre: null,
      campos: [],
      metodos: [{ nombre: 'propio', acceso: 'public' }],
      final: true,
    };
    expect(tablaJava([clase], 'K').entradas).toHaveLength(5);
  });

  it('rechaza una clase que no existe', () => {
    expect(() => tablaJava([], 'Nadie')).toThrow(RangeError);
    expect(() => disponerObjetoJava([], 'Nadie')).toThrow(RangeError);
  });
});

describe('tablaDeInterfaces, lo que HotSpot pone detrás de la tabla de métodos', () => {
  it('pone delante qué interfaces hay y dónde empiezan sus métodos, y cierra la lista con ceros', () => {
    expect(
      tablaDeInterfaces(6, [
        { nombre: 'Nombrado', metodos: ['codigo'] },
        { nombre: 'Forma', metodos: ['area', 'perimetro'] },
      ]),
    ).toEqual([
      { tipo: 'interfaz', interfaz: 'Nombrado' },
      { tipo: 'desde', interfaz: 'Nombrado', valor: 560 },
      { tipo: 'interfaz', interfaz: 'Forma' },
      { tipo: 'desde', interfaz: 'Forma', valor: 568 },
      { tipo: 'fin' },
      { tipo: 'fin' },
      { tipo: 'metodo', interfaz: 'Nombrado', metodo: 'codigo' },
      { tipo: 'metodo', interfaz: 'Forma', metodo: 'area' },
      { tipo: 'metodo', interfaz: 'Forma', metodo: 'perimetro' },
    ]);
  });

  it('coincide con lo medido en una clase con una sola interfaz y cinco métodos heredados', () => {
    const tabla = tablaDeInterfaces(5, [{ nombre: 'Forma', metodos: ['area'] }]);
    expect(tabla).toHaveLength(5);
    expect(tabla[1]).toEqual({ tipo: 'desde', interfaz: 'Forma', valor: 536 });
  });
});
