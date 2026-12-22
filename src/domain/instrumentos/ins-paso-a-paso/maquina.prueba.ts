import { describe, expect, it } from 'vitest';
import { registro64 } from '../ins-decodificador/x86-nombres.ts';
import { ejecutar, encender, valorDe } from './maquina.ts';
import type { Cambio, Final, Maquina, Senal, Zona } from './maquina.ts';
import { BASE_DEL_CODIGO, prepararPrograma, zonaDeCodigo } from './programa.ts';
import { relatar } from './relato.ts';

/** Ocho números de ocho bytes, del 0 al 7, en una zona que no se puede ejecutar. */
const DATOS = 0x40_4000;
const datos: Zona = {
  id: 'datos',
  nombre: 'Los datos',
  base: DATOS,
  bytes: Array.from({ length: 64 }, (_, lugar) => (lugar % 8 === 0 ? lugar / 8 : 0)),
  escribir: true,
  ejecutar: false,
};
const FINAL = BigInt(DATOS + 64);
const IMPOSIBLE = 0x8000_0000_0000_0000n;

interface Pedido {
  readonly registros?: Readonly<Record<string, bigint>>;
  readonly entrada?: readonly number[];
}
const preparar = (texto: string, { registros = {}, entrada = [] }: Pedido = {}): Maquina => {
  const programa = prepararPrograma(texto);
  expect(programa.errores).toEqual([]);
  return encender(
    [zonaDeCodigo(programa), datos],
    BASE_DEL_CODIGO,
    new Map(Object.entries({ rsp: BigInt(DATOS + 32), ...registros })),
    entrada,
  );
};
/** Ejecuta tantas instrucciones como se diga, o las que haya hasta pararse. */
const correr = (maquina: Maquina, pasos: number): Maquina =>
  pasos === 0 || maquina.final !== null ? maquina : correr(ejecutar(maquina).maquina, pasos - 1);
const una = (texto: string, pedido?: Pedido): Maquina => correr(preparar(texto, pedido), 1);
const cambiosDe = (texto: string, pedido?: Pedido): readonly Cambio[] =>
  ejecutar(preparar(texto, pedido)).cambios;
const registro = (maquina: Maquina, nombre: string): bigint =>
  valorDe(maquina, Array.from({ length: 16 }, (_, numero) => registro64(numero)).indexOf(nombre));
const muerte = (senal: Senal, motivo: string): Final => ({ tipo: 'muere', senal, motivo });

describe('los accesos a la memoria', () => {
  it('el primer byte que hay detrás de una zona ya no es suyo', () => {
    expect(una('movb (%rdi), %al', { registros: { rdi: FINAL - 1n } }).final).toBeNull();
    expect(una('movb (%rdi), %al', { registros: { rdi: FINAL } }).final).toEqual(
      muerte('SIGSEGV', 'Ha intentado leer en 0x404040, donde no hay nada'),
    );
  });
  it('un acceso que empieza dentro y acaba fuera falla por el byte que está fuera', () => {
    expect(una('movq (%rdi), %rax', { registros: { rdi: FINAL - 4n } }).final).toEqual(
      muerte('SIGSEGV', 'Ha intentado leer en 0x404043, donde no hay nada'),
    );
  });
  it('en el código no se puede escribir', () => {
    expect(una('movb $1, (%rdi)', { registros: { rdi: BigInt(BASE_DEL_CODIGO) } }).final).toEqual(
      muerte('SIGSEGV', 'Ha intentado escribir en 0x401000, y ahí solo se puede leer'),
    );
  });
  it.each([
    ['pushq %rax', 'SIGBUS', 'Ha intentado escribir en 0x7ffffffffffffff8'],
    ['popq %rax', 'SIGBUS', 'Ha intentado leer en 0x8000000000000000'],
    ['movq (%rsp), %rax', 'SIGBUS', 'Ha intentado leer en 0x8000000000000000'],
    ['movq %rax, (%rsp)', 'SIGBUS', 'Ha intentado escribir en 0x8000000000000000'],
    ['movq (%rbp), %rax', 'SIGBUS', 'Ha intentado leer en 0x8000000000000000'],
    ['movq %fs:(%rsp), %rax', 'SIGSEGV', 'Ha intentado leer en 0x8000000000000000'],
    ['movq (%rdi), %rax', 'SIGSEGV', 'Ha intentado leer en 0x8000000000000000'],
    ['movq %rax, (%rdi)', 'SIGSEGV', 'Ha intentado escribir en 0x8000000000000000'],
  ] as const)('con una dirección que no puede existir, `%s` acaba en %s', (texto, senal, motivo) => {
    const registros = { rsp: IMPOSIBLE, rbp: IMPOSIBLE, rdi: IMPOSIBLE };
    expect(una(texto, { registros }).final).toEqual(
      muerte(
        senal,
        `${motivo}, ${senal === 'SIGBUS' ? 'una dirección que no puede existir' : 'donde no hay nada'}`,
      ),
    );
  });
  it('por la pila, basta con que el último byte no pueda existir', () => {
    expect(una('movq (%rsp), %rax', { registros: { rsp: 0x7fff_ffff_fffcn } }).final).toMatchObject({
      senal: 'SIGBUS',
    });
  });
  it('un cambio dice lo que había y lo que queda', () => {
    expect(cambiosDe('movw $0x1234, 8(%rdi)', { registros: { rdi: BigInt(DATOS) } })).toEqual([
      { tipo: 'memoria', direccion: '0000000000404008', antes: [1, 0], ahora: [0x34, 0x12] },
    ]);
  });
});

describe('buscar la instrucción', () => {
  it.each([
    ['jmp *%rdi', 0x1000n, 'Ha ido a buscar una instrucción a 0x1000, donde no hay nada'],
    [
      'jmp *%rdi',
      BigInt(DATOS),
      'Ha ido a buscar una instrucción a 0x404000, y esa zona de la memoria no se puede ejecutar',
    ],
  ])('tras `%s` a %s, muere al buscar', (texto, rdi, motivo) => {
    expect(correr(preparar(texto, { registros: { rdi } }), 2).final).toEqual(muerte('SIGSEGV', motivo));
  });
  it('se para donde los bytes no son una instrucción o están a medias', () => {
    const motivo = 'Los bytes que hay en 0x401000 no son ninguna instrucción de las que conoce esta máquina';
    expect(una('.byte 0x06, 0x90').final).toEqual({ tipo: 'no-sabe', motivo });
    expect(una('.byte 0x48, 0x89').final).toEqual({ tipo: 'no-sabe', motivo });
  });
  it('dice cuál es la que sabe leer y no sabe ejecutar', () => {
    // 0f c8 es `bswap %eax`.
    expect(una('.byte 0x0f, 0xc8').final).toEqual({
      tipo: 'no-sabe',
      motivo: 'Esta máquina no sabe ejecutar bswap',
    });
  });
  it('una máquina parada se queda como está', () => {
    const parada = una('ud2');
    expect(ejecutar(parada)).toEqual({ maquina: parada, instruccion: null, cambios: [] });
  });
});

describe('las instrucciones que matan al programa', () => {
  it.each([
    ['hlt', 'SIGSEGV', 'Solo el sistema operativo puede parar el procesador con hlt'],
    ['ud2', 'SIGILL', 'Ha llegado a ud2, que no es ninguna instrucción, a propósito'],
    ['.byte 0xcc', 'SIGTRAP', 'Ha llegado a int3, que avisa a un depurador, y no hay ninguno mirando'],
    ['divq %rcx', 'SIGFPE', 'Ha intentado dividir entre cero'],
  ] as const)('`%s` acaba en %s', (texto, senal, motivo) => {
    expect(una(texto).final).toEqual(muerte(senal, motivo));
  });
  it('un cociente que no cabe también', () => {
    expect(una('divq %rcx', { registros: { rdx: 2n, rcx: 2n } }).final).toEqual(
      muerte('SIGFPE', 'El cociente no cabe en el registro'),
    );
  });
});

describe('algunas instrucciones', () => {
  it('xchg cambia los dos', () => {
    const maquina = una('.byte 0x48, 0x87, 0xf7', { registros: { rdi: 5n, rsi: 9n } });
    expect([registro(maquina, 'rdi'), registro(maquina, 'rsi')]).toEqual([9n, 5n]);
  });
  it('`ret` con un número quita además esos bytes de la pila', () => {
    const maquina = una('.byte 0xc2, 16, 0', { registros: { rsp: BigInt(DATOS) } });
    expect(registro(maquina, 'rsp')).toBe(BigInt(DATOS + 24));
  });
  it.each([
    ['cltq', 0x8000_0000n, 0xffff_ffff_8000_0000n],
    ['cwtl', 0x8000n, 0xffff_8000n],
    ['cwtl', 0x80n, 0x80n],
    // 66 98 es `cbtw`.
    ['.byte 0x66, 0x98', 0x80n, 0xff80n],
  ])('`%s` copia el signo de %s hacia arriba', (texto, rax, esperado) => {
    expect(registro(una(texto, { registros: { rax } }), 'rax')).toBe(esperado);
  });
  it.each([
    [0n, 0n],
    [1n, 0n],
    [IMPOSIBLE, 0xffff_ffff_ffff_ffffn],
  ])('`cqto` con %s llena `rdx` de su signo', (rax, esperado) => {
    expect(registro(una('cqto', { registros: { rax, rdx: 7n } }), 'rdx')).toBe(esperado);
  });
  it('las banderas solo aparecen entre los cambios si han cambiado', () => {
    const tipos = (texto: string): readonly string[] => cambiosDe(texto).map(({ tipo }) => tipo);
    expect(tipos('cmpq %rax, %rax')).toEqual(['banderas']);
    expect(tipos('movq $1, %rax')).toEqual(['registro']);
  });
});

describe('las peticiones al sistema operativo', () => {
  const texto = [104, 111, 108, 97];
  const pedir = (
    [rax, rdi, rsi, rdx]: readonly [number, number, number, number],
    entrada: readonly number[] = texto,
  ): Maquina =>
    una('syscall', {
      registros: { rax: BigInt(rax), rdi: BigInt(rdi), rsi: BigInt(rsi), rdx: BigInt(rdx) },
      entrada,
    });
  const respuesta = (maquina: Maquina): bigint => BigInt.asIntN(64, registro(maquina, 'rax'));

  it('`write` escribe por la pantalla lo que hay en la memoria', () => {
    const maquina = pedir([1, 1, DATOS + 8, 9]);
    expect(maquina.salida).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 2]);
    expect(respuesta(maquina)).toBe(9n);
    expect(pedir([1, 2, DATOS + 8, 1]).salida).toEqual([1]);
  });
  it('`write` añade a lo que ya había', () => {
    const registros = { rax: 1n, rdi: 1n, rsi: BigInt(DATOS + 8), rdx: 1n };
    const maquina = correr(preparar('syscall\nmovl $1, %eax\nsyscall', { registros }), 3);
    expect(maquina.salida).toEqual([1, 1]);
  });
  it('`write` se queda en el final de la zona', () => {
    const maquina = pedir([1, 1, DATOS + 60, 100]);
    expect(respuesta(maquina)).toBe(4n);
    expect(maquina.salida).toHaveLength(4);
  });
  it('`read` deja en la memoria lo que llega, y sigue por donde iba', () => {
    const registros = { rax: 0n, rdi: 0n, rsi: BigInt(DATOS), rdx: 3n };
    const primera = preparar('syscall\nmovl $0, %eax\nsyscall\nmovl $0, %eax\nsyscall', {
      registros,
      entrada: texto,
    });
    const leido = (maquina: Maquina): readonly number[] | undefined => maquina.zonas[1]?.bytes.slice(0, 4);
    const una = correr(primera, 1);
    expect([respuesta(una), una.leidos, leido(una)]).toEqual([3n, 3, [104, 111, 108, 0]]);
    const dos = correr(primera, 3);
    expect([respuesta(dos), dos.leidos, leido(dos)]).toEqual([1n, 4, [97, 111, 108, 0]]);
    const tres = correr(primera, 5);
    expect([respuesta(tres), tres.leidos, leido(tres)]).toEqual([0n, 4, [97, 111, 108, 0]]);
  });
  it('cuando no queda nada por leer, la memoria no cambia', () => {
    const { cambios } = ejecutar(
      preparar('syscall', { registros: { rsi: BigInt(DATOS), rdx: 4n }, entrada: [] }),
    );
    expect(cambios.map(({ tipo }) => tipo)).toEqual(['entrada', 'registro', 'registro']);
  });
  it.each([
    ['una petición que no conoce', [39, 0, DATOS, 1], -38n],
    ['`read` de la pantalla', [0, 1, DATOS, 1], -9n],
    ['`write` en la entrada', [1, 0, DATOS, 1], -9n],
    ['`write` en un archivo sin abrir', [1, 3, DATOS, 1], -9n],
    ['`write` desde donde no hay nada', [1, 1, 0x1000, 1], -14n],
    ['`read` a donde no hay nada', [0, 0, 0x1000, 1], -14n],
    ['`read` a donde no se puede escribir', [0, 0, BASE_DEL_CODIGO, 1], -14n],
    ['`write` de nada', [1, 1, 0x1000, 0], 0n],
    ['`write` desde el código', [1, 1, BASE_DEL_CODIGO, 2], 2n],
  ] as const)('a %s responde lo mismo que Linux', (_caso, peticion, esperado) => {
    expect(respuesta(pedir(peticion))).toBe(esperado);
  });
  it('al volver, `rcx` dice por dónde seguía y `r11` guarda las banderas', () => {
    const maquina = correr(preparar('cmpq %rax, %rax\nsyscall', { registros: { rax: 39n } }), 2);
    expect(registro(maquina, 'rcx')).toBe(BigInt(BASE_DEL_CODIGO + 5));
    expect(registro(maquina, 'r11')).toBe(0x246n);
  });
});

describe('contar lo que ha pasado', () => {
  const contar = (texto: string, pedido?: Pedido): string => {
    const programa = prepararPrograma(texto);
    const [primera] = programa.lineas;
    const siguiente = BigInt(BASE_DEL_CODIGO + (primera?.bytes.length ?? 0));
    return relatar(ejecutar(preparar(texto, pedido)), programa, siguiente);
  };
  it.each([
    [1_048_575n, 'a 1048575.'],
    [1_048_576n, 'a 0x100000.'],
    [-1_048_575n, 'a −1048575.'],
    [-1_048_576n, 'a 0xfffffffffff00000.'],
  ])('%s se lee en decimal si es pequeño y en hexadecimal si no', (rdi, final) => {
    expect(contar('movq %rdi, %rax', { registros: { rdi: BigInt.asUintN(64, rdi) } })).toContain(
      `\`rax\` pasa de 0 ${final}`,
    );
  });
  it('junta las banderas que cambian, y no nombra las demás', () => {
    expect(contar('cmpq %rdi, %rsi', { registros: { rdi: 1n, rsi: 0n } })).toMatch(
      /Ahora SF vale 1 y CF vale 1\.$/u,
    );
    expect(contar('cmpq %rax, %rax')).toMatch(/Ahora ZF vale 1\.$/u);
    // 0x7fff…ff menos −1 se sale por arriba y además pide prestado.
    expect(
      contar('cmpq %rdi, %rsi', { registros: { rdi: 0xffff_ffff_ffff_ffffn, rsi: IMPOSIBLE - 1n } }),
    ).toMatch(/Ahora SF vale 1, CF vale 1 y OF vale 1\.$/u);
  });
  it('si solo cambia una bandera que el capítulo no cuenta, no dice nada', () => {
    // `incq` de 2 deja 3, que tiene dos unos: cambia PF y ninguna de las cuatro.
    expect(contar('incq %rax', { registros: { rax: 2n } })).toMatch(/`rax` pasa de 2 a 3\.$/u);
  });
  it('dice qué queda en la memoria', () => {
    const registros = { rdi: BigInt(DATOS), rax: 0x0102n };
    expect(contar('movq %rax, (%rdi)', { registros })).toMatch(/En 0x404000 queda 258\.$/u);
    expect(
      contar('syscall', {
        registros: { rsi: BigInt(DATOS), rdx: 9n },
        entrada: Array.from({ length: 9 }, () => 65),
      }),
    ).toContain('Escribe 9 bytes a partir de 0x404000. Llegan 9 bytes de la entrada.');
  });
  it.each([
    ['f: call f', 'Entra en `f`.'],
    ['f: jmp f', 'Salta a `f`.'],
    ['f: jne f', 'Salta a `f`.'],
    ['f: je f', 'La condición no se cumple y sigue por la línea de abajo.'],
    ['ret', 'Vuelve a 0x4.'],
    ['ud2', 'a propósito. El sistema operativo lo mata con `SIGILL`.'],
    ['.byte 0x06', 'de las que conoce esta máquina. La simulación se para aquí.'],
  ])('de `%s` dice «%s»', (texto, esperado) => {
    expect(contar(texto)).toContain(esperado);
  });
  it.each([
    [0, 0, 'No queda nada por leer.'],
    [0, 1, 'Llega 1 byte de la entrada.'],
    [0, 2, 'Llegan 2 bytes de la entrada.'],
    [1, 1, 'Sale 1 byte por la pantalla.'],
    [1, 2, 'Salen 2 bytes por la pantalla.'],
  ])('en la petición %s con %s bytes dice «%s»', (peticion, cuantos, esperado) => {
    const registros = {
      rax: BigInt(peticion),
      rdi: BigInt(peticion),
      rsi: BigInt(DATOS),
      rdx: BigInt(Math.max(cuantos, 1)),
    };
    expect(contar('syscall', { registros, entrada: Array.from({ length: cuantos }, () => 65) })).toContain(
      esperado,
    );
  });
});
