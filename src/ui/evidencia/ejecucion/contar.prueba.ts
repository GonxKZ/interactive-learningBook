/** Las frases de cada paso, sobre programas grabados con GDB. */
import { describe, expect, it } from 'vitest';
import { evidenciaDePrueba } from '../../../../pruebas/visores/evidencia.ts';
import { Historia } from './cambios.ts';
import { contarPaso } from './contar.ts';

const evidencia = evidenciaDePrueba();

/** Todas las frases de una ejecución, cada una con el número de la línea que la causa. */
async function contar(nombre: string): Promise<readonly string[]> {
  const [{ instantes }, { fuentes }] = await Promise.all([
    evidencia.ejecucion(`ejecuciones/${nombre}`),
    evidencia.ejemplo(`ejecuciones/${nombre}`),
  ]);
  const historia = new Historia(instantes, fuentes);
  return instantes
    .slice(1)
    .map((_, i) => `${historia.cambios(i).linea?.numero ?? '?'}: ${contarPaso(historia, i)}`);
}

describe('lo que se cuenta de cada paso', () => {
  it('un intercambio: las direcciones que entran, las copias y la vuelta', async () => {
    const frases = await contar('marcos');
    for (const frase of [
      '16: `x` empieza valiendo `3`.',
      '18: Empieza `intercambiar`: `a` apunta a `x` de `main` y `b` apunta a `y` de `main`.',
      '4: `auxiliar` recibe una copia de `x` de `main`, `3`.',
      '5: `x` de `main` recibe una copia de `y` de `main`, `8`.',
      '7: `intercambiar` termina y su hoja desaparece.',
      '19: Cambian de una vez 5 casillas de `numeros`.',
      '13: `sumar` termina y devuelve `66`.',
      '20: `total` recibe lo que ha devuelto la función, `66`.',
      '21: Escribe `x=8 y=3 total=66`.',
    ]) {
      expect(frases).toContain(frase);
    }
  });

  it('una lista: el bloque que nace, quién lo apunta y cuándo se libera', async () => {
    const frases = await contar('lista');
    for (const frase of [
      '29: `lista` queda en nulo: no apunta a nada.',
      '30: `i` de `main` empieza valiendo `1`. Empieza `anadir`: `cabeza` está en nulo y `valor` vale `10`.',
      '10: Se reserva el bloque 1, de 16 bytes. `nuevo` guarda su dirección.',
      '11: No cambia nada en la memoria. Sigue por la línea 15.',
      '16: `siguiente` del bloque 2 apunta al bloque 1.',
      '18: `anadir` termina y devuelve la dirección del bloque 1.',
      '23: Se libera el bloque 3.',
    ]) {
      expect(frases).toContain(frase);
    }
  });

  it('un texto, letra a letra, hasta el cero que lo cierra', async () => {
    const frases = await contar('copia');
    expect(frases).toContain('5: `copia[0]` de `main` recibe la letra `D`.');
    expect(frases).toContain('9: `copia[6]` de `main` recibe el cero que marca el final del texto.');
    expect(frases).toContain('16: `copia[0]` recibe la letra `T`.');
  });

  it('una cuenta dice de dónde sale, y un incremento no lo repite', async () => {
    const frases = await contar('origenes');
    expect(frases).toContain('40: `a` pasa de `2` a `3`. Sale de lo que ya tenía y de `turno`.');
    expect(frases).toContain('39: `turno` pasa de `0` a `1`.');
    // Con una macro no se sabe de dónde sale, y no se dice.
    expect(frases).toContain('41: `b` pasa de `1` a `3`.');
  });

  it('ninguna frase deja un hueco ni un identificador a la vista', async () => {
    const nombres = [
      'arbol',
      'colgante',
      'copia',
      'enredo',
      'estaticas',
      'lista',
      'marcos',
      'orden',
      'origenes',
      'recursion',
      'sitio',
    ];
    for (const nombre of nombres) {
      for (const frase of await contar(nombre)) {
        expect(frase, nombre).toMatch(/^\d+: \S.*\.$/su);
        expect(frase, nombre).not.toMatch(/undefined|null\b|marco-\d|bloque-\d|``| {2}|\b(?:de|a) el /u);
      }
    }
  });
});
