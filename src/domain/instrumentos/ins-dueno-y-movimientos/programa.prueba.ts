import { describe, expect, it } from 'vitest';
import { cambiar, loQueSePone, sangrar } from './programa.ts';

const DOS = `fn main() {
    let a = String::from("sol");
    let b = String::from("mar");
}`;
const RAMAS = `fn main() {
    let n = 3;
    let a = String::from("sol");
    if n > 2 {
        drop(a);
    } else {
        n;
    }
    println!("{} }", n);
}`;
const lineas = (codigo: string | null): readonly string[] => (codigo ?? 'no se puede').split('\n');

describe('mover, quitar y poner líneas', () => {
  it('la sangría sale de las llaves, y las que van dentro de un texto no cuentan', () => {
    expect(sangrar(RAMAS.replaceAll(/^ +/gmu, ''))).toBe(RAMAS);
  });
  it('sube y baja una línea sin sacarla de su función', () => {
    expect(lineas(cambiar(DOS, { que: 'baja', linea: 2 }))[1]).toContain('mar');
    expect(cambiar(DOS, { que: 'sube', linea: 2 })).toBeNull();
    expect(cambiar(DOS, { que: 'baja', linea: 3 })).toBeNull();
    for (const linea of [0, 1, 4, 5]) expect(cambiar(DOS, { que: 'quita', linea })).toBeNull();
  });
  it('una línea que cruza una llave cambia de sangría', () => {
    expect(lineas(cambiar(RAMAS, { que: 'baja', linea: 3 }))[3]).toBe('        let a = String::from("sol");');
  });
  it('quitar una llave quita las de su bloque y deja lo de dentro', () => {
    const quitado = `fn main() {
    let n = 3;
    let a = String::from("sol");
    drop(a);
    n;
    println!("{} }", n);
}`;
    for (const linea of [4, 6, 8]) expect(cambiar(RAMAS, { que: 'quita', linea })).toBe(quitado);
  });
  it('pone y quita `mut`', () => {
    const conMut = cambiar(DOS, { que: 'mut', linea: 2 });
    expect(lineas(conMut)[1]).toBe('    let mut a = String::from("sol");');
    expect(cambiar(conMut ?? '', { que: 'mut', linea: 2 })).toBe(DOS);
    expect(cambiar(RAMAS, { que: 'mut', linea: 5 })).toBeNull();
  });
  it('debajo de un `let` se puede soltar, mover o asignar su variable', () => {
    expect(loQueSePone(DOS, { que: 'suelta', linea: 2 })).toEqual(['drop(a);']);
    expect(lineas(cambiar(DOS, { que: 'mueve', linea: 3 }))[3]).toBe('    let c = b;');
    expect(lineas(cambiar(DOS, { que: 'mueve-dentro', linea: 2 })).slice(2, 5)).toEqual([
      '    {',
      '        let c = a;',
      '    }',
    ]);
    expect(lineas(cambiar(DOS, { que: 'asigna', linea: 2 }))[2]).toBe('    a = String::from("luz");');
  });
  it('de un número no hay nada que soltar', () => {
    for (const que of ['suelta', 'mueve', 'mueve-dentro', 'asigna'] as const)
      expect(cambiar(RAMAS, { que, linea: 2 })).toBeNull();
  });
  it('las letras y los textos que pone no están ya en el programa', () => {
    let codigo = DOS;
    for (let vez = 0; vez < 3; vez++) codigo = cambiar(codigo, { que: 'mueve', linea: 2 }) ?? '';
    expect(codigo.match(/let \w/gu)).toEqual(['let a', 'let e', 'let d', 'let c', 'let b']);
  });
});
