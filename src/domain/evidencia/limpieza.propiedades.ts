import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { limpiarEscrito } from './limpieza.ts';
import type { MaquinaDeEjecucion } from './limpieza.ts';

const ESC = String.fromCharCode(0x1b);
const MARCAS = ['usuario', 'máquina', 'temporal', 'pid', 'tid', 'process', 'thread', 'line', 'tmp', 'home'];
const nombre = fc.stringMatching(/^[a-z][a-z0-9]{2,7}$/u).filter((n) => !MARCAS.some((m) => m.includes(n)));
const maquina: fc.Arbitrary<MaquinaDeEjecucion> = fc
  .record({ usuario: nombre, nombre: nombre.map((n) => `${n}-pc`) })
  .map(({ usuario, nombre: equipo }) => ({
    carpeta: '/tmp/ejemplo',
    casas: [`/home/${usuario}`, '/tmp/casa'],
    usuario,
    nombre: equipo,
  }));

/** Trozos de texto que se parecen a lo que escriben los compiladores y los detectores. */
const trozo = (m: MaquinaDeEjecucion): fc.Arbitrary<string> =>
  fc.oneof(
    fc.string({ maxLength: 12 }),
    fc.constantFrom(
      ' ',
      '\n',
      `${m.carpeta}/a.c:3:1`,
      `file://${m.carpeta}/n.ts`,
      `${m.casas[0] ?? ''}/.cargo/bin`,
      '/tmp/ccaB3dE6.o',
      '/tmp/rustcQw3rTy/symbols.o',
      m.usuario,
      m.nombre,
      '==1234==',
      '(pid=77)',
      'tid=8',
      `${ESC}[1;31m`,
      `${ESC}[m`,
    ),
  );
/** Como en una salida de verdad, entre un dato y el siguiente hay un espacio o un signo. */
const separador = fc.constantFrom(' ', '\n', ': ', ', ', ' (', ') ');
const escrito = (m: MaquinaDeEjecucion): fc.Arbitrary<string> =>
  fc
    .array(fc.tuple(trozo(m), separador), { maxLength: 20 })
    .map((trozos) => trozos.map(([dato, tras]) => `${dato}${tras}`).join(''));
const suelto = (texto: string): RegExp =>
  new RegExp(`(?<![\\p{L}\\p{N}_-])${texto}(?![\\p{L}\\p{N}_-])`, 'u');

const conTexto = maquina.chain((m) => fc.tuple(fc.constant(m), escrito(m), escrito(m)));

describe('leyes de la limpieza', () => {
  test.prop([conTexto])('lo limpio ya no delata la máquina', ([m, salida, errores]) => {
    const limpio = limpiarEscrito({ salida, errores }, m);
    for (const texto of [limpio.salida, limpio.errores]) {
      expect(texto).not.toContain(`${m.carpeta}/`);
      for (const casa of m.casas) expect(texto).not.toContain(casa);
      expect(texto).not.toMatch(suelto(m.usuario));
      expect(texto).not.toMatch(suelto(m.nombre));
      expect(texto).not.toContain(ESC);
      expect(texto).not.toMatch(/\/tmp\/cc[A-Za-z0-9]{6}\./u);
    }
  });

  test.prop([conTexto])('limpiar dos veces es lo mismo que limpiar una', ([m, salida, errores]) => {
    const una = limpiarEscrito({ salida, errores }, m);
    expect(limpiarEscrito(una, m)).toEqual(una);
  });

  test.prop([
    maquina,
    fc.string().filter((t) => !t.includes(ESC) && !/[/=(]|tid|pid|line|thread|process|-pc/u.test(t)),
  ])('un texto sin rutas, procesos ni nombres sale igual que entró', (m, texto) => {
    fc.pre(!texto.includes(m.usuario));
    expect(limpiarEscrito({ salida: texto, errores: texto }, m)).toEqual({ salida: texto, errores: texto });
  });
});
