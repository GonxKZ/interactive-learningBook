/**
 * Los capítulos escritos, construidos una vez y mirados enteros.
 *
 * Ninguna figura se queda vacía: el texto habla de ellas, y quien lee buscaría algo que no está. Lo que
 * todavía no se puede enseñar lleva `EnObras.astro`, que dice qué habrá en su sitio. Y ningún texto enseña una
 * marca sin interpretar.
 */
import { readdir, readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { construir } from './construir.ts';
import { marcasSueltas } from './marcas.ts';

const CONTENIDO = new URL('../../contenido/', import.meta.url);

interface Figura {
  readonly atributos: string;
  readonly dentro: string;
}

const figurasDe = (html: string): readonly Figura[] =>
  [...html.matchAll(/<figure\b([^>]*)>(.*?)<\/figure>/gsu)].map(([, atributos = '', dentro = '']) => ({
    atributos,
    dentro,
  }));

/**
 * El código y las salidas de los ejemplos salen vacíos en un libro de prueba, que no lleva evidencia. En el de
 * verdad no puede pasar: un ejemplo que no existe detiene la construcción.
 */
const esDeEvidencia = ({ atributos }: Figura): boolean => /\sdata-(?:codigo|salida)=/u.test(atributos);

const textoDe = (html: string): string => html.replace(/<[^>]*>/gu, ' ').trim();

/** Lo que no se ve no cuenta: estilos, guiones, plantillas, comentarios y una figura escondida entera. */
function estaVacia({ atributos, dentro }: Figura): boolean {
  if (/\shidden(?:[\s=]|$)/u.test(atributos)) return true;
  const visible = dentro.replace(/<(style|script|template)\b.*?<\/\1>|<!--.*?-->/gsu, '');
  return !/<(?:svg|img|canvas|math|video)\b/u.test(visible) && textoDe(visible) === '';
}

/** Los capítulos escritos, por su carpeta y su archivo: «v2/procesos.mdx». */
async function capitulosEscritos(): Promise<Readonly<Record<string, string>>> {
  const rutas = (await readdir(CONTENIDO, { recursive: true })).filter((ruta) =>
    /^v[1-8]\/[^_][^/]*\.mdx$/u.test(ruta),
  );
  return Object.fromEntries(
    await Promise.all(
      rutas.map(async (ruta) => [ruta, await readFile(new URL(ruta, CONTENIDO), 'utf8')] as const),
    ),
  );
}

describe('los capítulos escritos', () => {
  /** El nombre de cada capítulo y su página. */
  let paginas: readonly (readonly [capitulo: string, html: string])[] = [];
  // Tarda más con cada capítulo que se escribe y con cada dibujo que entra: en GitHub, unos cinco minutos.
  beforeAll(async () => {
    const capitulos = await capitulosEscritos();
    const { bien, avisos, leer } = await construir('escritos', capitulos);
    expect(bien, avisos).toBe(true);
    paginas = await Promise.all(
      Object.keys(capitulos).map(async (ruta) => {
        const capitulo = basename(ruta, '.mdx');
        return [capitulo, await leer(`libro/${capitulo}/index.html`)] as const;
      }),
    );
    expect(paginas).not.toEqual([]);
  }, 900_000);

  it('no tienen ninguna figura vacía', () => {
    for (const [capitulo, html] of paginas) {
      const figuras = figurasDe(html).filter((figura) => !esDeEvidencia(figura));
      const vacias = figuras.filter(estaVacia).map(({ atributos }) => `${capitulo}: <figure${atributos}>`);
      expect(vacias).toEqual([]);

      // El aviso es para quien lee: ni un identificador.
      const avisos = figuras.filter(({ atributos }) => atributos.includes('data-en-obras'));
      for (const { dentro } of avisos) expect(textoDe(dentro)).toMatch(/^Aquí irá [^/#_]*\.$/u);
      for (const { dentro } of avisos) expect(textoDe(dentro)).not.toMatch(/\b(?:lam|dis|ins|sec|ec|rx)-/u);
    }
  });

  it('no enseñan ninguna marca sin interpretar', () => {
    const sueltos = paginas.flatMap(([capitulo, html]) =>
      marcasSueltas(html).map((trozo) => `${capitulo}: ${trozo}`),
    );
    expect(sueltos).toEqual([]);
  });
});

describe('una figura', () => {
  it('vacía se reconoce aunque lleve dentro cosas que no se ven', () => {
    const una = (dentro: string): boolean =>
      figurasDe(`<figure class="a">${dentro}</figure>`).every(estaVacia);
    expect(una('')).toBe(true);
    expect(una(' <div><style>.a { color: red }</style><!-- nada --></div>\n')).toBe(true);
    expect(una('<template><p>Escondido</p></template><script>1</script>')).toBe(true);
    expect(figurasDe('<figure id="a" hidden><p>Escondido</p></figure>').every(estaVacia)).toBe(true);
    expect(figurasDe('<figure data-hidden><p>A la vista</p></figure>').some(estaVacia)).toBe(false);
    expect(una('<svg viewBox="0 0 1 1"></svg>')).toBe(false);
    expect(una('<figcaption>Dos bits</figcaption>')).toBe(false);
  });
});
