/**
 * La construcción con la biblioteca y sin ella. Aquí solo se mira si sigue adelante, qué cuenta y qué
 * enlaza; que cada documento es el suyo se prueba en `src/infrastructure/biblioteca/`.
 */
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { construir, SIN_BIBLIOTECA } from './construir.ts';
import type { Construccion } from './construir.ts';

const CAPITULOS = { 'v1/uno.mdx': '## Uno\n\nUn capítulo.' };
/** Una dirección bajo `/documentos/`, en un enlace o en los datos de un programa de la página. */
const LLEVA_A_UN_DOCUMENTO = /["'=(]\/documentos\//u;

describe('sin la biblioteca en disco', () => {
  const nombre = 'sin-biblioteca';
  const dist = fileURLToPath(new URL(`../../.cache/construccion/${nombre}/dist/`, import.meta.url));
  let construccion: Construccion;

  beforeAll(async () => {
    construccion = await construir(nombre, CAPITULOS, SIN_BIBLIOTECA);
  }, 300_000);

  it('el libro se construye con la instantánea, y se dice', () => {
    expect(construccion.bien, construccion.avisos).toBe(true);
    expect(construccion.registro).toContain('Sin la biblioteca en disco');
  });

  it('cada página se describe, para quien la encuentra en un buscador', async () => {
    const paginas = (await readdir(dist, { recursive: true })).filter((archivo) =>
      archivo.endsWith('index.html'),
    );
    expect(paginas.length).toBeGreaterThan(1800);
    const calladas: string[] = [];
    for (const pagina of paginas) {
      const html = await readFile(join(dist, pagina), 'utf8');
      const dice = /<meta name="description" content="([^"]*)"/u.exec(html)?.[1] ?? '';
      if (dice.trim() === '') calladas.push(pagina);
    }
    // El capítulo de esta prueba no está en el plan, que es de donde sale su pregunta.
    expect(calladas.slice(0, 10), `son ${calladas.length}`).toEqual(['libro/uno/index.html']);
  });

  it('ninguna página lleva a un documento: solo se abren en la máquina que los tiene', async () => {
    const archivos = await readdir(dist, { recursive: true });
    const paginas = archivos.filter((archivo) => /\.(?:html|json|js)$/u.test(archivo));
    // Hay una página por obra. Si faltasen, aquí no se miraría nada.
    expect(archivos.filter((archivo) => /^biblioteca.+\.html$/u.test(archivo)).length).toBeGreaterThan(1800);
    const enlazan: string[] = [];
    for (const pagina of paginas) {
      if (LLEVA_A_UN_DOCUMENTO.test(await readFile(join(dist, pagina), 'utf8'))) enlazan.push(pagina);
    }
    expect(enlazan).toEqual([]);
  });
});

describe('con una biblioteca que no es la del libro', () => {
  let rota = '';

  beforeAll(async () => {
    rota = await mkdtemp(join(tmpdir(), 'estratos-biblioteca-'));
    await writeFile(join(rota, 'CATALOGO_MAESTRO.json'), '{}');
  });

  afterAll(() => rm(rota, { recursive: true, force: true }));

  it('la construcción se detiene y dice por qué', async () => {
    const { bien, registro } = await construir('biblioteca-rota', CAPITULOS, { BIBLIOTECA_RAIZ: rota });
    expect(bien).toBe(false);
    expect(registro).toContain('La biblioteca no se puede abrir');
    expect(registro).toContain('Falta GRAFO_RELACIONAL_Y_CRONOLOGIA.json en la biblioteca.');
  });
});
