import { describe, expect, it } from 'vitest';
import { a, contar, de, enFrase, enumerar, nombreDeFuncion, nombreDeModo } from './nombres.ts';
import type { Modo } from './tipos.ts';

describe('el nombre de cada forma de llamar', () => {
  it.each<[Modo, string]>([
    [{ lenguaje: 'c', llamada: 'tabla' }, 'C con una tabla'],
    [{ lenguaje: 'c', llamada: 'funcion-en-el-objeto' }, 'C con la función en el objeto'],
    [{ lenguaje: 'c', llamada: 'directa' }, 'C con llamadas directas'],
    [{ lenguaje: 'cpp', llamada: 'virtual' }, 'C++ con `virtual`'],
    [{ lenguaje: 'cpp', llamada: 'final' }, 'C++ con `final`'],
    [{ lenguaje: 'cpp', llamada: 'plantilla' }, 'C++ con una plantilla'],
    [{ lenguaje: 'cpp', llamada: 'function' }, 'C++ con `std::function`'],
    [{ lenguaje: 'java', llamada: 'virtual' }, 'Java'],
    [{ lenguaje: 'java', llamada: 'final' }, 'Java con `final`'],
    [{ lenguaje: 'rust', llamada: 'dyn' }, 'Rust con `dyn`'],
    [{ lenguaje: 'rust', llamada: 'generico' }, 'Rust con un genérico'],
  ])('%j es «%s»', (modo, nombre) => {
    expect(nombreDeModo(modo)).toBe(nombre);
  });
});

describe('los nombres dentro de una frase', () => {
  it.each([
    ['Círculo 1', 'el círculo 1'],
    ['Rectángulo 2', 'el rectángulo 2'],
    ['Triángulo 3', 'el triángulo 3'],
    ['Parte `Forma` del círculo 1', 'la parte `Forma` del círculo 1'],
    ['Ajuste de `area`', 'el ajuste de `area`'],
    ['El reparto', 'el reparto'],
    ['`std::function` 1', 'la `std::function` 1'],
    ['Tabla de `circulo`', 'la tabla de `circulo`'],
    ['Segunda tabla de `Circulo`', 'la segunda tabla de `Circulo`'],
    ['Método `area`', 'el método `area`'],
    ['La clase `Circulo`', 'la clase `Circulo`'],
    ['Lo que sobra', 'lo que sobra'],
  ])('«%s» pasa a ser «%s»', (nombre, dentro) => {
    expect(enFrase(nombre)).toBe(dentro);
  });

  it('solo cambia el principio, y deja como está lo que no conoce', () => {
    expect(enFrase('`area_circulo`')).toBe('`area_circulo`');
    for (const nombre of [
      'El Círculo',
      'Un Rectángulo',
      'Un Triángulo',
      'Una Parte',
      'Un Ajuste',
      'Con El reparto',
      'Con `std::function`',
      'Una Tabla',
      'La Segunda',
      'Un Método',
      'Toda La casa',
      'Todo Lo demás',
    ]) {
      expect(enFrase(nombre)).toBe(nombre.replace(/^La /u, 'la '));
    }
  });

  it('junta la preposición con el artículo', () => {
    expect([de('Círculo 1'), a('Círculo 1')]).toEqual(['del círculo 1', 'al círculo 1']);
    expect([de('Tabla de `X`'), a('Tabla de `X`')]).toEqual(['de la tabla de `X`', 'a la tabla de `X`']);
    // Un «de el» de más adelante no es suyo.
    expect(de('Tabla de el')).toBe('de la tabla de el');
    expect(a('Tabla a el')).toBe('a la tabla a el');
  });

  it('dice de quién es un ajuste', () => {
    const funcion = {
      nombre: 'Circulo::area',
      direccion: 0,
      figura: null,
      ordenes: [],
      id: 'cpp/x',
    } as const;
    expect(nombreDeFuncion({ ...funcion, papel: 'ajuste' })).toBe('Ajuste de `Circulo::area`');
    expect(nombreDeFuncion({ ...funcion, papel: 'funcion' })).toBe('`Circulo::area`');
    expect(nombreDeFuncion({ ...funcion, nombre: 'El reparto', papel: 'reparto' })).toBe('El reparto');
  });
});

describe('enumerar y contar', () => {
  it('pone comas y una conjunción al final', () => {
    expect(enumerar([])).toBe('');
    expect(enumerar(['C'])).toBe('C');
    expect(enumerar(['C', 'C++', 'Java'])).toBe('C, C++ y Java');
  });

  it('usa «e» delante del sonido de la i', () => {
    expect(enumerar(['C', 'Italia'])).toBe('C e Italia');
    expect(enumerar(['C', 'hilos'])).toBe('C e hilos');
    expect(enumerar(['C', 'China'])).toBe('C y China');
  });

  it('distingue uno de varios', () => {
    expect([contar(1, 'paso', 'pasos'), contar(2, 'paso', 'pasos')]).toEqual(['1 paso', '2 pasos']);
  });
});
