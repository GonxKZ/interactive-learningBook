import { describe, expect, test } from 'vitest';
import { pasosDe } from './pasos.ts';
import { tituloDe } from './textos.ts';

describe('el título de cada paso', () => {
  test('en el estático, lo del final lo hace el propio programa', () => {
    expect(pasosDe('estatico').map(({ id }) => tituloDe(id, 'estatico'))).toEqual([
      '`execve` proyecta las cabeceras del ejecutable',
      '`execve` proyecta su código',
      '`execve` proyecta sus constantes',
      '`execve` proyecta sus datos',
      'Linux añade el vDSO y sus datos',
      '`execve` coloca la pila',
      'El arranque pide la memoria del hilo principal',
      'El arranque llama a `malloc`',
      'El programa cierra sus tablas',
    ]);
  });

  test('en el dinámico, el enlazador dinámico prepara la biblioteca antes de `main`', () => {
    expect(pasosDe('dinamico').map(({ id }) => tituloDe(id, 'dinamico'))).toEqual([
      '`execve` proyecta las cabeceras del ejecutable',
      '`execve` proyecta su código',
      '`execve` proyecta sus constantes',
      '`execve` proyecta sus datos',
      '`execve` proyecta el enlazador dinámico',
      'Linux añade el vDSO y sus datos',
      '`execve` coloca la pila',
      'El enlazador dinámico pide memoria para trabajar',
      'El enlazador dinámico abre la lista de bibliotecas',
      'El enlazador dinámico reserva sitio para `libc.so.6`',
      'Pone encima el código de `libc.so.6`',
      'Pone encima las constantes de `libc.so.6`',
      'Pone encima los datos de `libc.so.6`',
      'Completa el `.bss` de `libc.so.6`',
      'El enlazador dinámico pide la memoria del hilo principal',
      'Cierra las tablas de `libc.so.6`',
      'Cierra las tablas del ejecutable',
      'Cierra sus propias tablas',
      'Quita la lista de bibliotecas y salta al ejecutable',
      '`main` llama a `fopen`',
    ]);
  });
});
