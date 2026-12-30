/**
 * Un capítulo se abre con menos de 60 kB de código. Lo que solo hace falta más adelante —levantar una lámina, ejecutar
 * un programa— se pide al acercarse a esa página. Se mira en el sitio entero, el que deja `pnpm build` en `dist`.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { balanza, balanzaDeHojas } from './peso.ts';

const LIBRO = fileURLToPath(new URL('../../dist/libro', import.meta.url));
const TOPE = 60_000;
/** Las del libro son 27 kB. La de cada simulador va escrita solo en las páginas que lo enseñan. */
const TOPE_DE_HOJAS = 35_000;

describe('pesar una página', () => {
  const sitio = mkdtempSync(join(tmpdir(), 'peso-'));
  const guion = (nombre: string, texto: string) => {
    writeFileSync(join(sitio, nombre), texto);
  };
  guion(
    'entrada.js',
    'import{a as b}from"./comun.js";import"./otro.js";const c=()=>import("./tarde.js");b(c)',
  );
  guion('comun.js', 'export const a = 1;');
  guion('otro.js', 'import "./comun.js"; export { x } from "/lejos.js";');
  guion('lejos.js', 'export const x = 2;');
  guion('tarde.js', 'export const y = 3;');
  const partes = (html: string) =>
    balanza(sitio)(html)
      .partes.map(([nombre]) => nombre)
      .toSorted();

  it('cuenta lo que importa cada guion, una sola vez, y no lo que se pide después', () => {
    expect(partes('<script type="module" src="/entrada.js"></script>')).toEqual([
      '/comun.js',
      '/entrada.js',
      '/lejos.js',
      '/otro.js',
    ]);
  });

  it('cuenta lo que se adelanta y lo escrito en la página, y no los datos', () => {
    expect(
      partes(
        '<link rel="modulepreload" href="/tarde.js"><script>uno()</script><script type="application/json">{"a":1}</script>',
      ),
    ).toEqual(['/tarde.js', 'en la propia página']);
    expect(partes('<script type="application/ld+json">{"a":1}</script>')).toEqual([]);
  });
});

describe('pesar las hojas de estilo', () => {
  it('cuenta las que enlaza la página, una vez cada una', () => {
    const sitio = mkdtempSync(join(tmpdir(), 'hojas-'));
    writeFileSync(join(sitio, 'una.css'), '.a{color:red}');
    writeFileSync(join(sitio, 'otra.css'), '.b{color:blue}');
    const pesar = balanzaDeHojas(sitio);
    const una = pesar('<link rel="stylesheet" href="/una.css">');
    expect(una).toBeGreaterThan(0);
    expect(pesar('<link rel="stylesheet" href="/una.css"><link href="/una.css" rel="stylesheet">')).toBe(una);
    expect(pesar('<link rel="stylesheet" href="/una.css"><link rel="stylesheet" href="/otra.css">')).toBe(
      una + pesar('<link rel="stylesheet" href="/otra.css">'),
    );
    expect(pesar('<link rel="preload" href="/una.css" as="style"><style>.c{}</style>')).toBe(0);
  });
});

describe.runIf(existsSync(LIBRO))('el libro entero', () => {
  it('ningún capítulo pide más de 60 kB de código al abrirse', () => {
    const pesar = balanza(join(LIBRO, '..'));
    const capitulos = readdirSync(LIBRO).filter((nombre) => existsSync(join(LIBRO, nombre, 'index.html')));
    expect(capitulos.length).toBeGreaterThan(0);
    const pesados = capitulos.flatMap((nombre) => {
      const { bytes, partes } = pesar(readFileSync(join(LIBRO, nombre, 'index.html'), 'utf8'));
      if (bytes < TOPE) return [];
      const mayores = partes.slice(0, 3).map(([cual, suyos]) => `${cual} ${(suyos / 1000).toFixed(1)}`);
      return [`${nombre}: ${(bytes / 1000).toFixed(1)} kB (${mayores.join(', ')})`];
    });
    expect(pesados).toEqual([]);
  });

  it('ningún capítulo enlaza más de 35 kB de hojas de estilo', () => {
    const pesar = balanzaDeHojas(join(LIBRO, '..'));
    const pesados = readdirSync(LIBRO).flatMap((nombre) => {
      const pagina = join(LIBRO, nombre, 'index.html');
      const bytes = existsSync(pagina) ? pesar(readFileSync(pagina, 'utf8')) : 0;
      return bytes < TOPE_DE_HOJAS ? [] : [`${nombre}: ${(bytes / 1000).toFixed(1)} kB`];
    });
    expect(pesados).toEqual([]);
  });
});
