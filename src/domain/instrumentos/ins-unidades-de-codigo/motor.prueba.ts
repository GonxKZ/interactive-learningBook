import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { mesaDeLasUnidades } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Estado } from './motor.ts';
import { leer } from './textos.ts';

function relato(texto: string): {
  readonly textos: readonly string[];
  readonly estados: readonly [Estado, ...Estado[]];
  readonly final: Estado;
} {
  let final = motor.iniciar({ texto });
  const estados: [Estado, ...Estado[]] = [final];
  const textos: string[] = [];
  for (let accion = motor.siguiente(final); accion !== null; accion = motor.siguiente(final)) {
    const { estado, sucesos } = motor.reducir(final, accion);
    final = estado;
    estados.push(estado);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { textos, estados, final };
}
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = motor.examinar(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}
const valores = (estado: Estado, cual: string): readonly string[] =>
  ['java', 'python', 'rust'].map((lenguaje) => pieza(estado, `${lenguaje}/${cual}`).valor);
const trasCortar = (texto: string, hasta: number): string => {
  const [suceso] = motor.reducir(relato(texto).final, { tipo: 'cortar', hasta }).sucesos;
  return suceso === undefined ? '' : motor.narrar(suceso).texto;
};

const ENTRADA = 'niño 5€ 𝄞';

describe('cada letra que llega se cuenta', () => {
  it('en una entrada con una eñe, un euro y una clave de sol', () => {
    expect(relato(ENTRADA).textos).toEqual([
      '`n` es el 110 y cabe en un byte en los tres.',
      '`i` es el 105 y cabe en un byte en los tres.',
      '`ñ` es el 241. En Java y en Python cabe en un byte. En Rust son dos.',
      '`o` es el 111 y cabe en un byte en los tres.',
      'El espacio es el 32 y cabe en un byte en los tres.',
      '`5` es el 53 y cabe en un byte en los tres.',
      '`€` es el 8364. No cabe en un byte, y Java y Python pasan todo el texto a dos por letra. En Rust son tres, y lo de antes no cambia.',
      'El espacio es el 32. En Java y en Python son dos bytes, como todas. En Rust es uno.',
      '`𝄞` es el 119\u202f070. No cabe en dos bytes. En Java ocupa dos posiciones. Python pasa todo el texto a cuatro por letra. En Rust son cuatro, y lo de antes no cambia.',
      'Se piden los 9 primeros. Java parte `𝄞` y sigue. Python da el texto entero. Rust se para, porque el byte 9 está dentro de `€`.',
    ]);
  });

  it('cuando la primera no cabe en un byte, no hay nada que pasar', () => {
    expect(relato('€').textos[0]).toBe(
      '`€` es el 8364. No cabe en un byte, y Java y Python usan dos. En Rust son tres.',
    );
    expect(relato('𝄞').textos[0]).toBe(
      '`𝄞` es el 119\u202f070. No cabe en dos bytes. En Java ocupa dos posiciones. Python usa cuatro. En Rust son cuatro.',
    );
  });

  it('cuando la clave llega a un texto de un byte por letra', () => {
    expect(relato('a𝄞').textos[1]).toBe(
      '`𝄞` es el 119\u202f070. No cabe en dos bytes. Java pasa todo el texto a dos bytes por posición y a ella le da dos posiciones. Python lo pasa a cuatro por letra. En Rust son cuatro, y lo de antes no cambia.',
    );
  });

  it('cuando Python ya va a cuatro', () => {
    expect(relato('𝄞a€𝄞').textos.slice(1, 4)).toEqual([
      '`a` es el 97. En Java son dos bytes, y en Python, cuatro, como todas. En Rust es uno.',
      '`€` es el 8364. En Java son dos bytes, y en Python, cuatro, como todas. En Rust son tres.',
      '`𝄞` es el 119\u202f070. En Java ocupa dos posiciones, y en Python, cuatro bytes, como todas. En Rust son cuatro.',
    ]);
  });
});

describe('cortar', () => {
  it('por donde no se parte nada', () => {
    expect(trasCortar(ENTRADA, 3)).toBe(
      'Se piden los 3 primeros. Java y Python dan `niñ`. Rust se para, porque el byte 3 está dentro de `ñ`.',
    );
    expect(trasCortar(ENTRADA, 2)).toBe('Se piden los 2 primeros. Los tres dan `ni`.');
    expect(trasCortar(ENTRADA, 1)).toBe('Se pide el primero. Los tres dan `n`.');
    expect(trasCortar(ENTRADA, 10)).toBe(
      'Se piden los 10 primeros. Java y Python dan el texto entero. Rust da `niño 5€`.',
    );
  });

  it('si se piden más de las que hay, solo Python da las que tiene', () => {
    expect(trasCortar(ENTRADA, 11)).toBe(
      'Se piden los 11 primeros. Java se para, porque solo tiene 10. Python da el texto entero. Rust da `niño 5€ `.',
    );
    expect(trasCortar(ENTRADA, 12)).toBe(
      'Se piden los 12 primeros. Java se para, porque solo tiene 10. Python da el texto entero. Rust se para, porque el byte 12 está dentro de `𝄞`.',
    );
    expect(trasCortar('ñ', 2)).toBe(
      'Se piden los 2 primeros. Java se para, porque solo tiene 1. Python y Rust dan el texto entero.',
    );
    const { estado } = motor.reducir(relato(ENTRADA).final, { tipo: 'cortar', hasta: 11 });
    expect(valores(estado, 'corte')).toEqual(['se para', '`niño 5€ 𝄞`', '`niño 5€ `']);
    expect(pieza(estado, 'java/corte').explicacion).toBe(
      'Se le piden 11 y solo tiene 10. Lanza una excepción, `StringIndexOutOfBoundsException`.',
    );
    expect(pieza(estado, 'python/corte').explicacion).toBe(
      'Se le piden 11 y tiene 9. Da las que hay, y no avisa de que faltan.',
    );
  });

  it('se puede cortar por otro sitio las veces que se quiera', () => {
    const { final } = relato(ENTRADA);
    const { estado } = motor.reducir(final, { tipo: 'cortar', hasta: 8 });
    expect(valores(estado, 'corte')).toEqual(['`niño 5€ `', '`niño 5€ `', 'se para']);
    expect(motor.siguiente(estado)).toBeNull();
  });

  it('sin letras no hay nada que cortar, y con todas puestas no llega ninguna más', () => {
    const inicio = motor.iniciar({ texto: 'a' });
    const cortado = motor.reducir(inicio, { tipo: 'cortar', hasta: 1 });
    expect(cortado.estado).toBe(inicio);
    expect(motor.narrar(cortado.sucesos[0] ?? { texto: '', piezas: [] }).texto).toBe(
      'Todavía no hay nada que cortar.',
    );
    const { final } = relato('a');
    const otra = motor.reducir(final, { tipo: 'letra' });
    expect(otra.estado).toBe(final);
    expect(motor.narrar(otra.sucesos[0] ?? { texto: '', piezas: [] }).texto).toBe(
      'Ya están todas las letras.',
    );
  });
});

describe('las piezas', () => {
  const { final, estados } = relato(ENTRADA);

  it('al final cada uno contesta lo suyo', () => {
    expect(valores(final, 'longitud')).toEqual(['10', '9', '15']);
    expect(valores(final, 'bytes')).toEqual(['20 bytes', '36 bytes', '15 bytes']);
    expect(valores(final, 'total')).toEqual(['64 bytes', '96 bytes', '39 bytes']);
    expect(valores(final, 'corte')).toEqual(['`niño 5€ ?`', '`niño 5€ 𝄞`', 'se para']);
  });

  it('un par son dos posiciones, y las demás, una', () => {
    expect([pieza(final, 'java/8').nombre, pieza(final, 'java/8').valor]).toEqual([
      '`𝄞` en Java, en el 8 y el 9',
      '`34 d8` y `1e dd`',
    ]);
    expect([pieza(final, 'rust/6').nombre, pieza(final, 'rust/6').valor]).toEqual([
      '`€` en Rust, en el 7',
      '`e2 82 ac`',
    ]);
    expect(pieza(final, 'python/4').nombre).toBe('El espacio en Python, en el 4');
  });

  it('el ancho de todo el texto cambia con la letra que no cabe', () => {
    const anchos = (cual: number): readonly string[] =>
      ['java', 'python'].map((lenguaje) => pieza(estados[cual] ?? final, lenguaje).valor);
    expect(anchos(6)).toEqual(['`coder` 0, un byte por posición', 'un byte por letra']);
    expect(anchos(7)).toEqual(['`coder` 1, dos bytes por posición', 'dos bytes por letra']);
    expect(anchos(9)).toEqual(['`coder` 1, dos bytes por posición', 'cuatro bytes por letra']);
  });

  it('los totales explican de dónde salen', () => {
    expect(pieza(final, 'java/total').explicacion).toBe(
      'El `String` son 24. El array, 16 de cabecera y 20 de letras, que se redondean a 40.',
    );
    expect(pieza(relato('a').final, 'python/total').explicacion).toBe(
      'La cabecera son 40, porque todo es ASCII, y detrás de las letras va un cero de un byte.',
    );
    expect(pieza(relato('ñ').final, 'python/total').valor).toBe('61 bytes');
  });
});

describe('lo que escribe el lector', () => {
  it.each([
    ['', 'Escribe algo.'],
    ['a\nb', 'Tiene que ir en un solo renglón.'],
    ['a'.repeat(17), 'Caben 16 letras, y aquí hay 17.'],
    ['a\ud834', 'Hay medio carácter suelto.'],
  ])('%j no vale', (texto, error) => {
    expect(leer(texto)).toEqual({ error });
  });

  it('una figura de varios puntos de código se guarda como varias letras', () => {
    const { final } = relato('👩\u200d🚀');
    expect(valores(final, 'longitud')).toEqual(['5', '3', '11']);
    expect(pieza(final, 'letra/1').nombre).toBe('La letra 2, el carácter invisible `200d`');
  });
});

describe('las escenas', () => {
  it.each(mesaDeLasUnidades.escenarios.map((escena) => [escena.id, escena] as const))(
    '%s acaba dentro de su horizonte',
    (_, { configuracion, horizonte }) => {
      expect(relato(configuracion.texto).textos.length).toBeLessThanOrEqual(horizonte);
    },
  );
});
