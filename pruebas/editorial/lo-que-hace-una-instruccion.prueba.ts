import { describe, expect, it } from 'vitest';
import {
  bytesDeLaLista,
  escrito,
  leida,
  LISTA,
  loQueHace,
} from '#contenido/laminas/lam-anatomia-de-una-instruccion/que-hace.ts';
import type { Hecho, Situacion } from '#contenido/laminas/lam-anatomia-de-una-instruccion/que-hace.ts';
import type { Isa } from '#dominio/instrumentos/ins-decodificador/tipos.ts';

/** Los bytes de una instrucción de x86-64, en el orden de la memoria. */
const enBytes = (texto: string): readonly number[] =>
  texto.split(' ').map((byte) => Number.parseInt(byte, 16));
/** Los de una palabra, con el de menos peso delante, que es como están en la memoria. */
const palabra = (cifras: string): readonly number[] =>
  (cifras.match(/../gu) ?? []).toReversed().map((byte) => Number.parseInt(byte, 16));

type Registros = readonly (readonly [string, bigint] | null)[];
const con = (registros: Registros, lista: readonly bigint[] = [5n, 7n, 9n, 4n]): Situacion => ({
  registros: registros.map((uno) => (uno === null ? null : { nombre: uno[0], vale: uno[1] })),
  lista,
});
const DE_X86 = con([
  ['rdi', 1000n],
  ['rcx', 2n],
  ['rax', 12n],
]);
const DE_ARM = con([['x0', 1016n], null, ['x9', 0n]]);
const DE_RISCV = con([['a0', 1016n], null, ['a3', 0n]]);

const en = ({ despues }: Hecho, nombre: string): bigint | undefined =>
  despues.registros.find((uno) => uno?.nombre === nombre)?.vale;
const direccion = ({ direccion: suya }: Hecho): string =>
  suya === null ? '' : `${suya.sumandos.join(' ')} = ${suya.da}`;

describe('lo que hace la de x86-64', () => {
  const hace = (texto: string, antes = DE_X86): Hecho => loQueHace('x86-64', enBytes(texto), antes);

  it('suma a rax los ocho bytes que hay en 1000 + 2 × 8', () => {
    const hecho = hace('48 03 04 cf');
    expect(direccion(hecho)).toBe('1000 + 2 × 8 = 1016');
    expect(hecho.acceso).toEqual({ desde: 1016, cuantos: 8, escribe: false });
    expect(hecho.dato).toBe(9n);
    expect(en(hecho, 'rax')).toBe(21n);
    expect(hecho.cuentas).toEqual({ rax: '12 + 9' });
    expect(hecho.despues.lista).toEqual(DE_X86.lista);
  });

  it.each([
    ['48 2b 04 cf', 3n, '12 − 9'],
    ['48 8b 04 cf', 9n, ''],
    ['48 8d 04 cf', 1016n, ''],
  ])('con otro código, %s deja en rax un %i', (bytes, queda, cuenta) => {
    const hecho = hace(bytes);
    expect(en(hecho, 'rax')).toBe(queda);
    expect(hecho.cuentas).toEqual({ rax: cuenta });
  });
  it('leaq da la dirección sin tocar la memoria', () => {
    const hecho = hace('48 8d 04 cf');
    expect(hecho.acceso).toBeNull();
    expect(hecho.dato).toBe(1016n);
  });
  it('con un 01, la suma se queda en la memoria', () => {
    const hecho = hace('48 01 04 cf');
    expect(hecho.despues.lista).toEqual([5n, 7n, 21n, 4n]);
    expect(en(hecho, 'rax')).toBe(12n);
    expect(hecho.acceso).toEqual({ desde: 1016, cuantos: 8, escribe: true });
    expect(hecho.cuentas).toEqual({ 'v[2]': '9 + 12' });
  });
  it('entre dos registros no hay dirección ni acceso', () => {
    const hecho = hace('48 03 c1');
    expect(hecho).toMatchObject({ direccion: null, acceso: null, dato: 2n });
    expect(en(hecho, 'rax')).toBe(14n);
  });
  it('si la dirección es un 2, no se puede leer', () => {
    const hecho = hace('48 03 01');
    expect(direccion(hecho)).toBe('2 = 2');
    expect(hecho.noSePuede).toMatch(/0x2, donde no hay nada/u);
    expect(hecho.despues).toEqual(DE_X86);
    expect(hecho).toMatchObject({ acceso: null, dato: null, cuentas: {} });
  });
  it.each([
    ['48 03 44 cf 08', '1000 + 2 × 8 + 8 = 1024', 16n],
    ['48 03 84 cf 08 00 00 00', '1000 + 2 × 8 + 8 = 1024', 16n],
    ['48 03 04 8f', '1000 + 2 × 4 = 1008', 19n],
    ['48 03 04 4f', '1000 + 2 × 2 = 1004', 12n + 7n * 2n ** 32n],
  ])('%s lee en %s', (bytes, cuenta, queda) => {
    const hecho = hace(bytes);
    expect(direccion(hecho)).toBe(cuenta);
    expect(en(hecho, 'rax')).toBe(queda);
  });

  const GRANDE = con(
    [
      ['rdi', 1000n],
      ['rcx', 2n],
      ['rax', 12n],
    ],
    [5n, 7n, 2n ** 32n + 9n, 4n],
  );
  it('sin W se leen cuatro bytes, y la mitad de arriba de rax queda a cero', () => {
    expect(en(hace('48 03 04 cf', GRANDE), 'rax')).toBe(2n ** 32n + 21n);
    for (const bytes of ['40 03 04 cf', '03 04 cf']) {
      const hecho = hace(bytes, GRANDE);
      expect(hecho.acceso).toEqual({ desde: 1016, cuantos: 4, escribe: false });
      expect(hecho.dato).toBe(9n);
      expect(en(hecho, 'rax')).toBe(21n);
    }
    const llena = con([
      ['rdi', 1000n],
      ['rcx', 2n],
      ['rax', 2n ** 32n + 12n],
    ]);
    expect(en(hace('40 03 04 cf', llena), 'rax')).toBe(21n);
  });
  it('dos bytes más tarde es una resta de 49 en un solo byte', () => {
    const hecho = hace('04 cf');
    expect(en(hecho, 'rax')).toBe(219n);
    expect(hecho.cuentas).toEqual({ rax: '12 − 49' });
    expect(12 - 49 + 256).toBe(219);
  });
  it.each([
    ['48 03 07', 'rdi'],
    ['48 03 04 24', 'rsp'],
    ['48 03 45 00', 'rbp'],
  ])('%s parte de %s y suma lo mismo', (bytes, puntero) => {
    const hecho = hace(bytes, con([[puntero, 1016n], null, ['rax', 12n]]));
    expect(direccion(hecho)).toBe('1016 = 1016');
    expect(en(hecho, 'rax')).toBe(21n);
  });
  it('la misma instrucción, con la i de 0 a 3, suma la lista entera', () => {
    let ahora = con([
      ['rdi', 1000n],
      ['rcx', 0n],
      ['rax', 0n],
    ]);
    let sumas: readonly (bigint | undefined)[] = [];
    for (const i of [0n, 1n, 2n, 3n]) {
      const suma = ahora.registros[2] ?? null;
      const hecho = hace('48 03 04 cf', {
        ...ahora,
        registros: [ahora.registros[0] ?? null, { nombre: 'rcx', vale: i }, suma],
      });
      ahora = hecho.despues;
      sumas = [...sumas, en(hecho, 'rax')];
    }
    expect(sumas).toEqual([5n, 12n, 21n, 25n]);
  });
  it('en la vuelta de más se lee detrás de la lista, y lo que llega no se sabe', () => {
    const hecho = hace(
      '48 03 04 cf',
      con([
        ['rdi', 1000n],
        ['rcx', 4n],
        ['rax', 25n],
      ]),
    );
    expect(direccion(hecho)).toBe('1000 + 4 × 8 = 1032');
    expect(hecho.acceso).toEqual({ desde: 1032, cuantos: 8, escribe: false });
    expect(hecho).toMatchObject({ dato: null, cuentas: {}, noSePuede: null });
    expect(en(hecho, 'rax')).toBe(25n);
  });
});

/** Lo que hay que hacer según el texto que escribe el decodificador, que está comprobado con LLVM. */
function segunElTexto(isa: Exclude<Isa, 'x86-64'>, texto: string) {
  const arm =
    /^(?<que>ld|st)u?r(?<corto>[bh]?) (?<ancho>[wx])(?<dato>\d+), \[(?<puntero>x\d+)(?:, #(?<dentro>-?\d+))?\](?<antes>!)?(?:, #(?<fuera>-?\d+))?$/u.exec(
      texto,
    )?.groups;
  const riscv = /^(?<que>[ls])(?<ancho>[wd]) (?<dato>\w+), (?<dentro>-?\d+)\((?<puntero>\w+)\)$/u.exec(
    texto,
  )?.groups;
  if (isa === 'aarch64' && arm !== undefined) {
    const [dentro, fuera] = [Number(arm['dentro'] ?? 0), Number(arm['fuera'] ?? 0)];
    return {
      puntero: arm['puntero'] ?? '',
      dato: `x${arm['dato'] ?? ''}`,
      escribe: arm['que'] === 'st',
      cuantos: { b: 1, h: 2 }[arm['corto'] ?? ''] ?? (arm['ancho'] === 'x' ? 8 : 4),
      dentro,
      mueve: arm['antes'] === undefined ? fuera : dentro,
    };
  }
  if (isa === 'riscv64' && riscv !== undefined)
    return {
      puntero: riscv['puntero'] ?? '',
      dato: riscv['dato'] ?? '',
      escribe: riscv['que'] === 's',
      cuantos: riscv['ancho'] === 'd' ? 8 : 4,
      dentro: Number(riscv['dentro']),
      mueve: 0,
    };
  throw new Error(`No se entiende «${texto}»`);
}

describe('lo que hacen las otras dos', () => {
  const DE_ARM_TODAS = [
    'f8408409',
    'b8408409',
    '78408409',
    '38408409',
    'f8008409',
    'f8408c09',
    'f8408009',
    'f85f8409',
    'f84ff409',
    'f8500409',
  ];
  const DE_RISCV_TODAS = [
    '6114',
    '6514',
    '6914',
    '6134',
    '7d74',
    '4114',
    'e114',
    '00053683',
    '10053683',
    '00d53023',
  ];

  it.each([
    ...DE_ARM_TODAS.map((cifras) => ['aarch64', cifras] as const),
    ...DE_RISCV_TODAS.map((cifras) => ['riscv64', cifras] as const),
  ])('en %s, %s hace lo que dice su texto', (isa, cifras) => {
    const bytes = palabra(cifras);
    const { texto } = leida(isa, bytes);
    const dice = segunElTexto(isa, texto);
    const lista = [5n, 7n, 0x1_0000_0000_0001_0203n % 2n ** 64n, 4n];
    const antes = con([[dice.puntero, 1008n], null, [dice.dato, 0x1122_3344_5566_7788n]], lista);
    const hecho = loQueHace(isa, bytes, antes);
    const memoria = bytesDeLaLista(lista);
    const desde = 1008 + dice.dentro;
    expect(hecho.direccion?.da).toBe(BigInt(desde));
    if (desde - LISTA + dice.cuantos > memoria.length) {
      expect(hecho).toMatchObject({ acceso: null, dato: null, despues: antes });
      return;
    }
    expect(hecho.acceso).toEqual({ desde, cuantos: dice.cuantos, escribe: dice.escribe });
    expect(en(hecho, dice.puntero)).toBe(BigInt(1008 + dice.mueve));
    const enSuSitio = memoria.slice(desde - LISTA, desde - LISTA + dice.cuantos);
    const despues = bytesDeLaLista(hecho.despues.lista);
    if (dice.escribe) {
      const delRegistro = [0x88, 0x77, 0x66, 0x55, 0x44, 0x33, 0x22, 0x11].slice(0, dice.cuantos);
      expect(despues).toEqual(memoria.toSpliced(desde - LISTA, dice.cuantos, ...delRegistro));
      expect(en(hecho, dice.dato)).toBe(0x1122_3344_5566_7788n);
    } else {
      const leido = enSuSitio.reduce((suma, byte, lugar) => suma + byte * 256 ** lugar, 0);
      expect(Number(en(hecho, dice.dato))).toBe(leido);
      expect(despues).toEqual(memoria);
    }
  });

  it('la carga de AArch64 lee en x0 y después lo mueve', () => {
    const hecho = loQueHace('aarch64', palabra('f8408409'), DE_ARM);
    expect([en(hecho, 'x9'), en(hecho, 'x0')]).toEqual([9n, 1024n]);
    expect(hecho.cuentas).toEqual({ x9: '', x0: '1016 + 8' });
  });
  it('las cuatro medidas de AArch64 leen 8, 4, 2 y 1 bytes del mismo número', () => {
    const antes = con([['x0', 1016n], null, ['x9', 0n]], [5n, 7n, 66_051n, 4n]);
    expect(
      ['f8408409', 'b8408409', '78408409', '38408409'].map((cifras) =>
        en(loQueHace('aarch64', palabra(cifras), antes), 'x9'),
      ),
    ).toEqual([66_051n, 66_051n, 515n, 3n]);
  });
  it('la de RISC-V deja quieto el puntero', () => {
    const hecho = loQueHace('riscv64', palabra('6114'), DE_RISCV);
    expect([en(hecho, 'a3'), en(hecho, 'a0')]).toEqual([9n, 1016n]);
  });
  it('lw rellena con el signo lo que no ha leído', () => {
    const antes = con([['a0', 1016n], null, ['a3', 0n]], [5n, 7n, 0xffff_ffffn, 4n]);
    expect(en(loQueHace('riscv64', palabra('4114'), antes), 'a3')).toBe(2n ** 64n - 1n);
  });
  it.each(['f9400409', '8b09014a', 'b8808409'])('la %s de AArch64 no la cuenta', (cifras) => {
    expect(() => loQueHace('aarch64', palabra(cifras), DE_ARM)).toThrow('no cuenta');
  });
  it.each(['00052683', '4501'])('la %s de RISC-V tampoco', (cifras) => {
    expect(() => loQueHace('riscv64', palabra(cifras), DE_RISCV)).toThrow('no cuenta');
  });
});

it('los números largos van de tres en tres, y el menos es el de verdad', () => {
  expect([1016, 66_051, -256, 4_294_967_317].map(escrito)).toEqual([
    '1016',
    '66\u202F051',
    '−256',
    '4\u202F294\u202F967\u202F317',
  ]);
});
