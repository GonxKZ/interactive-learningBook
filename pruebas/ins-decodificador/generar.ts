/**
 * Pregunta a LLVM qué dicen miles de instrucciones y guarda la respuesta en `llvm.txt`, que es con lo
 * que se compara el decodificador del capítulo «El contrato entre software y hardware».
 *
 *   node pruebas/ins-decodificador/generar.ts
 *
 * Hay de dos clases: las que salen de compilar programas de verdad y las que se inventan con bits al
 * azar, que llegan a sitios a los que un compilador no va. Hace falta Clang y llvm-objdump.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import type { Isa } from '#dominio/instrumentos/ins-decodificador/tipos.ts';

const BASE = 0x100000n;
/** Para buscar fallos con más casos: `generar.ts 60000 /tmp/muchas.txt`. */
const [CUANTAS = '1500', ARCHIVO = 'pruebas/ins-decodificador/llvm.txt'] = process.argv.slice(2);
const HUECO = 32;
const OBJETIVO: Record<Isa, readonly string[]> = {
  'x86-64': ['--target=x86_64-linux-gnu'],
  aarch64: ['--target=aarch64-linux-gnu', '-march=armv8-a'],
  riscv64: ['--target=riscv64-linux-gnu', '-march=rv64gc'],
};

/** Con esto, los programas que usan coma flotante no compilan y se quedan fuera. */
const SIN_COMA_FLOTANTE: Record<Isa, readonly string[]> = {
  'x86-64': [...OBJETIVO['x86-64'], '-mgeneral-regs-only'],
  aarch64: [...OBJETIVO.aarch64, '-mgeneral-regs-only'],
  riscv64: ['--target=riscv64-linux-gnu', '-march=rv64imac', '-mabi=lp64'],
};

const carpeta = mkdtempSync(join(tmpdir(), 'decodificador-'));
const objeto = join(carpeta, 'a.o');

let azar: Azar = crearAzar(1980);
function entero(minimo: number, maximo: number): number {
  const tirada = tirarEntero(azar, minimo, maximo);
  azar = tirada.azar;
  return tirada.valor;
}
const uno = <T>(lista: readonly [T, ...T[]]): T => lista[entero(0, lista.length - 1)] ?? lista[0];
const octeto = (): number => entero(0, 255);

/** Una instrucción por hueco, con su dirección, sus bytes y lo que LLVM escribe de ella. */
interface Leida {
  readonly direccion: bigint;
  readonly bytes: string;
  readonly texto: string;
}

function desensamblar(): readonly Leida[] {
  const salida = execFileSync('llvm-objdump', ['-d', '--print-imm-hex=false', objeto], {
    encoding: 'utf8',
    maxBuffer: 2 ** 30,
  });
  return salida.split('\n').flatMap((linea) => {
    const partes = /^\s*([0-9a-f]+): ((?:[0-9a-f]{2,8} )+)\s*\t(.*)$/u.exec(linea);
    const [, direccion, bytes, texto] = partes ?? [];
    if (direccion === undefined || bytes === undefined || texto === undefined) return [];
    return [{ direccion: BigInt(`0x${direccion}`), bytes: bytes.trim(), texto }];
  });
}

/** Quita comentarios y etiquetas, y cuenta las direcciones como si la instrucción estuviera en BASE. */
function normalizar({ direccion, texto }: Leida): string | null {
  if (texto.includes('<unknown>')) return null;
  const limpio = texto
    .replace(/\s*(?:# |\/\/).*$/u, '')
    .replace(/\s*<[^>]*>\s*$/u, '')
    .replaceAll(/\s+/gu, ' ')
    .trim();
  const conDestino =
    /^(?:j\w*|call\w*|loop\w*|b(?:\.\w+|l|eqz?|nez?|gez|lez|ltz|gtz|ge|lt|geu|ltu)?|cbn?z|tbn?z|adrp?|jal|ldr|ldrsw) (?:.*, )?(0x[0-9a-f]+)$/u.exec(
      limpio,
    );
  const destino = conDestino?.[1];
  if (destino === undefined) return limpio;
  const origen = limpio.startsWith('adrp') ? direccion & ~0xfffn : direccion;
  const cambiada = BigInt.asUintN(64, BigInt(destino) - origen + BASE);
  return limpio.replace(destino, `0x${cambiada.toString(16)}`);
}

function preguntar(isa: Isa, secuencias: readonly (readonly number[])[]): readonly [string, string | null][] {
  const huecos = secuencias.map((bytes) => {
    if (isa === 'x86-64') {
      return `.byte ${[...bytes, ...Array.from({ length: HUECO - bytes.length }, () => 0x90)].join(',')}`;
    }
    const palabra = bytes.reduce((suma, valor, lugar) => suma + valor * 2 ** (8 * lugar), 0);
    if (isa === 'aarch64') return `.inst ${palabra}`;
    return bytes.length === 2 ? `.insn 2, ${palabra}\n.insn 2, 1` : `.insn 4, ${palabra}`;
  });
  const fuente = join(carpeta, 'a.s');
  writeFileSync(fuente, `${huecos.join('\n')}\n`);
  execFileSync('clang', [...OBJETIVO[isa], '-c', fuente, '-o', objeto]);
  const paso = isa === 'x86-64' ? HUECO : 4;
  const porDireccion = new Map(desensamblar().map((leida) => [Number(leida.direccion), leida]));
  return secuencias.flatMap((bytes, lugar) => {
    const leida = porDireccion.get(lugar * paso);
    if (leida === undefined) return [];
    const texto = normalizar(leida);
    const leidos = isa === 'x86-64' ? leida.bytes.split(' ').length : bytes.length;
    const hexadecimal = bytes.map((valor) => valor.toString(16).padStart(2, '0'));
    return [[(texto === null ? hexadecimal : hexadecimal.slice(0, leidos)).join(''), texto]];
  });
}

/** Las instrucciones distintas que salen al compilar los programas de los ejemplos. */
function deProgramas(isa: Isa, maximo: number): readonly (readonly number[])[] {
  const vistas = new Set<string>();
  const raiz = 'ejemplos';
  const fuentes = readdirSync(raiz, { recursive: true, encoding: 'utf8' })
    .filter((ruta) => ruta.endsWith('.c'))
    .sort();
  for (const ruta of [...fuentes.map((nombre) => join(raiz, nombre)), 'pruebas/ins-decodificador/corpus.c']) {
    for (const nivel of ['-O0', '-O2']) {
      try {
        execFileSync(
          'clang',
          [
            ...SIN_COMA_FLOTANTE[isa],
            '-std=gnu23',
            '-w',
            nivel,
            '-fno-vectorize',
            '-fno-slp-vectorize',
            '-isystem',
            '/usr/include/x86_64-linux-gnu',
            '-c',
            ruta,
            '-o',
            objeto,
          ],
          { stdio: 'ignore' },
        );
      } catch {
        continue; // Programas que solo valen para otra máquina.
      }
      for (const { bytes } of desensamblar()) {
        const juntos = bytes.replaceAll(' ', '');
        // En Arm y RISC-V, objdump escribe la palabra entera: hay que darle la vuelta.
        const pares = juntos.match(/../gu) ?? [];
        vistas.add((isa === 'x86-64' || bytes.includes(' ') ? pares : pares.toReversed()).join(''));
      }
    }
  }
  const todas = [...vistas].sort();
  const paso = Math.max(1, Math.floor(todas.length / maximo));
  return todas
    .filter((_, lugar) => lugar % paso === 0)
    .map((texto) => (texto.match(/../gu) ?? []).map((par) => Number.parseInt(par, 16)));
}

function inventadaX86(): readonly number[] {
  const prefijos = uno<readonly number[]>([
    [],
    [],
    [],
    [0x66],
    [entero(0x40, 0x4f)],
    [entero(0x48, 0x4f)],
    [0x66, entero(0x40, 0x4f)],
    [0x64],
    [0xf3],
  ]);
  const codigo = entero(0, 3) === 0 ? [0x0f, octeto()] : [octeto()];
  return [...prefijos, ...codigo, ...Array.from({ length: 12 }, octeto)].slice(0, 15);
}
function inventadaAarch64(): readonly number[] {
  // Los bits 28 a 25 dicen la familia: enteros, saltos, memoria y registros. Quedan fuera las vectoriales.
  const familia = uno([0b1000, 0b1001, 0b1010, 0b1011, 0b0100, 0b1100, 0b0101, 0b1101]);
  const alto = (entero(0, 7) << 5) | (familia << 1) | entero(0, 1);
  return [octeto(), octeto(), uno([octeto(), octeto() & 0x1f, octeto() & 0xdf]), alto];
}
function inventadaRiscv(): readonly number[] {
  if (entero(0, 2) === 0) return [(octeto() & 0xfc) | entero(0, 2), octeto()];
  const codigo = uno([0x37, 0x17, 0x6f, 0x67, 0x63, 0x03, 0x23, 0x13, 0x33, 0x1b, 0x3b, 0x73, 0x2f, 0x0f]);
  const primero = codigo | (entero(0, 1) << 7);
  return [primero, octeto(), octeto(), uno([octeto(), 0, 0x20, 0x02, 0x40])];
}

const inventar: Record<Isa, () => readonly number[]> = {
  'x86-64': inventadaX86,
  aarch64: inventadaAarch64,
  riscv64: inventadaRiscv,
};
const lineas = (['x86-64', 'aarch64', 'riscv64'] as const).flatMap((isa) => {
  const programas = preguntar(isa, deProgramas(isa, 800));
  const inventadas = preguntar(isa, Array.from({ length: Number(CUANTAS) }, inventar[isa]));
  process.stdout.write(`${isa}: ${programas.length} de programas y ${inventadas.length} inventadas\n`);
  const escribir = (origen: string, casos: typeof programas): readonly string[] =>
    casos.map(([bytes, texto]) => `${isa} ${origen} ${bytes} ${texto ?? '?'}`);
  return [...escribir('programa', programas), ...escribir('inventada', inventadas)];
});
writeFileSync(ARCHIVO, `${[...new Set(lineas)].join('\n')}\n`);
rmSync(carpeta, { recursive: true });
