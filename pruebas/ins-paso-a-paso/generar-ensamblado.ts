/**
 * Pregunta al ensamblador de GNU por miles de instrucciones y guarda sus bytes en `gnu.txt`.
 *
 *   node pruebas/ins-paso-a-paso/generar-ensamblado.ts [cuantas] [archivo]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';

const cuantas = Number(process.argv[2] ?? 1500);
const destino = process.argv[3] ?? path.join(import.meta.dirname, 'gnu.txt');

let azar = crearAzar(20261222);
const hasta = (tope: number): number => {
  const tirada = tirarEntero(azar, 0, tope - 1);
  azar = tirada.azar;
  return tirada.valor;
};
const uno = <Cosa>(lista: readonly Cosa[]): Cosa => {
  const elegida = lista[hasta(lista.length)];
  if (elegida === undefined) throw new Error('No hay de dónde elegir.');
  return elegida;
};

const R8 = 'al cl dl bl spl bpl sil dil r8b r9b r12b r13b r15b ah ch dh bh'.split(' ');
const R16 = 'ax cx dx bx sp bp si di r8w r12w r13w r15w'.split(' ');
const R32 = 'eax ecx edx ebx esp ebp esi edi r8d r12d r13d r15d'.split(' ');
const R64 = 'rax rcx rdx rbx rsp rbp rsi rdi r8 r12 r13 r15'.split(' ');
const POR_LETRA = { b: R8, w: R16, l: R32, q: R64 } as const;
type Letra = keyof typeof POR_LETRA;
const registro = (letra: Letra): string => `%${POR_LETRA[letra][hasta(POR_LETRA[letra].length)] ?? ''}`;
/** Los cuatro segundos bytes no se pueden juntar con nada que necesite REX. */
const antiguo = (texto: string): boolean => /%[abcd]h\b/u.test(texto);
const pideRex = (texto: string): boolean => /%(?:r\d+|spl|bpl|sil|dil|r[a-d]x|r[sbd][pi])/u.test(texto);

const numero = (letra: Letra): string => {
  const tope = { b: 127, w: 32767, l: 2 ** 31 - 1, q: 2 ** 31 - 1 }[letra];
  return `$${uno([0, 1, -1, 5, 127, 128, -128, -129, 300, hasta(tope), -hasta(tope)].filter((n) => Math.abs(n) <= tope))}`;
};
const memoria = (): string => {
  const fuera = uno(['', '8', '-8', '127', '-128', '128', '4096', '-300']);
  const base = registro('q');
  const indice = uno(R64.filter((r) => r !== 'rsp'));
  return uno([
    `${fuera}(${base})`,
    `${fuera}(${base},%${indice},${uno(['1', '2', '4', '8'])})`,
    `${fuera}(${base},%${indice})`,
    `${fuera === '' ? '16' : fuera}(,%${indice},8)`,
    '%fs:40',
    '0x1000',
  ]);
};
const letra = (): Letra => uno(['b', 'w', 'l', 'q', 'q', 'q']);
const ancha = (): Letra => uno(['w', 'l', 'q']);
const rm = (cual: Letra): string => (hasta(2) === 0 ? registro(cual) : memoria());
const CONDICIONES = 'o no b ae e ne be a s ns p np l ge le g z nz c nc'.split(' ');

const formas: readonly (() => string)[] = [
  () => {
    const l = letra();
    const op = uno(['add', 'or', 'adc', 'sbb', 'and', 'sub', 'xor', 'cmp', 'mov', 'test']);
    return uno([
      () => `${op}${l} ${registro(l)}, ${rm(l)}`,
      () => `${op}${l} ${memoria()}, ${registro(l)}`,
      () => `${op}${l} ${numero(l)}, ${rm(l)}`,
    ])();
  },
  () => {
    const l = letra();
    return `${uno(['inc', 'dec', 'neg', 'not', 'mul', 'imul', 'div', 'idiv'])}${l} ${rm(l)}`;
  },
  () => {
    const l = letra();
    return `${uno(['shl', 'shr', 'sar', 'rol', 'ror'])}${l} ${uno(['$1', '$3', '$31', '%cl'])}, ${rm(l)}`;
  },
  () => {
    const l = ancha();
    return uno([
      () => `imul${l} ${rm(l)}, ${registro(l)}`,
      () => `imul${l} ${numero(l)}, ${rm(l)}, ${registro(l)}`,
      () => `lea${l} ${memoria().replace('%fs:40', '40(%rax)')}, ${registro(l)}`,
      () => `cmov${uno(CONDICIONES)}${l} ${rm(l)}, ${registro(l)}`,
    ])();
  },
  () =>
    uno([
      () => `mov${uno(['s', 'z'])}b${uno(['w', 'l', 'q'])} ${rm('b')}, `,
      () => `mov${uno(['s', 'z'])}w${uno(['l', 'q'])} ${rm('w')}, `,
      () => `movslq ${rm('l')}, `,
    ])(),
  () => `set${uno(CONDICIONES)} ${rm('b')}`,
  () => uno([() => `pushq ${rm('q')}`, () => `popq ${registro('q')}`, () => `pushq ${numero('q')}`])(),
  () => `movabsq $${uno([1, 2 ** 40, 12345])}, ${registro('q')}`,
  () => `${uno(['call', 'jmp'])} *${rm('q')}`,
  () => uno(['ret', 'leave', 'nop', 'syscall', 'cqto', 'cltq', 'cltd', 'cwtl', 'ud2', 'hlt', 'endbr64']),
];

const completar = (texto: string): string => {
  const tipo = /^mov[sz][bwl]([wlq]) .*, $/u.exec(texto)?.[1];
  return tipo === 'w' || tipo === 'l' || tipo === 'q' ? `${texto}${registro(tipo)}` : texto;
};
const lineas = new Set<string>();
while (lineas.size < cuantas) {
  const linea = completar(uno(formas)());
  if (!(antiguo(linea) && pideRex(linea))) lineas.add(linea);
}

const carpeta = mkdtempSync(path.join(tmpdir(), 'ensamblado-'));
try {
  const fuente = path.join(carpeta, 'a.s');
  const objeto = path.join(carpeta, 'a.o');
  writeFileSync(fuente, `${[...lineas].join('\n')}\n`);
  // La lista de as dice qué bytes salen de cada línea, y así no hay que adivinar dónde se parte.
  const lista = execFileSync('as', [`-aln=${objeto}.lst`, '--listing-lhs-width=8', fuente, '-o', objeto], {
    encoding: 'utf8',
  });
  if (lista !== '') process.stderr.write(lista);
  const porLinea = new Map<number, string>();
  for (const renglon of readFileSync(`${objeto}.lst`, 'utf8').split('\n')) {
    const [, cual = '', bytes = ''] = /^\s*(\d+) [\da-f?]{4} ([\dA-F ]+?)(?:\s+\t|\t|$)/u.exec(renglon) ?? [];
    if (cual !== '') porLinea.set(Number(cual), bytes.replaceAll(' ', '').toLowerCase());
  }
  writeFileSync(
    destino,
    `${[...lineas].map((linea, lugar) => `${porLinea.get(lugar + 1) ?? '?'} ${linea}`).join('\n')}\n`,
  );
} finally {
  rmSync(carpeta, { recursive: true });
}
