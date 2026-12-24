import { describe, expect, it } from 'vitest';
import { correr } from '#dominio/instrumentos/ins-texto-y-tiempo/maquina.ts';
import {
  binaria,
  contenido,
  declarar,
  devolver,
  direccion,
  entero,
  funcion,
  imprimir,
  liberar,
  llamar,
  nombre,
  programa,
  reservar,
  type Lenguaje,
  type Sentencia,
} from '#dominio/instrumentos/ins-texto-y-tiempo/programa.ts';
import { comparar, resumir } from './acuerdo.ts';
import { CONSTRUCCIONES, type Observacion } from './oraculo.ts';

const main = (lenguaje: Lenguaje, ...cuerpo: Sentencia[]) =>
  resumir(correr(programa(lenguaje, [funcion('main', 'int', [], cuerpo)])));

const limpia = (construccion: Observacion['construccion'], salida: string): Observacion => ({
  construccion,
  errores: null,
  avisos: [],
  salida,
  codigo: 0,
  informe: null,
  linea: null,
  fuga: null,
});

const todas = (salida: string, cambios: Partial<Record<string, Partial<Observacion>>> = {}) =>
  CONSTRUCCIONES.map((construccion) => ({ ...limpia(construccion, salida), ...cambios[construccion] }));

describe('el acuerdo entre el motor y los compiladores', () => {
  const imprime = main('c', imprimir(entero(7)));

  it('exige la misma salida en las cinco construcciones cuando el programa termina', () => {
    expect(comparar(imprime, todas('7\n')).acuerdan).toBe(true);
    const distinta = comparar(imprime, todas('7\n', { 'clang-o2': { salida: '8\n' } }));
    expect(distinta.desacuerdos).toEqual(['clang-o2 imprime ["8"] y el motor ["7"]']);
  });

  it('no admite informes ni códigos de error en un programa que termina', () => {
    const conInforme = comparar(imprime, todas('7\n', { 'clang-msan': { informe: 'uninit', linea: 4 } }));
    expect(conInforme.desacuerdos).toEqual(['clang-msan informa de uninit en la línea 4']);
    const conCodigo = comparar(imprime, todas('7\n', { 'gcc-o2': { codigo: 1 } }));
    expect(conCodigo.acuerdan).toBe(false);
    const sinCompilar = comparar(imprime, todas('7\n', { 'gcc-asan': { errores: ['error: algo'] } }));
    expect(sinCompilar.desacuerdos).toEqual(['gcc-asan no compila: error: algo']);
  });

  it('pide a LeakSanitizer las mismas fugas que ve el motor', () => {
    const fuga = main('c', declarar('p', 'int*', reservar()));
    expect(fuga.fugas).toEqual({ bytes: 4, bloques: 1 });
    const vistas = { bytes: 4, bloques: 1 };
    const ambas = { 'gcc-asan': { fuga: vistas, codigo: 1 }, 'clang-asan': { fuga: vistas, codigo: 1 } };
    expect(comparar(fuga, todas('', ambas)).acuerdan).toBe(true);
    const una = comparar(fuga, todas('', { 'gcc-asan': { fuga: vistas, codigo: 1 } }));
    expect(una.desacuerdos).toEqual(['clang-asan ve 0 fugas (0 bytes) y el motor 1 (4 bytes)']);
  });

  it('exige a Clang que señale el error en la línea donde se para el motor', () => {
    const doble = main('c', declarar('p', 'int*', reservar()), liberar(nombre('p')), liberar(nombre('p')));
    expect(doble).toMatchObject({ final: 'indefinido', motivo: 'liberacion-doble', linea: 7 });
    const visto = { informe: 'double-free', linea: 7 } as const;
    const bien = comparar(doble, todas('', { 'gcc-asan': visto, 'clang-asan': visto }));
    expect(bien).toEqual({ acuerdan: true, desacuerdos: [], detectado: ['gcc-asan', 'clang-asan'] });
    const otraLinea = comparar(doble, todas('', { 'gcc-asan': visto, 'clang-asan': { ...visto, linea: 6 } }));
    expect(otraLinea.desacuerdos).toEqual([
      'clang-asan debía informar de double-free en la línea 7 y informa de double-free en la 6',
    ]);
  });

  it('pide a las construcciones sin optimizar lo que el motor imprimió antes de pararse', () => {
    const colgante = main(
      'cpp',
      imprimir(entero(1)),
      declarar('p', 'int*', reservar()),
      liberar(nombre('p')),
      liberar(nombre('p')),
    );
    const visto = { informe: 'double-free', linea: 7 } as const;
    const corta = comparar(colgante, todas('', { 'gcc-asan': visto, 'clang-asan': visto }));
    expect(corta.desacuerdos).toEqual([
      'gcc-asan imprime [] antes de parar y el motor ["1"]',
      'clang-asan imprime [] antes de parar y el motor ["1"]',
      'clang-msan imprime [] antes de parar y el motor ["1"]',
    ]);
  });

  it('acepta un aviso del compilador en la línea del error como detección', () => {
    const desborda = main(
      'c',
      declarar('x', 'int', entero(2147483647)),
      imprimir(binaria('+', nombre('x'), entero(1))),
    );
    expect(desborda).toMatchObject({ motivo: 'desbordamiento', linea: 5 });
    const clang = { informe: 'overflow', linea: 5 } as const;
    const conAviso = comparar(
      desborda,
      todas('', { 'gcc-asan': { avisos: [[5, '-Woverflow']] }, 'clang-asan': clang }),
    );
    expect(conAviso.detectado).toEqual(['gcc-asan', 'clang-asan']);
    const sinClang = comparar(desborda, todas('', { 'clang-asan': { avisos: [[4, '-Winteger-overflow']] } }));
    expect(sinClang.acuerdan).toBe(false);
  });

  it('exige a MemorySanitizer la lectura sin valor que se imprime tal cual', () => {
    const directa = main('cpp', declarar('x', 'int'), imprimir(nombre('x')));
    expect(directa).toMatchObject({ motivo: 'lectura-sin-valor', directa: true, linea: 5 });
    expect(comparar(directa, todas('')).desacuerdos).toEqual([
      'clang-msan debía informar de uninit en la línea 5 y informa de nada en la ?',
    ]);
    const guardada = main('cpp', declarar('x', 'int'), declarar('y', 'int', nombre('x')));
    expect(guardada).toMatchObject({ motivo: 'lectura-sin-valor', directa: false });
    expect(comparar(guardada, todas('')).acuerdan).toBe(true);
  });

  it('acepta que Clang señale un puntero sin valor por la basura que trae', () => {
    // UBSan mira si el puntero es nulo o está mal alineado antes de que MemorySanitizer mire si tiene valor,
    // así que con basura dentro salta antes una de esas comprobaciones.
    const sigue = main('cpp', declarar('q', 'int*'), imprimir(contenido(nombre('q'))));
    expect(sigue).toMatchObject({ motivo: 'lectura-sin-valor', linea: 5, sigue: true });
    for (const informe of ['uninit', 'null', 'otro'] as const) {
      expect(comparar(sigue, todas('', { 'clang-msan': { informe, linea: 5 } })).acuerdan).toBe(true);
    }
    expect(comparar(sigue, todas('', { 'clang-msan': { informe: 'null', linea: 4 } })).acuerdan).toBe(false);
    const directa = main('cpp', declarar('x', 'int'), imprimir(nombre('x')));
    expect(directa).toMatchObject({ sigue: false });
    expect(comparar(directa, todas('', { 'clang-msan': { informe: 'null', linea: 5 } })).acuerdan).toBe(
      false,
    );
    const apuntado = main(
      'c',
      declarar('x', 'int'),
      declarar('p', 'int*', direccion('x')),
      imprimir(contenido(nombre('p'))),
    );
    expect(apuntado).toMatchObject({ final: 'indeterminado', directa: true, sigue: false });
  });

  it('sabe dónde vivía el objeto del error', () => {
    const ajena = main(
      'c',
      declarar('x', 'int', entero(1)),
      declarar('p', 'int*', direccion('x')),
      liberar(nombre('p')),
    );
    expect(ajena).toMatchObject({ motivo: 'liberacion-ajena', objetivo: 'automatico' });
    const devuelta = resumir(
      correr(
        programa('c', [
          funcion('mala', 'int*', [], [declarar('x', 'int', entero(1)), devolver(direccion('x'))]),
          funcion('main', 'int', [], [declarar('p', 'int*', llamar('mala'))]),
        ]),
      ),
    );
    expect(devuelta).toMatchObject({
      final: 'indefinido',
      motivo: 'puntero-colgante',
      objetivo: 'automatico',
    });
    expect(comparar(devuelta, todas('')).acuerdan).toBe(true);
  });
});
