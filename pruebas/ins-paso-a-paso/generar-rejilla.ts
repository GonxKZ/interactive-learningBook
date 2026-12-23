/**
 * Junta cada nombre de instrucción con cada clase de operandos, vengan a cuento o no, y guarda en `rejilla.txt` lo que
 * dice de cada caso el ensamblador de GNU: sus bytes, o una raya si no lo admite. En la primera línea pone qué versión es.
 *
 *   node pruebas/ins-paso-a-paso/generar-rejilla.ts [archivo]
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { preguntarAGnu, quienContesta } from './preguntar-a-gnu.ts';

const destino = process.argv[2] ?? path.join(import.meta.dirname, 'rejilla.txt');

const cruzar = (nombres: readonly string[], operandos: readonly string[]): readonly string[] =>
  nombres.flatMap((nombre) => operandos.map((suyos) => `${nombre} ${suyos}`.trim()));
const conLetra = (nombres: readonly string[], letras = ['', 'b', 'w', 'l', 'q']): readonly string[] =>
  nombres.flatMap((nombre) => letras.map((letra) => `${nombre}${letra}`));

const CONDICIONES = [
  ...['o', 'no', 'b', 'ae', 'e', 'ne', 'be', 'a', 's', 'ns', 'p', 'np', 'l', 'ge', 'le', 'g'],
  ...['z', 'nz', 'c', 'nc', 'nae', 'nb', 'na', 'nbe', 'nge', 'nl', 'ng', 'nle'],
];
const conCondicion = (antes: string): readonly string[] =>
  [...CONDICIONES, 'x'].map((condicion) => `${antes}${condicion}`);

/** El acumulador y otro registro, de cada tamaño, con números a los dos lados de cada límite. */
const ACUMULADOR = ['%al', '%ax', '%eax', '%rax'];
const OTRO = ['%bl', '%bx', '%ebx', '%rbx'];
const NUMEROS = ['$5', '$-129', '$200', '$300', '$65535', '$70000', '$4294967295', '$4294967296'];
const UNO = [...ACUMULADOR, ...OTRO, '$5', '(%rcx)', '*%rax', ''];
const DOS = [
  ...[...ACUMULADOR, ...OTRO].flatMap((registro) => NUMEROS.map((numero) => `${numero}, ${registro}`)),
  ...ACUMULADOR.flatMap((desde) => [...OTRO, '(%rcx)', '$5'].map((hasta) => `${desde}, ${hasta}`)),
  ...OTRO.map((hasta) => `(%rcx), ${hasta}`),
  ...['$5, (%rcx)', '$4294967296, (%rcx)', '(%rcx), (%rdx)', '$5, $6'],
];
const CUANTOS = ['$0', '$1', '$255', '$256', '%cl', '%ch', '%dl', '%ecx', '(%rcx)'];

const casos = new Set([
  ...cruzar(conLetra(['add', 'cmp', 'mov', 'test']), [...UNO, ...DOS, '%rax, %rbx, %rcx']),
  ...cruzar(conLetra(['lea', 'inc', 'neg']), [...UNO, '(%rcx), %bl', '(%rcx), %ebx', '%rax, %rbx']),
  ...cruzar(conLetra(['sal', 'shr', 'rol']), [
    ...UNO,
    ...['%bl', '%ebx', '%rbx', '(%rdx)', '$3'].flatMap((que) => CUANTOS.map((bits) => `${bits}, ${que}`)),
  ]),
  ...cruzar(conLetra(['imul']), [
    ...UNO,
    ...DOS,
    ...OTRO.flatMap((hasta) =>
      ['$5, (%rcx)', '$300, (%rcx)', '$70000, (%rcx)', '$5, $6', '(%rcx), $5'].map(
        (dos) => `${dos}, ${hasta}`,
      ),
    ),
  ]),
  ...cruzar(['push', 'pushq', 'pop', 'popq'], [...UNO, ...NUMEROS]),
  ...cruzar(
    ['s', 'z'].flatMap((tipo) =>
      ['bw', 'bl', 'bq', 'wl', 'wq', 'lq', 'ww', 'll', 'lw'].map((letras) => `mov${tipo}${letras}`),
    ),
    [...ACUMULADOR, '(%rcx)', '$5'].flatMap((desde) =>
      [...OTRO, '(%rdx)'].map((hasta) => `${desde}, ${hasta}`),
    ),
  ),
  ...cruzar(['xmovsbl', 'movsblx', 'movsx', 'movzb'], ['%al, %ebx']),
  ...cruzar(
    ['movabsq', 'movabs'],
    ['$5, %rbx', '$1099511627776, %rbx', '$-1, %rbx', '$5, %ebx', '%rax, %rbx', '$5, (%rcx)'],
  ),
  ...cruzar(
    [
      'ret',
      'retq',
      'leave',
      'leaveq',
      'cltq',
      'cwtl',
      'cltd',
      'cqto',
      'cbtw',
      'cwtd',
      'syscall',
      'endbr64',
      'ud2',
      'hlt',
      'nop',
    ],
    ['', '%rax'],
  ),
  ...cruzar(conCondicion('set'), ['%bl', '%ebx', '(%rcx)', '$5', '']),
  ...cruzar(conLetra(conCondicion('cmov')), ['%eax, %ebx', '%rax, %rbx', '(%rcx), %ebx']),
  ...cruzar(conLetra(['cmove']), ['%al, %bl', '%ax, %bx', '%eax, (%rcx)', '$5, %ebx', '%ebx']),
  ...['call', 'callq', 'jmp', 'jmpq', 'xe', ...conCondicion('j')].flatMap((nombre) => [
    `aqui: ${nombre} aqui`,
    `${nombre} aqui ; .zero 127 ; aqui:`,
    `${nombre} aqui ; .zero 128 ; aqui:`,
    ...cruzar([nombre], ['*%rax', '*%eax', '*(%rcx)', '%rax', '$5', '*%rax, *%rbx', '']),
  ]),
]);

const lista = [...casos];
const dichos = preguntarAGnu(lista);
writeFileSync(
  destino,
  `# ${quienContesta()}\n${lista.map((caso, cual) => `${dichos[cual] ?? '-'} ${caso}`).join('\n')}\n`,
);
