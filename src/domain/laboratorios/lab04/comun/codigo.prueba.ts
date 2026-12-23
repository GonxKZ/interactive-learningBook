import { describe, expect, it } from 'vitest';
import { escribirAgregado, escribirDeclaraciones } from './codigo.ts';
import type { Agregado } from './declaracion.ts';

describe('el código de una declaración', () => {
  it('escribe una struct de C con un miembro por línea', () => {
    const particula: Agregado = {
      nombre: 'Particula',
      clase: 'struct',
      miembros: [
        { nombre: 'activa', tipo: 'bool' },
        { nombre: 'x', tipo: 'double', alinear: 16 },
        { nombre: 'siguiente', tipo: 'void *' },
        { nombre: 'v', tipo: 'int', cuantos: 3 },
      ],
    };
    expect(escribirAgregado(particula, 'c')).toBe(
      [
        'struct Particula {',
        '    bool activa;',
        '    alignas(16) double x;',
        '    void *siguiente;',
        '    int v[3];',
        '};',
      ].join('\n'),
    );
  });

  it('escribe los campos de bits, con nombre y sin él, y el miembro flexible', () => {
    const mensaje: Agregado = {
      nombre: 'Mensaje',
      clase: 'struct',
      miembros: [
        { nombre: 'tipo', tipo: 'unsigned', bits: 3 },
        { nombre: 'separa', tipo: 'unsigned', bits: 0, anonimo: true },
        { nombre: 'datos', tipo: 'char', flexible: true },
      ],
    };
    expect(escribirAgregado(mensaje, 'c')).toBe(
      ['struct Mensaje {', '    unsigned tipo : 3;', '    unsigned : 0;', '    char datos[];', '};'].join(
        '\n',
      ),
    );
  });

  it('pone los atributos de la struct delante de su nombre', () => {
    const empaquetada: Agregado = {
      nombre: 'S',
      clase: 'struct',
      miembros: [{ nombre: 'c', tipo: 'char' }],
      empaquetado: true,
      alinear: 8,
    };
    expect(escribirAgregado(empaquetada, 'c')).toBe(
      ['struct __attribute__((packed, aligned(8))) S {', '    char c;', '};'].join('\n'),
    );
  });

  it('en C++ alinea la clase con alignas, detrás de los atributos de GNU', () => {
    const alineada: Agregado = { nombre: 'A', clase: 'struct', miembros: [], alinear: 16 };
    const las2: Agregado = {
      nombre: 'S',
      clase: 'struct',
      miembros: [{ nombre: 'c', tipo: 'char' }],
      empaquetado: true,
      alinear: 8,
    };
    expect(escribirAgregado(alineada, 'c++')).toBe('struct alignas(16) A {};');
    expect(escribirAgregado(las2, 'c++')).toBe(
      ['struct __attribute__((packed)) alignas(8) S {', '    char c;', '};'].join('\n'),
    );
  });

  it('en C nombra los agregados con su palabra, y en C++ no hace falta', () => {
    const conPunto: Agregado = {
      nombre: 'S',
      clase: 'union',
      miembros: [{ nombre: 'p', tipo: 'Punto' }],
    };
    expect(escribirAgregado(conPunto, 'c', [{ nombre: 'Punto', clase: 'struct', miembros: [] }])).toBe(
      ['union S {', '    struct Punto p;', '};'].join('\n'),
    );
    expect(escribirAgregado(conPunto, 'c++', [{ nombre: 'Punto', clase: 'struct', miembros: [] }])).toBe(
      ['union S {', '    Punto p;', '};'].join('\n'),
    );
  });

  it('escribe las bases y [[no_unique_address]] de C++, y una clase vacía en una línea', () => {
    const vacia: Agregado = { nombre: 'Vacia', clase: 'struct', miembros: [] };
    const derivada: Agregado = {
      nombre: 'D',
      clase: 'struct',
      bases: ['Vacia', 'Otra'],
      miembros: [{ nombre: 'v', tipo: 'Vacia', solapable: true }],
    };
    expect(escribirAgregado(vacia, 'c++')).toBe('struct Vacia {};');
    expect(escribirAgregado(derivada, 'c++', [vacia])).toBe(
      ['struct D : Vacia, Otra {', '    [[no_unique_address]] Vacia v;', '};'].join('\n'),
    );
  });

  it('escribe solo los tipos que hacen falta, en el orden en que se definieron', () => {
    const tipos: readonly Agregado[] = [
      { nombre: 'Suelto', clase: 'struct', miembros: [{ nombre: 'a', tipo: 'int' }] },
      { nombre: 'Punto', clase: 'struct', miembros: [{ nombre: 'x', tipo: 'double' }] },
      { nombre: 'Linea', clase: 'struct', miembros: [{ nombre: 'desde', tipo: 'Punto' }] },
    ];
    const principal: Agregado = { nombre: 'S', clase: 'struct', miembros: [{ nombre: 'l', tipo: 'Linea' }] };
    expect(escribirDeclaraciones(tipos, principal, 'c')).toBe(
      [
        'struct Punto {',
        '    double x;',
        '};',
        '',
        'struct Linea {',
        '    struct Punto desde;',
        '};',
        '',
        'struct S {',
        '    struct Linea l;',
        '};',
      ].join('\n'),
    );
  });
});
