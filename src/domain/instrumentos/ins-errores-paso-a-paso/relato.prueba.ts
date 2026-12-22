import { describe, expect, it } from 'vitest';
import { ENTORNO, ESCENAS, escena } from './escenas.ts';
import { ejecutar } from './maquina.ts';
import type { ClaseDeFalta } from './maquina.ts';
import { apuntar, copiar, imprimir, liberar, pedir } from './programa.ts';
import type { Programa } from './programa.ts';
import { relatar } from './relato.ts';

const contar = (programa: Programa) => {
  const estados = ejecutar(programa, ENTORNO);
  return estados.slice(1).map((estado) => relatar(estado));
};

describe('lo que se cuenta de cada paso', () => {
  it('dice lo que falta según C y lo que ha hecho glibc, por separado', () => {
    const pasos = contar(escena('el-apodo').programa);
    expect(pasos[0]).toEqual({
      segunC: 'Existe un objeto nuevo de 24 bytes, `apodo`.',
      segunGlibc: 'Corta de la cima un bloque de 32 bytes.',
    });
    expect(pasos[2]).toEqual({
      segunC: 'Escribe 1 byte más allá del final de `apodo`. Desde aquí el comportamiento es indefinido.',
      segunGlibc: 'No se entera, porque esta instrucción no pasa por el asignador.',
    });
    expect(pasos[4]).toEqual({
      segunC: 'Termina la vida de `lema`.',
      segunGlibc:
        'Crea la tabla de sus listas de bloques libres. Para el programa con «free(): invalid size».',
    });
  });

  it('dice en qué lista acaba un bloque, aunque no sea la suya', () => {
    const pasos = contar(escena('saldo-ajeno').programa);
    expect(pasos[5]?.segunGlibc).toBe(
      'Crea la tabla de sus listas de bloques libres. Guarda el bloque en la lista de los de 112 bytes.',
    );
    expect(pasos[6]?.segunGlibc).toBe('Entrega el primero de la lista de 112 bytes.');
  });

  it('concuerda cuando son varios bytes', () => {
    const pasos = contar([pedir('a', 24), copiar('a', 'x'.repeat(26))]);
    expect(pasos[1]?.segunC).toContain('Escribe 3 bytes más allá');
  });

  it('distingue morir por una señal de no saber seguir', () => {
    const muere = contar([pedir('a', 24), pedir('b', 24), copiar('a', 'd'.repeat(31)), liberar('b')]);
    expect(muere.at(-1)?.segunGlibc).toContain('El procesador para el programa con `SIGSEGV`');
    const ignora = contar([imprimir('a')]);
    expect(ignora.at(-1)?.segunGlibc).toBe(
      'Este modelo no sabe seguir, porque el puntero no tiene ningún valor.',
    );
  });

  it('nombra cada una de las ocho faltas', () => {
    const casos: Record<ClaseDeFalta, readonly [Programa, string]> = {
      'escribe-fuera': [[pedir('a', 1), copiar('a', 'xx')], 'Escribe 2 bytes más allá del final de `a`.'],
      'lee-fuera': [
        [pedir('a', 1), copiar('a', 'xx'), imprimir('a')],
        'Lee 2 bytes más allá del final de `a`.',
      ],
      'escribe-tarde': [
        [pedir('a', 24), liberar('a'), copiar('a', 'x')],
        'Escribe 2 bytes en `a`, que ya se había liberado.',
      ],
      'lee-tarde': [
        [pedir('a', 24), copiar('a', 'x'), liberar('a'), copiar('a', 'x'), imprimir('a')],
        'Lee 2 bytes de `a`, que ya se había liberado.',
      ],
      'libera-otra-vez': [[pedir('a', 24), liberar('a'), liberar('a')], 'Libera `a` por segunda vez.'],
      'lee-sin-escribir': [[pedir('a', 24), imprimir('a')], 'Lee 1 byte de `a` que nadie había escrito.'],
      'copia-un-colgante': [
        [pedir('a', 24), liberar('a'), apuntar('b', 'a')],
        'Copia la dirección de `a`, que ya no existe.',
      ],
      'usa-sin-valor': [[imprimir('a')], 'Usa un puntero al que nadie ha dado valor.'],
    };
    for (const [clase, [programa, frase]] of Object.entries(casos)) {
      expect(contar(programa).at(-1)?.segunC, clase).toBe(
        `${frase} ${clase === 'lee-sin-escribir' ? 'Ahí puede salir cualquier cosa.' : 'Desde aquí el comportamiento es indefinido.'}`,
      );
    }
  });

  it('cuenta también los pasos sin ninguna falta', () => {
    const pasos = contar([
      pedir('a', 24),
      copiar('a', 'hola'),
      apuntar('b', 'a'),
      imprimir('b'),
      liberar('b'),
    ]);
    expect(pasos.map(({ segunC }) => segunC)).toEqual([
      'Existe un objeto nuevo de 24 bytes, `a`.',
      'Todo cabe y todo está vivo.',
      'Todo cabe y todo está vivo.',
      'Lee solo bytes que el programa había escrito.',
      'Termina la vida de `a`.',
    ]);
  });

  it('ninguna escena deja un paso sin contar', () => {
    for (const { programa } of ESCENAS) {
      for (const { segunC, segunGlibc } of contar(programa)) {
        expect(segunC).toMatch(/\.$/u);
        expect(segunGlibc).toMatch(/\.$/u);
      }
    }
  });
});
