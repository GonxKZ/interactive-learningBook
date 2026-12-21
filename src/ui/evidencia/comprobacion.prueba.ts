import { describe, expect, it } from 'vitest';
import { evidenciaDePrueba } from '../../../pruebas/visores/evidencia.ts';
import { comoTermino, fechaDe, pasosQueComprueban, queSeEspera, versionCorta } from './comprobacion.ts';

const evidencia = evidenciaDePrueba();

describe('lo que se espera de cada paso, dicho en castellano', () => {
  it('nombra cada clase de expectativa', () => {
    expect(queSeEspera({ clase: 'exito' })).toBe('funciona');
    expect(queSeEspera({ clase: 'avisa', diagnostico: 'x' })).toBe('funciona, con un aviso');
    expect(queSeEspera({ clase: 'no-compila', diagnostico: 'x' })).toBe('no compila, a propósito');
    expect(queSeEspera({ clase: 'no-enlaza', diagnostico: 'x' })).toBe('no enlaza, a propósito');
    expect(queSeEspera({ clase: 'termina-con', codigo: 3 })).toBe('termina con el código 3');
    expect(queSeEspera({ clase: 'muere-por', senal: 'SIGSEGV' })).toBe('muere por la señal SIGSEGV');
    expect(queSeEspera({ clase: 'detectado-por', herramienta: 'address', aviso: 'x' })).toBe(
      'AddressSanitizer encuentra el fallo',
    );
    expect(queSeEspera({ clase: 'detectado-por', herramienta: 'valgrind', aviso: 'x' })).toBe(
      'Valgrind encuentra el fallo',
    );
  });
});

describe('cómo terminó un paso', () => {
  it('distingue el código de salida de la muerte por una señal', () => {
    expect(comoTermino({ codigoDeSalida: 0, senal: null })).toBe('terminó con el código 0');
    expect(comoTermino({ codigoDeSalida: 101, senal: null })).toBe('terminó con el código 101');
    expect(comoTermino({ codigoDeSalida: null, senal: 'SIGSEGV' })).toBe('murió por la señal SIGSEGV');
  });
});

describe('la versión de cada herramienta', () => {
  it('se queda con el número más preciso de lo que dice la herramienta', () => {
    expect(versionCorta('gcc', '15.2.0')).toBe('gcc 15.2.0');
    expect(versionCorta('clang++', 'Ubuntu clang version 21.1.8 (6ubuntu1)')).toBe('clang++ 21.1.8');
    expect(versionCorta('nvcc', 'Cuda compilation tools, release 13.4, V13.4.92')).toBe('nvcc 13.4.92');
    expect(versionCorta('bash', 'GNU bash, version 5.3.9(1)-release (x86_64-pc-linux-gnu)')).toBe(
      'bash 5.3.9',
    );
    expect(versionCorta('valgrind', 'valgrind-3.26.0')).toBe('valgrind 3.26.0');
    expect(versionCorta('rustc', 'rustc 1.98.1 (48a229cea 2026-09-01)')).toBe('rustc 1.98.1');
  });

  it('si no hay número, deja lo que dijo tal cual', () => {
    expect(versionCorta('rara', 'versión de desarrollo')).toBe('rara: versión de desarrollo');
  });
});

describe('la fecha de la comprobación', () => {
  it('se escribe con letra y en la zona horaria universal', () => {
    expect(fechaDe('2026-12-16T02:29:40.097Z')).toBe('16 de diciembre de 2026');
    expect(fechaDe('2027-01-01T00:00:00.000Z')).toBe('1 de enero de 2027');
  });
});

describe('los pasos que comprueban un archivo', () => {
  it('son los que lo nombran en su orden, con las herramientas que usan', async () => {
    const { manifiesto, resultado } = await evidencia.ejemplo('muestras/dos-versiones');
    expect(pasosQueComprueban(manifiesto, resultado, 'olvida.c')).toEqual([
      {
        id: 'olvida',
        titulo: 'Con una variable local corriente',
        orden: 'gcc -std=c23 -Wall olvida.c -o olvida && ./olvida',
        espera: 'funciona',
        tipoDeEspera: 'exito',
        herramientas: ['gcc 15.2.0'],
      },
    ]);
  });

  it('si ninguno lo nombra, son todos', async () => {
    const { manifiesto, resultado } = await evidencia.ejemplo('muestras/plantillas');
    expect(pasosQueComprueban(manifiesto, resultado, 'otro.cpp').map(({ id }) => id)).toEqual([
      'gcc',
      'gcc-candidatos',
      'clang',
    ]);
    expect(pasosQueComprueban(manifiesto, resultado, 'puntos.cpp')[2]).toMatchObject({
      espera: 'no compila, a propósito',
      tipoDeEspera: 'no-compila',
      herramientas: ['clang++ 21.1.8'],
    });
  });
});
