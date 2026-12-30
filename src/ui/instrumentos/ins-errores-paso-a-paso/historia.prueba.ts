import { describe, expect, it } from 'vitest';
import { escena } from '#dominio/instrumentos/ins-errores-paso-a-paso/escenas.ts';
import type { IdEscena } from '#dominio/instrumentos/ins-errores-paso-a-paso/escenas.ts';
import { copiar, imprimir, liberar, pedir } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import type { Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import { autoriaDe, distanciaDe, enTexto, historiaDe, lecturaDe, primerError, usadoEn } from './historia.ts';

const alFinal = (programa: Programa) => historiaDe(programa).length - 1;

const leer = (programa: Programa, linea: number) => {
  const estado = historiaDe(programa)[linea];
  if (estado === undefined) throw new Error(`No se llega a la línea ${String(linea)}`);
  return lecturaDe(programa, estado);
};

const contra = (id: IdEscena): Programa => {
  const otro = escena(id).contra?.programa;
  if (otro === undefined) throw new Error(`«${id}» no se compara con nada`);
  return otro;
};

describe('de la línea que se equivoca a la línea en la que se nota', () => {
  it.each<[string, Programa, { causa: number; sintoma: number } | null]>([
    [
      'una letra de más y glibc la encuentra al liberar',
      escena('el-apodo').programa,
      { causa: 3, sintoma: 5 },
    ],
    ['dos letras de más y no se entera nadie', contra('el-apodo'), null],
    [
      'quien borra el saldo no es quien se equivocó',
      escena('saldo-ajeno').programa,
      { causa: 5, sintoma: 9 },
    ],
    ['el apodo cabe', contra('saldo-ajeno'), null],
    ['escribir por un puntero colgante', escena('otro-dueno').programa, { causa: 9, sintoma: 10 }],
    ['si el bloque no cambia de manos, el daño no lo ve nadie', contra('otro-dueno'), null],
    ['liberar dos veces, con otro en medio', escena('dos-veces').programa, { causa: 5, sintoma: 8 }],
    ['liberar dos veces seguidas', contra('dos-veces'), { causa: 3, sintoma: 3 }],
    ['los restos de otro no son un daño', escena('lo-que-dejo-el-anterior').programa, null],
    ['un programa correcto', escena('libre').programa, null],
  ])('%s', (_, programa, esperado) => {
    expect(distanciaDe(programa, alFinal(programa))).toEqual(esperado);
  });

  it('no se adelanta: hasta que no pasa, solo se sabe que hay un error', () => {
    const { programa } = escena('saldo-ajeno');
    expect(primerError(programa, 4)).toBeNull();
    expect(primerError(programa, 5)).toBe(5);
    expect(distanciaDe(programa, 8)).toBeNull();
  });
});

describe('de quién es cada byte', () => {
  const quien = (programa: Programa, linea: number, en: number) => {
    const estado = historiaDe(programa)[linea];
    return estado === undefined ? null : autoriaDe(programa, estado, en);
  };

  it('lo que se sale de su sitio es ajeno, y lo de dentro no', () => {
    const { programa } = escena('saldo-ajeno');
    expect(quien(programa, 4, 0x10)).toBe('nadie');
    expect(quien(programa, 5, 0x10)).toBe('suyo');
    expect(quien(programa, 5, 0x27)).toBe('suyo');
    // La cabecera de `lema` está justo detrás del último byte de `apodo`.
    expect(quien(programa, 4, 0x28)).toBe('glibc');
    expect(quien(programa, 5, 0x28)).toBe('ajeno');
  });

  it('si dos creen que un sitio es suyo, lo que escribe uno le resulta ajeno al otro', () => {
    const { programa } = escena('saldo-ajeno');
    // Al recibir `aviso` el sitio de `saldo`, el texto de `saldo` todavía es suyo.
    expect(quien(programa, 7, 0x50)).toBe('suyo');
    expect(quien(programa, 8, 0x50)).toBe('ajeno');
  });

  it('lo que escribió el dueño anterior son restos, y lo escrito después de liberar, no', () => {
    const { programa } = escena('otro-dueno');
    expect(quien(programa, 5, 0x20)).toBe('resto');
    expect(quien(programa, 6, 0x20)).toBe('resto');
    expect(quien(programa, 7, 0x10)).toBe('suyo');
    expect(quien(programa, 9, 0x10)).toBe('ajeno');
  });

  it('`malloc` no usa ningún puntero, y lo demás, el que nombra', () => {
    const { programa } = escena('otro-dueno');
    expect(usadoEn(programa, 1)).toBeNull();
    expect(usadoEn(programa, 3)?.variable).toBe('siete');
    expect(usadoEn(programa, 9)?.variable).toBe('siete');
    expect(usadoEn(programa, 10)?.variable).toBe('ocho');
    expect(usadoEn(programa, 99)).toBeNull();
  });
});

describe('lo que se lee en cada línea', () => {
  it.each<[Programa, number, string | null, string | null]>([
    [escena('el-apodo').programa, 3, null, 'Error: escribe 1 byte fuera de `apodo`.'],
    [escena('el-apodo').programa, 5, 'free(): invalid size', 'Se nota aquí. El error está en la línea 3.'],
    [escena('saldo-ajeno').programa, 7, null, 'El sitio que recibe es también de `saldo`.'],
    [escena('saldo-ajeno').programa, 8, null, 'Pisa 13 bytes de `saldo`, y la línea está bien escrita.'],
    [escena('saldo-ajeno').programa, 9, 'a del reino.', 'Se nota aquí. El error está en la línea 5.'],
    [escena('otro-dueno').programa, 8, 'la 8 está en 300', 'Error: lee `siete`, que ya había terminado.'],
    [escena('otro-dueno').programa, 9, null, 'Error: escribe en `siete`, que ya había terminado.'],
    [escena('dos-veces').programa, 5, null, 'Error: libera `nota` por segunda vez.'],
    [escena('dos-veces').programa, 4, null, null],
    [contra('lo-que-dejo-el-anterior'), 5, '(una línea vacía)', 'Error: lee 1 byte que nadie ha escrito.'],
  ])('%#', (programa, linea, salida, aviso) => {
    expect(leer(programa, linea)).toEqual({ salida, aviso });
  });

  it('un puntero que se queda sin objeto al liberar a otro', () => {
    const programa = [pedir('a', 24), liberar('a'), pedir('b', 24), liberar('a'), imprimir('b')];
    expect(leer(programa, 4).aviso).toBe('Error: libera `a` por segunda vez.');
    expect(leer(programa, 5).aviso).toMatch(/^Error: lee /u);
  });

  it('leer fuera, y copiar una dirección muerta', () => {
    const fuera = [pedir('a', 24), copiar('a', 'x'.repeat(40)), imprimir('a')];
    expect(leer(fuera, 3).aviso).toBe('Error: lee 17 bytes fuera de `a`.');
  });

  it('un byte que no es ninguna letra se escribe con un punto', () => {
    expect(enTexto([0x59, 0x55, 0x05])).toBe('YU·');
    expect(enTexto([0xc3, 0xa1])).toBe('á');
    expect(enTexto([0xc3])).toBe('·');
  });
});
