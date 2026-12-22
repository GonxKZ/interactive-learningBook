/**
 * Compila con Clang cada operación atómica en cada orden, para x86-64 y para ARMv8.0, y guarda las
 * instrucciones que salen: `node pruebas/lab09/intercalar/traducir.ts`. Las funciones usan las primitivas
 * `__atomic_*` del compilador para no necesitar las cabeceras de otra arquitectura.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import {
  conOrden,
  ordenesAdmitidas,
  registroDe,
  type Instruccion,
  type Programa,
} from '#dominio/laboratorios/lab09/intercalar/programa.ts';

export const PROGRAMA: Programa = { variables: [{ nombre: 'x', atomica: true }], hilos: [] };

const BASES: readonly Instruccion[] = [
  { tipo: 'cargar', variable: 'x', registro: 'r' },
  { tipo: 'guardar', variable: 'x', valor: 1 },
  { tipo: 'sumar', variable: 'x', operando: 1, orden: 'relaxed' },
  { tipo: 'sumar', variable: 'x', operando: 5, orden: 'relaxed' },
  { tipo: 'sumar', variable: 'x', operando: 1, registro: 'r', orden: 'relaxed' },
  { tipo: 'intercambiar', variable: 'x', valor: 3, registro: 'r', orden: 'relaxed' },
  { tipo: 'girar', variable: 'x', orden: 'relaxed' },
  { tipo: 'valla', orden: 'seq_cst' },
];

/** Cada operación con cada orden que admite. */
export const OPERACIONES: readonly Instruccion[] = BASES.flatMap((base) => {
  const suelta: Programa = { ...PROGRAMA, hilos: [[base]] };
  return ordenesAdmitidas(PROGRAMA, base).flatMap((orden) => conOrden(suelta, 1, 1, orden).hilos.flat());
});

export const claveDe = (instruccion: Instruccion): string => {
  const suma = instruccion.tipo === 'sumar' ? ` ${instruccion.operando}` : '';
  const usa = registroDe(instruccion) !== undefined ? ' y usa lo leído' : '';
  return `${instruccion.tipo}${suma}${usa}, ${'orden' in instruccion ? (instruccion.orden ?? '') : ''}`;
};

function enC(instruccion: Instruccion, numero: number): string {
  const orden = `__ATOMIC_${('orden' in instruccion ? (instruccion.orden ?? '') : '').toUpperCase()}`;
  switch (instruccion.tipo) {
    case 'cargar':
      return `int f${numero}(void) { return __atomic_load_n(&x, ${orden}); }`;
    case 'guardar':
      return `void f${numero}(void) { __atomic_store_n(&x, 1, ${orden}); }`;
    case 'sumar': {
      const suma = `__atomic_fetch_add(&x, ${instruccion.operando}, ${orden})`;
      return instruccion.registro === undefined
        ? `void f${numero}(void) { ${suma}; }`
        : `int f${numero}(void) { return ${suma}; }`;
    }
    case 'intercambiar':
      return `int f${numero}(void) { return __atomic_exchange_n(&x, 3, ${orden}); }`;
    case 'girar':
      return `void f${numero}(void) { while (__atomic_exchange_n(&x, 1, ${orden}) == 1) {} }`;
    case 'valla':
      return `void f${numero}(void) { __atomic_thread_fence(${orden}); }`;
    case 'esperar':
    case 'bloquear':
    case 'desbloquear':
      throw new Error('esta línea no se compila por separado');
  }
}

/** Instrucciones de cada función que tocan memoria compartida o la ordenan. */
function compilar(opciones: readonly string[]): readonly string[] {
  const codigo = `extern int x;\n${OPERACIONES.map(enC).join('\n')}\n`;
  const salida = execFileSync('clang', ['-O2', '-x', 'c', ...opciones, '-S', '-o', '-', '-'], {
    input: codigo,
    encoding: 'utf8',
  });
  return OPERACIONES.map((_, numero) => {
    const cuerpo = salida.split(`\nf${numero}:`)[1]?.split('.Lfunc_end')[0] ?? '';
    return cuerpo
      .split('\n')
      .map((linea) => linea.trim().replaceAll(/\s+/gu, ' '))
      .filter((linea) =>
        /^(?:lock |xchg|mov\w* .*\(%r|ldr w|ldar|str w|stlr|ldx|ldax|stx|stlx|dmb)/u.test(linea),
      )
      .filter((linea) => !linea.includes('GOTPCREL') && !linea.includes(':got'))
      .join('; ');
  });
}

if (import.meta.main) {
  const version = execFileSync('clang', ['--version'], { encoding: 'utf8' }).split('\n')[0] ?? '';
  const x86 = compilar(['--target=x86_64-linux-gnu']);
  const armv8 = compilar(['--target=aarch64-linux-gnu', '-march=armv8-a', '-mno-outline-atomics']);
  const operaciones = Object.fromEntries(
    OPERACIONES.map((operacion, i) => [claveDe(operacion), { x86: x86[i] ?? '', armv8: armv8[i] ?? '' }]),
  );
  writeFileSync(
    new URL('resultados/instrucciones.json', import.meta.url),
    `${JSON.stringify({ version, operaciones }, null, 2)}\n`,
  );
}
