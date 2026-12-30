import { describe, expect, it } from 'vitest';
import { PASOS } from '#contenido/laminas/lam-banderas-y-saltos/casos.ts';
import type { Estado } from '#contenido/laminas/lam-banderas-y-saltos/casos.ts';
import lamina from '#contenido/laminas/lam-banderas-y-saltos/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-banderas-y-saltos/montaje.ts';
import { PROGRAMAS } from '#contenido/laminas/lam-banderas-y-saltos/programas.ts';
import type { Programa } from '#contenido/laminas/lam-banderas-y-saltos/programas.ts';
import {
  conjuncion,
  deudas,
  PIDE,
  resta,
  salta,
  saltaEnRiscv,
  TRAS_XOR,
} from '#contenido/laminas/lam-banderas-y-saltos/saltos.ts';
import type { NombreDeSalto, Valores } from '#contenido/laminas/lam-banderas-y-saltos/saltos.ts';
import { decodificar } from '#dominio/instrumentos/ins-decodificador/decodificar.ts';
import { logica, sumar } from '#dominio/instrumentos/ins-paso-a-paso/cuentas.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const solido = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
/** Lo que está impreso en un sólido, seguido. */
const pone = (estado: Estado, id: string): string =>
  (solido(estado, id)?.impresos ?? []).map(({ texto }) => texto).join(' ');
type Caso = keyof typeof PASOS;
const enCada = (caso: Caso, id: string): readonly string[] => PASOS[caso].map((estado) => pone(estado, id));
const todos: readonly Estado[] = [REPOSO, ...Object.values<readonly Estado[]>(PASOS).flat()];

/* ---- La resta ---- */

const conSigno = (byte: number): number => (byte << 24) >> 24;
/** Lo que tiene que contestar cada salto, preguntándoselo a los números y no a las banderas. */
const PREGUNTAS: Readonly<Record<NombreDeSalto, (a: number, b: number) => boolean>> = {
  jg: (a, b) => conSigno(a) > conSigno(b),
  jge: (a, b) => conSigno(a) >= conSigno(b),
  jl: (a, b) => conSigno(a) < conSigno(b),
  // Solo mira el signo de lo que cabe en un byte, y por eso se equivoca.
  js: (a, b) => conSigno(a - b) < 0,
  jne: (a, b) => a !== b,
  ja: (a, b) => a > b,
  jae: (a, b) => a >= b,
  'b.gt': (a, b) => conSigno(a) > conSigno(b),
  'b.hi': (a, b) => a > b,
};
const DE_X86 = ['jg', 'jge', 'jl', 'js', 'jne', 'ja', 'jae'] as const;

describe('las 65 536 parejas de bytes', () => {
  const parejas = Array.from({ length: 256 * 256 }, (_, i) => [i >> 8, i & 255] as const);

  it('cada salto contesta lo que se le pregunta', () => {
    const fallan = parejas.flatMap(([a, b]) => {
      const { banderas } = resta('x86-64', a, b);
      return DE_X86.filter((cual) => salta(cual, banderas) !== PREGUNTAS[cual](a, b)).map(
        (cual) => `${cual} con ${a} y ${b}`,
      );
    });
    expect(fallan).toEqual([]);
  });

  it('CF es lo que queda a deber, y OF, que las dos últimas casillas no digan lo mismo', () => {
    const fallan = parejas.filter(([a, b]) => {
      const debe = deudas(a, b);
      const { banderas } = resta('x86-64', a, b);
      return banderas.cf !== debe[8] || banderas.of !== (debe[7] === debe[8] ? 0 : 1);
    });
    expect(fallan).toEqual([]);
    expect(parejas.every(([a, b]) => deudas(a, b)[0] === 0)).toBe(true);
  });

  it('OF y CF avisan de que la cuenta de verdad no es la que ponen los ocho bits', () => {
    const fallan = parejas.filter(([a, b]) => {
      const { resultado, banderas } = resta('x86-64', a, b);
      const [cabe, cabeSinSigno] = [conSigno(a) - conSigno(b) === resultado, a - b === (resultado & 255)];
      return banderas.of !== (cabe ? 0 : 1) || banderas.cf !== (cabeSinSigno ? 0 : 1);
    });
    expect(fallan).toEqual([]);
  });

  it('en AArch64 y en RISC-V, con los mismos números en registros anchos, sale lo mismo', () => {
    const fallan = parejas.filter(([a, b]) => {
      const { banderas } = resta('aarch64', a, b);
      const [x, y] = [conSigno(a), conSigno(b)];
      const conEllos = resta('aarch64', x, y).banderas;
      return (
        salta('b.hi', banderas) !== a > b ||
        salta('b.gt', conEllos) !== x > y ||
        saltaEnRiscv(x, y, true) !== x > y ||
        saltaEnRiscv(a, b, false) !== a > b
      );
    });
    expect(fallan).toEqual([]);
  });
});

/* ---- Los programas ---- */

const cadaPrograma = Object.entries<Programa>(PROGRAMAS);
/** La instrucción que salta, por su nombre: `jg`, `b.hi`, `blt`. */
const suSalto = ({ renglones, salta: donde }: Programa): string =>
  renglones.find(({ direccion, bytes }) => direccion === donde && bytes.length > 0)?.texto.split(' ')[0] ??
  '';
const esSalto = (nombre: string): nombre is NombreDeSalto => Object.hasOwn(PIDE, nombre);

describe('los programas', () => {
  it.each(cadaPrograma)('los bytes de «%s» dicen lo que pone al lado', (_, { isa, renglones, destino }) => {
    for (const { texto, direccion, bytes } of renglones.filter((uno) => uno.bytes.length > 0)) {
      const leida = decodificar(isa, bytes, BigInt(direccion));
      if (leida.tipo !== 'instruccion') throw new Error(`En ${direccion} no hay ninguna instrucción`);
      expect(leida.largo).toBe(bytes.length);
      const suyo = texto === 'ret' && isa === 'x86-64' ? 'retq' : texto;
      expect(leida.texto).toBe(suyo.replace(/(?:destino|vuelta)$/u, `0x${destino.toString(16)}`));
    }
  });

  it.each(cadaPrograma)('en «%s», la tabla lleva el salto que salta', (_, programa) => {
    const suyo = suSalto(programa);
    if (programa.isa === 'riscv64') expect(programa.saltos).toEqual([]);
    else expect(programa.saltos).toContain(suyo);
  });

  it('en ningún paso se salta si no toca, ni se deja de saltar', () => {
    for (const estado of todos) {
      const programa: Programa = PROGRAMAS[estado.programa];
      const nombre = suSalto(programa);
      const { a, b } = estado;
      const { banderas } = programa.cuenta === 'y' ? conjuncion(a, b) : resta(programa.isa, a, b);
      const valores: Valores = estado.trasXor ? TRAS_XOR : banderas;
      const toca = esSalto(nombre)
        ? salta(nombre, valores)
        : saltaEnRiscv(estado.a, estado.b, nombre === 'blt');
      const yaDecidido = estado.deciden.some((uno) => uno === (esSalto(nombre) ? nombre : 'blt'));
      if (!yaDecidido || estado.rip === programa.salta) continue;
      expect([estado.programa, estado.a, estado.b, estado.rip]).toEqual([
        estado.programa,
        estado.a,
        estado.b,
        toca ? programa.destino : programa.siguiente,
      ]);
    }
  });
});

/* ---- El dibujo ---- */

/** Cómo están las cuatro, en cada paso: «CF 0  OF 0  SF 1  ZF 0». Las que no llevan número todavía no se saben. */
const placas = (caso: Caso): readonly string[] =>
  PASOS[caso].map((estado) =>
    ['cf', 'of', 'sf', 'zf'].map((cual) => pone(estado, `${cual}-placa`)).join(' '),
  );
const NINGUNA = 'CF OF SF ZF';

describe('lo que se ve en cada paso', () => {
  it('hay un estado por cada uno, y no se inventa ninguno', () => {
    const cuantos = Object.entries<readonly Estado[]>(PASOS).map(([id, estados]) => [id, estados.length]);
    expect(cuantos).toEqual(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length]));
    expect(() => estadoDelPaso('con-signo', 6)).toThrow('El montaje no conoce el paso 7');
    expect(() => estadoDelPaso('otro', 0)).toThrow('El montaje no conoce el recorrido «otro»');
  });

  it('en el papel hay algo de cada pieza de la lámina, y nada que no sea de ninguna', () => {
    expect(new Set(montaje(REPOSO).solidos.map(({ pieza }) => pieza))).toEqual(
      new Set(lamina.piezas.map(({ id }) => id)),
    );
  });

  it('la pieza de la que se habla está en la mesa, y ningún sólido se repite', () => {
    for (const { id, pasos } of lamina.recorridos) {
      for (const [paso, { pieza }] of pasos.entries()) {
        const { solidos } = montaje(estadoDelPaso(id, paso));
        expect(
          solidos.some((uno) => uno.pieza === pieza),
          `${id} ${paso + 1}`,
        ).toBe(true);
        expect(new Set(solidos.map((uno) => uno.id)).size, `${id} ${paso + 1}`).toBe(solidos.length);
      }
    }
  });

  it('cada número está escrito de las dos maneras, y la cuenta de verdad también', () => {
    const papeles = ['vale-dil', 'vale-sil', 'alu-cuenta', 'vale-resultado'];
    const alFinal = (caso: Caso): readonly string[] =>
      papeles.map((id) => pone(PASOS[caso].at(-1) ?? REPOSO, id));
    expect(papeles.map((id) => pone(REPOSO, id))).toEqual([
      'con signo −1 sin signo 255',
      'con signo 1 sin signo 1',
      '−1 − 1 = −2 255 − 1 = 254',
      'con signo −2 sin signo 254',
    ]);
    // −129 no es 127, y por eso se iza OF.
    expect(alFinal('desborde')).toEqual([
      'con signo −128 sin signo 128',
      'con signo 1 sin signo 1',
      '−128 − 1 = −129 128 − 1 = 127',
      'con signo 127 sin signo 127',
    ]);
    // Aquí no cabe de ninguna de las dos.
    expect(alFinal('las-dos-arriba')).toEqual([
      'con signo 100 sin signo 100',
      'con signo −56 sin signo 200',
      '100 − (−56) = 156 100 − 200 = −100',
      'con signo −100 sin signo 156',
    ]);
    expect(alFinal('en-arm').at(-1)).toBe('con signo −2 sin signo 2³² − 2');
  });

  it('una bandera vale 1 cuando está izada', () => {
    const altura = (estado: Estado, cual: string): number => solido(estado, `${cual}-tela`)?.en[1] ?? 0;
    for (const estado of todos.filter(({ sabidas }) => sabidas.length > 0)) {
      const arriba = ['cf', 'of', 'sf', 'zf'].filter((cual) => altura(estado, cual) > 0.8);
      const aUno = ['cf', 'of', 'sf', 'zf'].filter((cual) => pone(estado, `${cual}-placa`).endsWith(' 1'));
      expect(arriba).toEqual(aUno);
    }
  });

  it('con signo y sin él, la resta es la misma, y salta uno solo de los dos', () => {
    expect(placas('con-signo')).toEqual([
      NINGUNA,
      NINGUNA,
      'CF OF SF 1 ZF',
      ...Array.from({ length: 3 }, () => 'CF 0 OF 0 SF 1 ZF 0'),
    ]);
    expect(enCada('con-signo', 'veredicto-0')).toEqual(['', '', '', '', 'no salta', 'no salta']);
    expect(enCada('con-signo', 'numero-de-rip')).toEqual(['1000', '1000', '1000', '1000', '1003', '1005']);
    expect(placas('sin-signo').at(2)).toBe('CF 0 OF SF ZF 0');
    expect(enCada('sin-signo', 'veredicto-1').slice(3)).toEqual(['salta', 'salta']);
    expect(enCada('sin-signo', 'numero-de-rip').at(-1)).toBe('1005 + 6 = 1011');
    expect(['veredicto-0', 'veredicto-1', 'veredicto-blt'].map((id) => pone(REPOSO, id))).toEqual([
      'no salta',
      'salta',
      'no salta',
    ]);
  });

  it('lo que se debe va apareciendo de derecha a izquierda, y lo último es CF', () => {
    const deben = PASOS.prestado.map((estado) =>
      Array.from({ length: 9 }, (_, i) => pone(estado, `deuda-${8 - i}`) || '·').join(''),
    );
    expect(deben).toEqual(['·········', '······000', '·····1000', '111111000', '111111000', '111111000']);
    const restado = PASOS.prestado.map((estado) =>
      Array.from({ length: 8 }, (_, i) => pone(estado, `resultado-bit-${7 - i}`) || '·').join(''),
    );
    expect(restado.slice(0, 4)).toEqual(['········', '······10', '·····110', '11111110']);
    expect(placas('prestado').at(4)).toBe('CF 1 OF 0 SF 1 ZF 0');
  });

  it.each([
    ['desborde', 'CF 0 OF 1 SF 0 ZF 0', '1005'],
    ['prestado', 'CF 1 OF 0 SF 1 ZF 0', '1005'],
    ['iguales', 'CF 0 OF 0 SF 0 ZF 1', '1005 + 6 = 1011'],
    ['las-dos-arriba', 'CF 1 OF 1 SF 1 ZF 0', '1005 + 6 = 1011'],
    ['solo-el-signo', 'CF 0 OF 1 SF 0 ZF 0', '1005 + 6 = 1011'],
    ['una-en-medio', 'CF 0 OF 0 SF 0 ZF 1', '1007'],
    ['con-sub', 'CF 0 OF 0 SF 0 ZF 0', '1005 + 6 = 1011'],
    ['con-cero', 'CF 0 OF 0 SF 1 ZF 0', '1005'],
    ['cuenta-atras', 'CF 0 OF 0 SF 0 ZF 1', '1006'],
    ['indice', 'CF 0 OF 0 SF 1 ZF 0', '1006 + 6 = 1012'],
    ['el-char', 'C 1 V 0 N 0 Z 0', '1008 + 12 = 1020'],
    ['en-arm', 'C 0 V 0 N 1 Z 0', '1008'],
  ] as const)('«%s» acaba con las banderas y en la instrucción que dice', (caso, banderas, rip) => {
    expect([placas(caso).at(-1), enCada(caso, 'numero-de-rip').at(-1)]).toEqual([banderas, rip]);
  });

  it('los dos que preguntan «mayor o igual» no miran ZF', () => {
    const [, , mayor, oIgual] = PASOS.iguales;
    const pide = (estado: Estado, fila: number): string =>
      [0, 1].map((lugar) => pone(estado, `pide-${fila}-${lugar}`) || '·').join(' ');
    expect([0, 1].map((fila) => pide(mayor, fila))).toEqual(['iguales a 0', 'a 0 a 0']);
    expect([0, 1].map((fila) => pide(oIgual, fila))).toEqual(['iguales ·', 'a 0 ·']);
    expect([0, 1].map((fila) => pone(oIgual, `veredicto-${fila}`))).toEqual(['salta', 'salta']);
  });

  it('con `xorl` en medio, las banderas hablan de otra cuenta', () => {
    expect(enCada('una-en-medio', 'numero-de-eax')).toEqual(['', '0', '0', '0', '0']);
    expect(placas('una-en-medio')).toEqual([
      ...Array.from({ length: 3 }, () => 'CF 0 OF 0 SF 0 ZF 0'),
      ...Array.from({ length: 2 }, () => 'CF 0 OF 0 SF 0 ZF 1'),
    ]);
    expect(enCada('una-en-medio', 'alu-cuenta').slice(2, 4)).toEqual(['5 − 3 = 2 5 − 3 = 2', 'eax xor eax']);
    expect(enCada('una-en-medio', 'veredicto-0').slice(2)).toEqual(['salta', '', 'no salta']);
  });

  it('`cmp` tira el resultado, y `sub` lo lleva a `dil`', () => {
    const deQuien = PASOS['con-sub'].map((estado) => solido(estado, 'resultado-bit-1')?.pieza);
    expect(deQuien).toEqual(['resultado', 'resultado', 'dil', 'dil']);
    expect(enCada('con-sub', 'resultado-bit-1')).toEqual(['1', '', '1', '1']);
    expect(enCada('con-sub', 'vale-dil').map((texto) => texto.split(' ')[2])).toEqual(['5', '5', '2', '2']);
    // En el bucle se guarda en cada vuelta, y se va quedando sin nada.
    const quedan = enCada('cuenta-atras', 'vale-dil').map((texto) => texto.split(' ')[2]);
    expect(quedan).toEqual(['3', '2', '1', '0']);
  });

  it('con `test` no se resta: nadie debe nada, y el número sale como entró', () => {
    const deben = PASOS['con-cero'].map((estado) =>
      Array.from({ length: 9 }, (_, i) => pone(estado, `deuda-${i}`)).join(''),
    );
    expect(deben).toEqual(['', '', '', '', '']);
    expect(['vale-dil', 'vale-sil', 'vale-resultado'].map((id) => pone(PASOS['con-cero'][4], id))).toEqual(
      Array.from({ length: 3 }, () => 'con signo −5 sin signo 251'),
    );
    expect(enCada('con-cero', 'alu-cuenta')).toEqual([
      'dil y dil',
      '5 y 5 = 5 5 y 5 = 5',
      '5 y 5 = 5 5 y 5 = 5',
      '0 y 0 = 0 0 y 0 = 0',
      '−5 y −5 = −5 251 y 251 = 251',
    ]);
    expect(placas('con-cero').slice(1)).toEqual([
      NINGUNA,
      'CF 0 OF 0 SF 0 ZF 0',
      'CF 0 OF 0 SF 0 ZF 1',
      'CF 0 OF 0 SF 1 ZF 0',
    ]);
    expect(enCada('con-cero', 'veredicto-0')).toEqual(['', '', 'salta', 'no salta', 'no salta']);
  });

  it('la bola está en la instrucción que toca', () => {
    for (const estado of todos) {
      const { renglones }: Programa = PROGRAMAS[estado.programa];
      const cual = renglones.findIndex(
        ({ direccion, bytes }) => direccion === estado.rip && bytes.length > 0,
      );
      expect(cual).toBeGreaterThan(0);
      expect(solido(estado, 'bola-de-rip')?.en[2]).toBe(solido(estado, `renglon-${cual}`)?.en[2]);
    }
  });

  it('en RISC-V compara el propio salto, y no hay ni resta ni banderas', () => {
    expect(enCada('sin-banderas', 'pregunta-blt')).toEqual(['', '3 < 5', '1 < −1', '1 < 2⁶⁴ − 1']);
    expect(enCada('sin-banderas', 'veredicto-blt')).toEqual(['', 'salta', 'no salta', 'salta']);
    for (const estado of PASOS['sin-banderas'])
      expect(new Set(montaje(estado).solidos.map(({ pieza }) => pieza))).toEqual(
        new Set(['programa', 'dil', 'sil', 'rip', 'destino', 'blt']),
      );
  });
});

/* ---- Los relatos ---- */

/** Las banderas que deja la resta de dos bytes en x86-64. */
const tras = (a: number, b: number): Valores => resta('x86-64', a, b).banderas;
/** Los bytes de una instrucción, para leerla en la dirección 0. */
const lee = (hex: string): string => {
  const bytes = hex.split(' ').map((uno) => Number.parseInt(uno, 16));
  const leida = decodificar('x86-64', bytes, 0n);
  return leida.tipo === 'instruccion' && leida.largo === bytes.length ? leida.texto : '';
};

describe('las cuentas de los relatos', () => {
  const parejas = Array.from({ length: 256 * 256 }, (_, i) => [i >> 8, i & 255] as const);

  it('mirar solo el signo se equivoca en una pareja de cada cuatro', () => {
    const fallos = parejas.filter(([a, b]) => salta('js', tras(a, b)) !== conSigno(a) < conSigno(b));
    expect([parejas.length, fallos.length]).toEqual([65_536, 16_384]);
  });

  it('dos números del mismo signo no se desbordan nunca al restarlos', () => {
    const delMismo = parejas.filter(([a, b]) => conSigno(a) < 0 === conSigno(b) < 0);
    expect(delMismo.filter(([a, b]) => tras(a, b).of === 1)).toEqual([]);
    expect(Math.max(...delMismo.map(([a, b]) => Math.abs(conSigno(a) - conSigno(b))))).toBe(127);
  });

  it('restar es sumar el inverso y uno más, y lo que se sale dice si se debía', () => {
    expect([~3 & 255, 5 + 252 + 1, 258 - 256]).toEqual([252, 258, 2]);
    const fallan = parejas.filter(([a, b]) => {
      const suma = a + (~b & 255) + 1;
      return (suma & 255) !== (resta('x86-64', a, b).resultado & 255) || suma > 255 === (tras(a, b).cf === 1);
    });
    expect(fallan).toEqual([]);
  });

  it('leído sin signo, el resultado es la distancia si el primero es el mayor', () => {
    const distancia = (a: number, b: number): number => resta('x86-64', a, b).resultado & 255;
    expect([distancia(100, -56), distancia(-56, 100)]).toEqual([156, 100]);
    const mayorDelante = parejas.filter(([a, b]) => conSigno(a) >= conSigno(b));
    expect(mayorDelante.filter(([a, b]) => distancia(a, b) !== conSigno(a) - conSigno(b))).toEqual([]);
  });

  it('CF recoge también lo que se sale al sumar', () => {
    const { resultado, banderas } = sumar(200n, 100n, false, 1);
    expect([resultado, banderas.cf]).toEqual([44n, true]);
  });

  it('restar 0 y hacer la «y» de un número consigo mismo dejan lo mismo', () => {
    for (let n = 0; n < 256; n += 1) {
      const { cf, of, sf, zf } = logica(BigInt(n), 1).banderas;
      expect(tras(n, 0)).toEqual({ cf: Number(cf), of: Number(of), sf: Number(sf), zf: Number(zf) });
    }
    // Y con cualquiera de los 256, `jg` contesta si es mayor que 0.
    const mayores = Array.from({ length: 256 }, (_, n) => salta('jg', conjuncion(n, n).banderas));
    expect(mayores).toEqual(Array.from({ length: 256 }, (_, n) => conSigno(n) > 0));
    expect([lee('40 84 ff'), lee('40 80 ff 00'), lee('40 80 ff 04')]).toEqual([
      'testb %dil, %dil',
      'cmpb $0, %dil',
      'cmpb $4, %dil',
    ]);
  });

  it('un `testb $1` dice si es par, y un 2, un 4 y un 8 preguntan por los tres bits siguientes', () => {
    expect(lee('40 f6 c7 01')).toBe('testb $1, %dil');
    for (let n = 0; n < 256; n += 1) expect(logica(BigInt(n & 1), 1).banderas.zf).toBe(n % 2 === 0);
    expect([2, 4, 8].map(Math.log2)).toEqual([1, 2, 3]);
  });

  it('un salto son dos bytes o seis, y la distancia se cuenta desde el siguiente', () => {
    // El 6 lleva de la 2 a la 8, y 200, de la 6 a la 206.
    expect([lee('7f 06'), lee('0f 8f c8 00 00 00')]).toEqual(['jg 0x8', 'jg 0xce']);
    const distancia = (cual: keyof typeof PROGRAMAS, desde: 'salta' | 'siguiente'): number =>
      PROGRAMAS[cual].destino - PROGRAMAS[cual][desde];
    expect([distancia('con-signo', 'salta'), distancia('con-signo', 'siguiente')]).toEqual([8, 6]);
    expect([distancia('arm', 'salta'), distancia('riscv', 'salta')]).toEqual([12, 8]);
    expect([distancia('con-mov', 'siguiente'), distancia('cuenta-atras', 'siguiente')]).toEqual([1, -6]);
  });

  it('lo que ocupa cada instrucción, y cuántas hay en cada programa', () => {
    const cuantos = (cual: keyof typeof PROGRAMAS): readonly number[] =>
      PROGRAMAS[cual].renglones.map(({ bytes }) => bytes.length).filter((largo) => largo > 0);
    expect(cuantos('con-signo')).toEqual([3, 2, 5, 1, 5, 1]);
    expect(cuantos('riscv')).toHaveLength(5);
    // `movl $0` son cinco bytes, y `xorl`, dos.
    expect([cuantos('con-mov')[1], cuantos('con-xor')[1]]).toEqual([5, 2]);
  });

  it('los números sueltos', () => {
    // Con dos iguales no salta ni «mayor» ni «menor».
    expect([salta('jg', tras(5, 5)), salta('jl', tras(5, 5))]).toEqual([false, false]);
    // A 255 se le quitan 4 y quedan 251, con SF izada.
    expect([resta('x86-64', 255, 4).resultado & 255, tras(255, 4).sf]).toEqual([251, 1]);
    expect([conSigno(0xc3), 0xc3, 'z'.codePointAt(0)]).toEqual([-61, 195, 122]);
    // El comparador que resta: 1 menos el `int` más bajo sale negativo.
    expect(1n - -2_147_483_648n).toBe(2_147_483_649n);
    expect(BigInt.asIntN(32, 2_147_483_649n)).toBeLessThan(0n);
    expect(BigInt.asUintN(64, -1n)).toBe(18_446_744_073_709_551_615n);
  });
});
