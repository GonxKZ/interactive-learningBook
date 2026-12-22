import { describe, expect, it } from 'vitest';
import { TODO } from './arbol.ts';
import { entradasDe, entradasDesdeElPrimero, INTERFAZ, leerDiario } from './lecturas.ts';
import type { Anotacion } from './lecturas.ts';

const LUGAR = { raiz: '/casa/libro', ajenas: ['/casa/.cache'] };
const de = (...diario: readonly Anotacion[]): readonly string[] => [...entradasDe(diario, LUGAR)];

describe('de qué depende lo que hizo un proceso', () => {
  it('de lo que leyó del proyecto, exista o no, y de lo de fuera que no es del sistema', () => {
    expect(
      de(
        ['lee', '/casa/libro/src/hoja.css'],
        ['lee', '/casa/libro/no-existe.json'],
        ['lee', '/casa/libro'],
        ['lee', '/casa/biblioteca/package.json'],
        ['lee', '/casa/catalogo.json'],
      ),
    ).toEqual(['src/hoja.css', 'no-existe.json', '', '/casa/biblioteca/package.json', '/casa/catalogo.json']);
  });

  it('no de lo del sistema, los temporales, las carpetas de encima ni lo que genera Astro', () => {
    expect(
      de(
        ['lee', '/usr/share/zoneinfo/Europe/Madrid'],
        ['lee', '/tmp/prueba-1/a.txt'],
        ['lee', '/casa/.cache/fontconfig'],
        ['lee', '/casa'],
        ['lee', '/'],
        ['lee', '/casa/libro/.astro/types.d.ts'],
        ['lee', '/casa/package.json'],
        ['lee', '/pnpm-workspace.yaml'],
        ['lee', '/casa/libro/.cache/algo'],
      ),
    ).toEqual([]);
  });

  it('un nombre que empieza igual no es la misma carpeta', () => {
    expect(de(['lee', '/casa/libro-viejo/a.ts'], ['lee', '/casa/libro/.astro-notas'])).toEqual([
      '/casa/libro-viejo/a.ts',
      '.astro-notas',
    ]);
  });

  it('lo que escribe antes de leerlo es suyo; lo que lee antes de escribirlo, no', () => {
    expect(
      de(
        ['escribe', '/casa/libro/dist/index.html'],
        ['lee', '/casa/libro/dist/index.html'],
        ['lee', '/casa/libro/datos/a.json'],
        ['escribe', '/casa/libro/datos/a.json'],
      ),
    ).toEqual(['datos/a.json']);
  });

  it('crear una carpeta que ya existía no hace suyo lo que hay dentro', () => {
    expect(de(['escribe', '/casa/libro/src'], ['lee', '/casa/libro/src/a.ts'])).toEqual(['src/a.ts']);
  });
});

describe('cuando no se puede saber qué leyó, depende de cualquier cosa', () => {
  it.each<readonly [string, Anotacion]>([
    ['un programa que no es de Node', ['programa', '/usr/bin/git']],
    ['un intérprete de órdenes', ['programa', '/bin/sh']],
    ['otro hilo', ['hilo', '']],
    ['un proceso de Node que no avisó de que empezaba', ['programa', '/opt/node/bin/node']],
  ])('%s', (_nombre, anotacion) => {
    expect(de(['lee', '/casa/libro/a.ts'], anotacion)).toEqual([TODO]);
  });

  it('un proceso de Node vigilado sí se sabe', () => {
    expect(
      de(['programa', '/opt/node/bin/node'], ['empieza', '/casa/libro/x.ts'], ['lee', '/casa/libro/b.ts']),
    ).toEqual(['b.ts']);
  });

  it('el proceso que lo lanza todo no tapa a uno que no avisó', () => {
    const raiz: Anotacion = ['empieza', '/casa/libro/playwright'];
    const lanza: Anotacion = ['programa', '/opt/node/bin/node'];
    const lee: Anotacion = ['lee', '/casa/libro/b.ts'];
    const desde = (...diario: readonly Anotacion[]) => [...entradasDesdeElPrimero(diario, LUGAR)];
    expect(desde(raiz, lanza, lee)).toEqual([TODO]);
    expect(desde(raiz, lanza, ['empieza', '/casa/libro/x.ts'], lee)).toEqual(['b.ts']);
    expect(desde(raiz, lanza, ['empieza', '/casa/libro/x.ts'], lanza, lee)).toEqual([TODO]);
    // Si el primero no avisó, no se sabe qué hizo.
    expect(desde(lee)).toEqual([TODO]);
    expect(desde()).toEqual([TODO]);
  });

  it('de Chrome se sabe que recibe las páginas por la red', () => {
    expect(de(['programa', '/opt/google/chrome/chrome'], ['lee', '/casa/libro/b.ts'])).toEqual(['b.ts']);
  });

  it('un compilador nativo pudo leer cualquier cosa que se dibuja', () => {
    expect(de(['nativo', '/casa/libro/node_modules/x.node'])).toEqual([INTERFAZ]);
  });
});

it('un diario con una línea que no se entiende es un error, y no un diario más corto', () => {
  expect(leerDiario('["lee","/a"]\n')).toEqual([['lee', '/a']]);
  expect(() => leerDiario('["mira","/a"]\n')).toThrow();
  expect(() => leerDiario('["lee"')).toThrow();
});
