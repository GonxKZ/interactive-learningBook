/** Los enlaces del sitio construido que no llevan a ninguna parte. */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Una página del sitio, por su dirección: «/glosario/tlb/». */
export type Paginas = ReadonlyMap<string, string>;

/** Un enlace roto: a dónde quería ir y las páginas en las que está. */
export interface Roto {
  readonly destino: string;
  readonly falta: 'la página' | 'el punto de la página';
  readonly en: readonly string[];
}

/** Lo que no se pinta como HTML: ahí un `href` es texto. */
const APARTE = /<(script|style)\b[^>]*>.*?<\/\1>|<!--.*?-->/gsu;
const DESTINO = /<(?:a|area|link|img|script|source|use|image)\b[^>]*?\s(?:href|src)="([^"]*)"/gu;
const conLetras = (texto: string): string =>
  texto.replaceAll('&#38;', '&').replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");

/**
 * `archivos` son todos los del sitio, por su dirección; `paginas`, los que son HTML. Una dirección sin
 * esquema se resuelve desde la página en la que está, como hace el navegador.
 */
export function enlacesRotos(paginas: Paginas, archivos: ReadonlySet<string>): readonly Roto[] {
  const puntos = new Map<string, ReadonlySet<string>>();
  const puntosDe = (direccion: string): ReadonlySet<string> => {
    const conocidos = puntos.get(direccion);
    if (conocidos !== undefined) return conocidos;
    const ids = new Set(
      [...(paginas.get(direccion) ?? '').matchAll(/\s(?:id|name)="([^"]+)"/gu)].map(([, id = '']) =>
        conLetras(id),
      ),
    );
    puntos.set(direccion, ids);
    return ids;
  };

  const rotos = new Map<string, { readonly falta: Roto['falta']; readonly en: Set<string> }>();
  for (const [pagina, html] of paginas) {
    for (const [, crudo = ''] of html.replace(APARTE, '').matchAll(DESTINO)) {
      const url = new URL(conLetras(crudo), `https://estratos.invalid${pagina}`);
      if (url.host !== 'estratos.invalid') continue;
      const camino = decodeURIComponent(url.pathname);
      const punto = decodeURIComponent(url.hash.slice(1));
      const direccion = paginas.has(`${camino}/`) ? `${camino}/` : camino;
      const falta = !(paginas.has(direccion) || archivos.has(camino))
        ? 'la página'
        : punto !== '' && paginas.has(direccion) && !puntosDe(direccion).has(punto)
          ? 'el punto de la página'
          : null;
      if (falta === null) continue;
      const destino = `${camino}${punto === '' ? '' : `#${punto}`}`;
      const roto = rotos.get(destino) ?? { falta, en: new Set() };
      roto.en.add(pagina);
      rotos.set(destino, roto);
    }
  }
  return [...rotos]
    .map(([destino, { falta, en }]) => ({ destino, falta, en: [...en].sort() }))
    .sort((a, b) => (a.destino < b.destino ? -1 : 1));
}

/** Lee un sitio construido. Un `index.html` es la página de su carpeta. */
export async function leerSitio(
  dist: string,
): Promise<{ readonly paginas: Paginas; readonly archivos: ReadonlySet<string> }> {
  const nombres = (await readdir(dist, { recursive: true, withFileTypes: true }))
    .filter((entrada) => entrada.isFile())
    .map(({ parentPath, name }) => join(parentPath, name).slice(dist.length));
  const paginas = new Map<string, string>();
  for (const nombre of nombres) {
    if (nombre.endsWith('.html'))
      paginas.set(nombre.replace(/(^|\/)index\.html$/u, '$1'), await readFile(join(dist, nombre), 'utf8'));
  }
  return { paginas, archivos: new Set(nombres) };
}

export const contarRotos = (rotos: readonly Roto[]): readonly string[] =>
  rotos.map(
    ({ destino, falta, en }) =>
      `${destino}: falta ${falta}; lo enlaza ${en[0] ?? ''}${en.length > 1 ? ` y ${en.length - 1} más` : ''}`,
  );
