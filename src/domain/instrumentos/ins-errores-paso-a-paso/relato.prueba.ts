import { describe, expect, it } from 'vitest';
import { ENTORNO, ESCENAS, escena } from './escenas.ts';
import { ejecutar, estadoInicial } from './maquina.ts';
import type { ClaseDeFalta } from './maquina.ts';
import { apuntar, copiar, imprimir, liberar, pedir } from './programa.ts';
import type { Programa } from './programa.ts';
import { relatar } from './relato.ts';

const inicial = estadoInicial(ENTORNO);
const contar = (programa: Programa) => {
  const estados = ejecutar(programa, ENTORNO);
  return programa
    .slice(0, estados.length - 1)
    .map((instruccion, i) => relatar(estados.slice(0, i + 1), estados[i + 1] ?? inicial, instruccion));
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
    expect(muere.at(-1)?.segunGlibc).toContain(
      'El procesador avisa a Linux, que mata el programa con `SIGSEGV`',
    );
    const ignora = contar([imprimir('a')]);
    expect(ignora.at(-1)?.segunGlibc).toBe(
      'Este modelo no sabe seguir, porque el puntero no tiene ningún valor.',
    );
  });

  it('nombra cada una de las ocho faltas', () => {
    const casos: Record<ClaseDeFalta, readonly [programa: Programa, frase: string, rota?: number]> = {
      'escribe-fuera': [[pedir('a', 1), copiar('a', 'xx')], 'Escribe 2 bytes más allá del final de `a`.'],
      'lee-fuera': [
        [pedir('a', 1), copiar('a', 'xx'), imprimir('a')],
        'Lee 2 bytes más allá del final de `a`.',
        2,
      ],
      'escribe-tarde': [
        [pedir('a', 24), liberar('a'), copiar('a', 'x')],
        'Escribe 2 bytes en `a`, que ya se había liberado.',
      ],
      'lee-tarde': [
        [pedir('a', 24), copiar('a', 'x'), liberar('a'), copiar('a', 'x'), imprimir('a')],
        'Lee 2 bytes de `a`, que ya se había liberado.',
        4,
      ],
      'libera-otra-vez': [[pedir('a', 24), liberar('a'), liberar('a')], 'Libera `a` por segunda vez.'],
      'lee-sin-escribir': [
        [pedir('a', 24), imprimir('a')],
        'Lee 1 byte de `a` en el que el programa no ha escrito nada desde que se pidió.',
      ],
      'copia-un-colgante': [
        [pedir('a', 24), liberar('a'), apuntar('b', 'a')],
        'Copia la dirección de `a`, que ya no existe.',
      ],
      'usa-sin-valor': [[imprimir('a')], 'Usa un puntero al que nadie ha dado valor.'],
    };
    const cierre = (clase: string, rota: number | undefined): string => {
      if (clase === 'lee-sin-escribir') return 'Ahí puede salir cualquier cosa.';
      return rota === undefined
        ? 'Desde aquí el comportamiento es indefinido.'
        : `El comportamiento ya era indefinido desde la línea ${String(rota)}.`;
    };
    for (const [clase, [programa, frase, rota]] of Object.entries(casos)) {
      expect(contar(programa).at(-1)?.segunC, clase).toBe(`${frase} ${cierre(clase, rota)}`);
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

  const segunC = (programa: Programa): readonly string[] => contar(programa).map((paso) => paso.segunC);

  it('cuando el daño le cae a otro, lo dice, y dice de qué línea es la culpa', () => {
    const pasos = segunC(escena('saldo-ajeno').programa);
    expect(pasos.slice(4)).toEqual([
      'Escribe 2 bytes más allá del final de `apodo`. Desde aquí el comportamiento es indefinido.',
      'Termina la vida de `lema`.',
      'Existe un objeto nuevo de 100 bytes, `aviso`. Ese sitio es también de `saldo`, que sigue vivo. Esta línea está bien. El error es el de la 5.',
      'Con eso cambia 13 bytes de `saldo`. Esta línea está bien. El error es el de la 5.',
      'De lo que lee, 13 bytes están en `aviso`. Esta línea está bien. El error es el de la 5.',
    ]);
  });

  it('el segundo free le quita el bloque a su dueño, y el tercero en pedir se lo pisa', () => {
    expect(segunC(escena('dos-veces').programa).slice(4)).toEqual([
      'Libera `nota` por segunda vez. En ese bloque vive `clave`, que se queda sin él y no lo sabe. Desde aquí el comportamiento es indefinido.',
      'Existe un objeto nuevo de 24 bytes, `chiste`. Ese sitio es también de `clave`, que sigue vivo. Esta línea está bien. El error es el de la 5.',
      'Con eso cambia 17 bytes de `clave`. Esta línea está bien. El error es el de la 5.',
      'De lo que lee, 17 bytes están en `chiste`. Esta línea está bien. El error es el de la 5.',
    ]);
  });

  it('un puntero colgante lee y estropea lo del dueño nuevo', () => {
    const pasos = segunC(escena('otro-dueno').programa);
    expect(pasos[7]).toBe(
      'Lee 18 bytes de `siete`, que ya se había liberado. De lo que lee, 18 bytes están en `ocho`. Desde aquí el comportamiento es indefinido.',
    );
    expect(pasos[8]).toBe(
      'Escribe 4 bytes en `siete`, que ya se había liberado. Con eso cambia 4 bytes de `ocho`. El comportamiento ya era indefinido desde la línea 8.',
    );
  });

  it('pisar solo un byte del vecino se cuenta en singular', () => {
    const vecinos = [pedir('a', 24), pedir('b', 24), copiar('b', 'x'), copiar('a', 'y'.repeat(32))];
    expect(segunC(vecinos).at(-1)).toContain('Con eso cambia 1 byte de `b`.');
    expect(segunC([...vecinos, imprimir('a')]).at(-1)).toContain('De lo que lee, 1 byte está en `b`.');
  });

  it('después de un error, una línea que está bien ya no garantiza nada', () => {
    const pasos = segunC([
      pedir('a', 24),
      liberar('a'),
      copiar('a', 'x'),
      pedir('b', 40),
      copiar('b', 'hola'),
    ]);
    expect(pasos.at(-1)).toBe('Esta línea está bien, aunque desde el error de la 3 eso no garantiza nada.');
  });

  it('si glibc para el programa en el segundo free, nadie se queda sin bloque', () => {
    const pasos = segunC([pedir('a', 24), liberar('a'), liberar('a')]);
    expect(pasos.at(-1)).toBe('Libera `a` por segunda vez. Desde aquí el comportamiento es indefinido.');
  });

  it('dice que `puts` escribe sin búfer, que es por lo que no pide memoria', () => {
    expect(contar([pedir('a', 24), copiar('a', 'x'), imprimir('a')]).at(-1)?.segunGlibc).toMatch(
      /sin búfer|no tiene búfer/u,
    );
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
