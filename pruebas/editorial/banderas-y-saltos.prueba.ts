import { describe, expect, it } from 'vitest';
import { PASOS } from '#contenido/laminas/lam-banderas-y-saltos/casos.ts';
import type { Estado } from '#contenido/laminas/lam-banderas-y-saltos/casos.ts';
import lamina from '#contenido/laminas/lam-banderas-y-saltos/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-banderas-y-saltos/montaje.ts';
import { PROGRAMAS } from '#contenido/laminas/lam-banderas-y-saltos/programas.ts';
import type { Programa } from '#contenido/laminas/lam-banderas-y-saltos/programas.ts';
import {
  deudas,
  PIDE,
  resta,
  salta,
  saltaEnRiscv,
  TRAS_XOR,
} from '#contenido/laminas/lam-banderas-y-saltos/saltos.ts';
import type { NombreDeSalto, Valores } from '#contenido/laminas/lam-banderas-y-saltos/saltos.ts';
import { decodificar } from '#dominio/instrumentos/ins-decodificador/decodificar.ts';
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
      const { banderas } = resta(programa.isa, estado.a, estado.b);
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
