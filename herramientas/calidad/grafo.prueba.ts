import { describe, expect, it } from 'vitest';
import { afectados, crearGrafo, especificadoresDe, leerAlias, resolver } from './grafo.ts';

describe('qué importa un archivo', () => {
  it('reconoce cada forma de importar y de reexportar', () => {
    const texto = [
      "import uno from './uno.ts';",
      "import { dos, type Tres } from '#dominio/dos.ts';",
      "import type { Cuatro } from '../cuatro.ts';",
      "import * as cinco from './cinco.ts';",
      "import seis, { siete } from './seis.ts';",
      "import './estilo.css';",
      "export * from './ocho.ts';",
      "export { nueve } from './nueve.ts';",
      "export type { Diez } from './diez.ts';",
      "export * as once from './once.ts';",
      "const doce = await import('./doce.ts');",
      "type Trece = typeof import('./trece.ts');",
      '/// <reference path="./catorce.d.ts" />',
      "import paquete from '../../package.json' with { type: 'json' };",
    ].join('\n');
    expect(especificadoresDe(texto)).toEqual([
      './uno.ts',
      '#dominio/dos.ts',
      '../cuatro.ts',
      './cinco.ts',
      './seis.ts',
      './estilo.css',
      './ocho.ts',
      './nueve.ts',
      './diez.ts',
      './once.ts',
      './doce.ts',
      './trece.ts',
      './catorce.d.ts',
      '../../package.json',
    ]);
  });

  it('una importación partida en varias líneas, aunque lleve comentarios con comillas o punto y coma', () => {
    const texto = "import {\n  a,\n  type B,\n  c as d,\n} from './varias.ts';";
    expect(especificadoresDe(texto)).toEqual(['./varias.ts']);

    const conComentarioDeLinea = "import {\n  // nota; ver 'ADR' y \"guía\"\n  b,\n} from './b.ts';";
    expect(especificadoresDe(conComentarioDeLinea)).toEqual(['./b.ts']);

    const conComentarioDeBloque = "import {\n  /* nota; 'cita' y \"otra\" */\n  c,\n} from './c.ts';";
    expect(especificadoresDe(conComentarioDeBloque)).toEqual(['./c.ts']);

    const astroConApostrofe = [
      "<p>Don't break</p>",
      '<script>',
      '  import {',
      '    // nota;',
      '    d,',
      "  } from './d.ts';",
      '</script>',
    ].join('\n');
    expect(especificadoresDe(astroConApostrofe)).toEqual(['./d.ts']);

    const conUrlYReferencia = [
      '/// <reference path="./tipos.d.ts" />',
      "// import { falso } from './falso.ts';",
      "const url = 'https://ejemplo.org';",
      "import { e } from './e.ts';",
    ].join('\n');
    expect(especificadoresDe(conUrlYReferencia)).toEqual(['./tipos.d.ts', './e.ts']);
  });

  it('en la cabecera y en los guiones de un .astro, y en un capítulo', () => {
    const astro = [
      '---',
      "import Nota from '#ui/editorial/Nota.astro';",
      '---',
      '<Nota />',
      '<script>',
      "  import { canal } from '#ui/armazon/canal.ts';",
      '</script>',
    ].join('\n');
    expect(especificadoresDe(astro)).toEqual(['#ui/editorial/Nota.astro', '#ui/armazon/canal.ts']);
    expect(especificadoresDe("import X from './x.astro';\n\n## Titular\n\n<X />")).toEqual(['./x.astro']);
  });

  it('las palabras sueltas no son importaciones', () => {
    expect(
      especificadoresDe("const desde = 'from';\nexport function from() {}\nconst i = 'import';"),
    ).toEqual([]);
  });
});

describe('a qué archivo apunta', () => {
  const alias = leerAlias({ '#dominio/*': './src/domain/*', '#ui/*': './src/ui/*' });
  const existentes = new Set([
    'src/domain/texto/marcado.ts',
    'src/domain/texto/indice.ts',
    'src/ui/editorial/Nota.astro',
    'src/ui/hoja.css',
    'src/domain/tipos/index.ts',
  ]);
  const existe = (ruta: string): boolean => existentes.has(ruta);

  it('con ruta relativa, con alias o sin extensión', () => {
    expect(resolver('./marcado.ts', 'src/domain/texto/indice.ts', existe, alias)).toBe(
      'src/domain/texto/marcado.ts',
    );
    expect(resolver('#ui/editorial/Nota.astro', 'src/pages/index.astro', existe, alias)).toBe(
      'src/ui/editorial/Nota.astro',
    );
    expect(resolver('../texto/marcado', 'src/domain/tipos/index.ts', existe, alias)).toBe(
      'src/domain/texto/marcado.ts',
    );
    expect(resolver('../tipos', 'src/domain/texto/indice.ts', existe, alias)).toBe(
      'src/domain/tipos/index.ts',
    );
    expect(resolver('#ui/hoja.css?url', 'src/pages/index.astro', existe, alias)).toBe('src/ui/hoja.css');
  });

  it('un paquete o un módulo de Node no es un archivo del proyecto', () => {
    expect(resolver('node:fs', 'a.ts', existe, alias)).toBeNull();
    expect(resolver('astro:content', 'a.ts', existe, alias)).toBeNull();
    expect(resolver('react', 'a.ts', existe, alias)).toBeNull();
    expect(resolver('#otro/x.ts', 'a.ts', existe, alias)).toBeNull();
  });

  it('un archivo que ya no existe se nombra igual, para saber quién lo usaba', () => {
    expect(resolver('./borrado.ts', 'src/domain/texto/indice.ts', existe, alias)).toBe(
      'src/domain/texto/borrado.ts',
    );
  });
});

describe('qué queda afectado por un cambio', () => {
  const alias = leerAlias({ '#dominio/*': './src/domain/*' });
  const grafo = crearGrafo(
    new Map([
      ['src/domain/a.ts', ''],
      ['src/domain/b.ts', "import { a } from './a.ts';"],
      ['src/domain/c.ts', "import { b } from '#dominio/b.ts';"],
      ['src/domain/c.prueba.ts', "import { c } from './c.ts';"],
      ['src/domain/suelto.ts', "import { nada } from './borrado.ts';"],
      ['src/domain/carpeta.ts', "import { nada } from './directorio';"],
      ['src/domain/ciclo-1.ts', "import './ciclo-2.ts';"],
      ['src/domain/ciclo-2.ts', "import './ciclo-1.ts';"],
    ]),
    alias,
  );

  it('lo que cambia y todo lo que depende de ello, directa o indirectamente', () => {
    expect([...afectados(grafo, ['src/domain/a.ts'])].sort()).toEqual([
      'src/domain/a.ts',
      'src/domain/b.ts',
      'src/domain/c.prueba.ts',
      'src/domain/c.ts',
    ]);
    expect([...afectados(grafo, ['src/domain/c.prueba.ts'])]).toEqual(['src/domain/c.prueba.ts']);
  });

  it('quien importaba un archivo borrado, también si era un índice de carpeta', () => {
    expect([...afectados(grafo, ['src/domain/borrado.ts'])].sort()).toEqual([
      'src/domain/borrado.ts',
      'src/domain/suelto.ts',
    ]);
    expect([...afectados(grafo, ['src/domain/directorio/index.ts'])].sort()).toEqual([
      'src/domain/carpeta.ts',
      'src/domain/directorio/index.ts',
    ]);
  });

  it('recuerda qué archivos forman el grafo, aunque nadie los importe', () => {
    expect(grafo.archivos.has('src/domain/a.ts')).toBe(true);
    expect(grafo.archivos.has('src/domain/c.prueba.ts')).toBe(true);
  });

  it('un ciclo no lo hace girar sin fin', () => {
    expect([...afectados(grafo, ['src/domain/ciclo-1.ts'])].sort()).toEqual([
      'src/domain/ciclo-1.ts',
      'src/domain/ciclo-2.ts',
    ]);
  });
});
