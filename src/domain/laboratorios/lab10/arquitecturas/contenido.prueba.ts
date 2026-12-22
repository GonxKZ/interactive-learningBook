import { describe, expect, it } from 'vitest';
import { contenidoDe, lineasDe } from './contenido.ts';
import { disponer, PROGRAMAS } from './disposicion.ts';
import type { Mundo } from './disposicion.ts';

const mundo: Mundo = { cuantas: 6, semilla: 7, clases: 4, bytesFrios: 8, barajados: true };

describe('lo que guarda cada línea de caché', () => {
  it.each(PROGRAMAS)('en %s están todos los datos de todas las partículas, sin pisarse', (programa) => {
    const disposicion = disponer(programa, mundo);
    const datos = lineasDe(disposicion).flatMap((linea) => contenidoDe(disposicion, linea));
    const bytes = datos.flatMap(({ direccion, bytes: cuantos }) =>
      Array.from({ length: cuantos }, (_, k) => direccion + k),
    );
    expect(new Set(bytes).size).toBe(bytes.length);
    for (let particula = 0; particula < mundo.cuantas; particula += 1) {
      const suyos = new Set(datos.filter((dato) => dato.particula === particula).map(({ campo }) => campo));
      for (const campo of [
        'id',
        'x',
        'y',
        'vx',
        'vy',
        'fx',
        'fy',
        'brillo',
        'color',
        'edad',
        'frio',
        'propio',
      ])
        expect(suyos).toContain(campo);
    }
  });

  it('un dato que cruza el borde de la línea sale en las dos, cada una con sus bytes', () => {
    const disposicion = disponer('variante', { ...mundo, bytesFrios: 32 });
    const trozos = lineasDe(disposicion).map((linea) =>
      contenidoDe(disposicion, linea).filter(({ campo }) => campo === 'frio'),
    );
    const suma = trozos.flat().reduce((total, { bytes }) => total + bytes, 0);
    expect(suma).toBe(6 * 32);
    expect(trozos.flat().length).toBeGreaterThan(6);
    trozos.forEach((suyos) => {
      for (const { direccion, bytes } of suyos)
        expect(Math.floor(direccion / 64)).toBe(Math.floor((direccion + bytes - 1) / 64));
    });
  });

  it('van por orden de dirección, con los del ejecutable delante', () => {
    const disposicion = disponer('objetos', mundo);
    const lineas = lineasDe(disposicion);
    expect(lineas).toEqual([...lineas].sort((a, b) => a - b));
    expect(contenidoDe(disposicion, lineas[0] ?? 0).map(({ campo, clase }) => [campo, clase])).toEqual([
      ['funcion', 'chispa'],
    ]);
    const direcciones = contenidoDe(disposicion, 0x401).map(({ direccion }) => direccion);
    expect(direcciones).toEqual([...direcciones].sort((a, b) => a - b));
  });

  it('una línea que no es del programa está vacía', () => {
    expect(contenidoDe(disponer('campos', mundo), 1)).toEqual([]);
  });
});
