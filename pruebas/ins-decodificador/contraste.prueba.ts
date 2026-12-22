import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodificar } from '#dominio/instrumentos/ins-decodificador/decodificar.ts';
import type { Isa } from '#dominio/instrumentos/ins-decodificador/tipos.ts';

/** Lo que LLVM ha dicho de miles de instrucciones. Se vuelve a preguntar con `generar.ts`. */
interface Caso {
  readonly origen: string;
  readonly bytes: string;
  /** `null` si LLVM tampoco la conoce. */
  readonly texto: string | null;
}

const casos = new Map<string, Caso[]>();
for (const linea of readFileSync(process.env['LLVM'] ?? new URL('llvm.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')) {
  const [isa = '', origen = '', bytes = '', ...palabras] = linea.split(' ');
  const texto = palabras.join(' ');
  const lista = casos.get(isa) ?? [];
  lista.push({ origen, bytes, texto: texto === '?' ? null : texto });
  casos.set(isa, lista);
}

/** Lo que cambia de una instrucción a otra sin que cambie la frase: números y nombres de registro. */
const NOMBRES_Y_NUMEROS =
  /0x[\da-f]+|−?\b[xwastr]?\d+[bwd]?\b|\b(?:[re]?(?:[abcd]x|[sd]i|[sb]p)|[abcd][hl]|(?:[sd]i|[sb]p)l|zero|ra|gp|tp|wsp|[xw]zr)\b/gu;

const BASE = 0x100000n;
const leer = (isa: Isa, { bytes }: Caso) =>
  decodificar(
    isa,
    (bytes.match(/../gu) ?? []).map((par) => Number.parseInt(par, 16)),
    BASE,
  );

describe.each([
  { isa: 'x86-64', minimo: 0.97 },
  { isa: 'aarch64', minimo: 0.97 },
  { isa: 'riscv64', minimo: 0.97 },
] as const)('$isa contra LLVM', ({ isa, minimo }) => {
  const suyos = casos.get(isa) ?? [];

  it('escribe lo mismo que LLVM, o dice que no la conoce', () => {
    expect(suyos.length).toBeGreaterThan(1800);
    const distintas = suyos.flatMap((caso) => {
      const lectura = leer(isa, caso);
      if (lectura.tipo !== 'instruccion') return [];
      const largo = caso.bytes.length / 2;
      const igual = lectura.texto === caso.texto && lectura.largo === largo;
      return igual
        ? []
        : [`${caso.bytes}: ${lectura.texto} (${lectura.largo}) y LLVM ${caso.texto ?? 'nada'} (${largo})`];
    });
    expect(distintas).toEqual([]);
  });

  it('cuenta con palabras todo lo que lee', () => {
    const mudas = suyos.flatMap((caso) => {
      const lectura = leer(isa, caso);
      return lectura.tipo !== 'instruccion' || /^\p{Lu}[^.]{9,}/u.test(lectura.hace)
        ? []
        : [`${lectura.texto}: ${lectura.hace}`];
    });
    expect(mudas).toEqual([]);
  });

  /** Un ejemplo de cada frase distinta, para leerlas todas seguidas. Si cambian a propósito, `-u`. */
  it('dice de cada instrucción y de cada campo lo que se revisó al escribirlo', async () => {
    const vistas = new Set<string>();
    const esNueva = (texto: string): boolean => {
      // `al` va entre comillas de código para que no se lea «al al». Por lo demás es un registro como otro.
      const plantilla = texto.replaceAll('`', '').replaceAll(NOMBRES_Y_NUMEROS, '·');
      if (vistas.has(plantilla)) return false;
      vistas.add(plantilla);
      return true;
    };
    const renglones = suyos.flatMap((caso) => {
      const lectura = leer(isa, caso);
      if (lectura.tipo !== 'instruccion')
        return esNueva(lectura.motivo) ? [`${caso.bytes}\n  ${lectura.motivo}`] : [];
      const novedades = [
        lectura.hace,
        ...lectura.campos.map(
          ({ id, nombre, bits, significa }) => `${id}, «${nombre}», ${bits}: ${significa}`,
        ),
      ].filter(esNueva);
      return novedades.length === 0
        ? []
        : [`${caso.bytes}  ${lectura.texto}`, ...novedades.map((una) => `  ${una}`)];
    });
    await expect(`${renglones.join('\n')}\n`).toMatchFileSnapshot(`lecturas/${isa}.txt`);
  });

  it('lee casi todo lo que sale de compilar programas de enteros', () => {
    const programas = suyos.filter(({ origen }) => origen === 'programa');
    const sinLeer = programas.filter((caso) => leer(isa, caso).tipo !== 'instruccion');
    const leidas = 1 - sinLeer.length / programas.length;
    expect(leidas, sinLeer.map(({ bytes, texto }) => `${bytes} ${texto}`).join('\n')).toBeGreaterThan(minimo);
  });
});
