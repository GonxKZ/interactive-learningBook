/**
 * Ningún enlace del libro lleva a una página que no existe, ni a un punto que no está en su página. Se mira en el
 * sitio entero, el que deja `pnpm build` en `dist`: es lo que se construye justo antes de estas pruebas.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { contarRotos, enlacesRotos, leerSitio } from './enlaces.ts';

const DIST = fileURLToPath(new URL('../../dist', import.meta.url));
/** Los abre `pnpm servir` desde la biblioteca, en la máquina que la tiene. No están en el sitio. */
const DE_LA_BIBLIOTECA = '/documentos/';

describe('buscar enlaces rotos', () => {
  const rotos = (paginas: Readonly<Record<string, string>>, archivos: readonly string[] = []) =>
    contarRotos(enlacesRotos(new Map(Object.entries(paginas)), new Set(archivos)));

  it('encuentra la página que falta y dice quién la enlaza', () => {
    expect(
      rotos({
        '/': '<a href="/historia/c/">C</a> <a href="libro/">Libro</a>',
        '/libro/': '<a class="ed-hito" href="../historia/c/">C</a>',
      }),
    ).toEqual(['/historia/c/: falta la página; lo enlaza / y 1 más']);
  });

  it('encuentra el punto que falta, en la misma página y en otra', () => {
    expect(
      rotos({
        '/': '<h2 id="uno">1</h2> <a href="#uno">1</a> <a href="#dos">2</a> <a href="/libro/#tres">3</a>',
        '/libro/': '<h2 id="tr&#39;es">3</h2> <a href="#tr\'es">3</a>',
      }),
    ).toEqual([
      '/#dos: falta el punto de la página; lo enlaza /',
      '/libro/#tres: falta el punto de la página; lo enlaza /',
    ]);
  });

  it('un archivo del sitio vale, con sus letras y su consulta', () => {
    expect(
      rotos(
        {
          '/': '<img src="/a%C3%B1o.svg"> <script src="/_astro/x.js?v=1"></script> <a href="/buscar?q=a&amp;b=c">b</a>',
          '/buscar/': '',
        },
        ['/año.svg', '/_astro/x.js'],
      ),
    ).toEqual([]);
  });

  it('no mira lo que sale del sitio ni lo que está dentro de un guion', () => {
    expect(
      rotos({
        '/': '<a href="https://example.org/nada">x</a><a href="mailto:a@example.org">y</a><script>`<a href="/no/">`</script><!-- <a href="/no/"> -->',
      }),
    ).toEqual([]);
  });
});

describe.runIf(existsSync(DIST) || process.env['CI'] !== undefined)('los enlaces del libro', () => {
  it('llevan todos a algún sitio', async () => {
    const { paginas, archivos } = await leerSitio(DIST);
    expect(paginas.size).toBeGreaterThan(2000);
    const rotos = enlacesRotos(paginas, archivos).filter(
      ({ destino }) => !destino.startsWith(DE_LA_BIBLIOTECA),
    );
    expect(contarRotos(rotos)).toEqual([]);
  });
});
