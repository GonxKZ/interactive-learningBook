import { describe, expect, it } from 'vitest';
import { codigoQueMuestra, identificador, reclamarAncla, reclamarHoja, registrarCodigo } from './pagina.ts';

describe('los identificadores de una página', () => {
  it('la hoja de estilos de los visores se incluye una sola vez por página', () => {
    const pagina = {};
    expect(reclamarHoja(pagina)).toBe(true);
    expect(reclamarHoja(pagina)).toBe(false);
    expect(reclamarHoja({})).toBe(true);
  });

  it('se repiten con un número detrás, y cada página lleva su cuenta', () => {
    const pagina = {};
    expect(identificador(pagina, 'codigo-lista-lista-c')).toBe('codigo-lista-lista-c');
    expect(identificador(pagina, 'codigo-lista-lista-c')).toBe('codigo-lista-lista-c-2');
    expect(identificador(pagina, 'codigo-lista-lista-c')).toBe('codigo-lista-lista-c-3');
    expect(identificador({}, 'codigo-lista-lista-c')).toBe('codigo-lista-lista-c');
  });

  it('quitan tildes, mayúsculas y signos que no valen en un identificador', () => {
    expect(identificador({}, 'Código de «Cuenta.java»: región año')).toBe('codigo-de-cuenta-java-region-ano');
  });

  it('el ancla de un ejemplo es del primero que la pide', () => {
    const pagina = {};
    expect(reclamarAncla(pagina, 'ejemplo-lista')).toBe(true);
    expect(reclamarAncla(pagina, 'ejemplo-lista')).toBe(false);
    expect(reclamarAncla(pagina, 'ejemplo-otra')).toBe(true);
    // Un ancla ya tomada no puede salir después como identificador de otra cosa.
    expect(identificador(pagina, 'ejemplo-lista')).toBe('ejemplo-lista-2');
  });
});

describe('el código que ya enseña la página', () => {
  it('dice qué bloque enseña una línea de un archivo, aunque aún se esté preparando', async () => {
    const pagina = {};
    registrarCodigo(pagina, {
      ejemplo: 'muestras/lista',
      archivo: 'lista.c',
      base: 'codigo-a',
      lineas: Promise.resolve(new Set([4, 5, 6])),
    });
    registrarCodigo(pagina, {
      ejemplo: 'muestras/lista',
      archivo: 'lista.c',
      base: 'codigo-b',
      lineas: Promise.resolve(new Set([6, 30])),
    });
    expect(await codigoQueMuestra(pagina, 'muestras/lista', 'lista.c', 6)).toBe('codigo-a');
    expect(await codigoQueMuestra(pagina, 'muestras/lista', 'lista.c', 30)).toBe('codigo-b');
    expect(await codigoQueMuestra(pagina, 'muestras/lista', 'lista.c', 31)).toBeNull();
    expect(await codigoQueMuestra(pagina, 'muestras/lista', 'otro.c', 6)).toBeNull();
    expect(await codigoQueMuestra(pagina, 'muestras/otro', 'lista.c', 6)).toBeNull();
  });

  it('un bloque que no se pudo preparar no cuenta', async () => {
    const pagina = {};
    registrarCodigo(pagina, {
      ejemplo: 'muestras/lista',
      archivo: 'lista.c',
      base: 'roto',
      lineas: Promise.reject(new Error('falta la región')),
    });
    expect(await codigoQueMuestra(pagina, 'muestras/lista', 'lista.c', 1)).toBeNull();
  });
});
