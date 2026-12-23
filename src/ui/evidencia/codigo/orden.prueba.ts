import { describe, expect, it } from 'vitest';
import type { PasoDeEjemplo } from '#dominio/evidencia/evidencia.ts';
import { ordenDeCompilar } from './orden.ts';

/** La orden que queda de un ejemplo cuyos pasos son estos, con su id delante. */
function queda(
  pasos: Readonly<Record<string, string>>,
  { archivo = 'nota.c', paso }: { archivo?: string; paso?: string | null } = {},
): string | null {
  const [primero, ...resto] = Object.entries(pasos).map(([id, orden]): PasoDeEjemplo => ({
    id,
    titulo: id,
    orden,
    espera: { clase: 'exito' },
  }));
  if (primero === undefined) throw new Error('Un ejemplo tiene al menos un paso');
  const orden = ordenDeCompilar(
    {
      id: 'cap/nota',
      titulo: 'Nota',
      archivos: ['nota.c', 'nota.h'],
      pasos: [primero, ...resto],
      determinista: true,
    },
    {
      id: 'cap/nota',
      huella: '0'.repeat(64),
      ejecutado: '2026-01-01T00:00:00Z',
      herramientas: { gcc: 'gcc (Ubuntu) 15.2.0', grep: 'grep 3.12' },
      pasos: [],
    },
    archivo,
    paso === undefined ? [] : [{ pasos: [paso] }],
  );
  return orden === null ? null : `${orden.orden} · ${orden.herramientas.join(', ')}`;
}

describe('la orden con la que se compila un archivo', () => {
  it('sin lo que lo ejecuta ni lo que busca en su salida', () => {
    expect(queda({ asan: "gcc -g nota.c -o nota && ./nota 2>&1 | grep 'freed by' nota.c" })).toBe(
      'gcc -g nota.c -o nota · gcc 15.2.0',
    );
  });

  it.each([
    ['gcc nota.c -o nota; ./nota', 'gcc nota.c -o nota'],
    ['gcc nota.c -o nota 2>&1 | head', 'gcc nota.c -o nota'],
    ['gcc nota.c -o nota > log.txt && cat log.txt', 'gcc nota.c -o nota'],
    ['! gcc nota.c', 'gcc nota.c'],
    ['(gcc nota.c & sleep 1)', 'gcc nota.c'],
    ['if true; then gcc nota.c; fi', 'gcc nota.c'],
    ['gcc \\\n  -O2 nota.c', 'gcc -O2 nota.c'],
    ['LC_ALL=C gcc nota.c', 'LC_ALL=C gcc nota.c'],
    ['gcc -DTEXTO="a;b" nota.c', 'gcc -DTEXTO="a;b" nota.c'],
    [String.raw`gcc -DTEXTO=\"a\" nota.c`, String.raw`gcc -DTEXTO=\"a\" nota.c`],
  ])('%s', (orden, resultado) => {
    expect(queda({ unico: orden })).toBe(`${resultado} · gcc 15.2.0`);
  });

  it('conoce los compiladores de esta máquina, con versión, con destino o con su ruta', () => {
    for (const orden of [
      'gcc-15 nota.c',
      'arm-none-eabi-gcc nota.c',
      '/usr/local/cuda-13.4/bin/nvcc nota.c',
      'clang++ nota.c',
      'python3 nota.c',
      'bash nota.c',
    ]) {
      expect(queda({ unico: orden })).toBe(`${orden} · `);
    }
  });

  it('una orden que solo lee el archivo, o que cambia en cada vuelta de un bucle, no es esa', () => {
    expect(queda({ unico: "grep -c abort nota.c; bash -c 'cat nota.c'" })).toBeNull();
    expect(queda({ unico: 'for n in 0 2; do gcc -O$n nota.c; done' })).toBeNull();
  });

  it('la del paso por el que se pregunta, la que hizo el ejecutable que usa o, si no, la primera', () => {
    const pasos = {
      vigilado: 'gcc -g nota.c -o vigilado && ./vigilado',
      normal: 'gcc nota.c -o nota',
      rapido: 'gcc -O2 nota.c -o rapida',
      correr: 'valgrind ./nota',
      mirar: 'cat /proc/version',
    };
    expect(queda(pasos, { paso: 'rapido' })).toBe('gcc -O2 nota.c -o rapida · gcc 15.2.0');
    expect(queda(pasos, { paso: 'correr' })).toBe('gcc nota.c -o nota · gcc 15.2.0');
    expect(queda(pasos, { paso: 'mirar' })).toBe('gcc -g nota.c -o vigilado · gcc 15.2.0');
    expect(queda(pasos)).toBe('gcc -g nota.c -o vigilado · gcc 15.2.0');
  });

  it('si la pregunta no dice el paso, es el último', () => {
    const pasos = { rapido: 'gcc -O2 nota.c -o rapida', normal: 'gcc nota.c -o nota', correr: './nota' };
    expect(queda(pasos, { paso: null })).toBe('gcc nota.c -o nota · gcc 15.2.0');
  });

  it('a una cabecera, que ninguna orden nombra, la primera del ejemplo', () => {
    expect(queda({ unico: 'gcc nota.c && ./nota' }, { archivo: 'nota.h' })).toBe('gcc nota.c · gcc 15.2.0');
  });
});
