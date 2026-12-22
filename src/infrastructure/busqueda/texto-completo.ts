/**
 * Buscar en todo lo que dicen las páginas, con Pagefind. Su índice se hace al construir el sitio
 * (`herramientas/busqueda/indexar.ts`) y se trae a trozos, solo los que hacen falta para lo que se busca.
 */
import type { Buscador, Fragmento, Hallazgo } from '#aplicacion/busqueda/buscador.ts';
import { elementoEn } from '#aplicacion/busqueda/destino.ts';

/** Un apartado de la página en el que está lo que se busca. */
interface ApartadoEncontrado {
  readonly title: string;
  readonly url: string;
  readonly excerpt: string;
  /** Cada palabra que coincide, con lo que cuenta: «electrones» mucho más que «en». */
  readonly weighted_locations: readonly { readonly balanced_score: number }[];
}

export interface PaginaEncontrada {
  readonly url: string;
  readonly meta: Readonly<Record<string, string>>;
  readonly excerpt: string;
  readonly sub_results: readonly ApartadoEncontrado[];
}

/** Lo que se usa de `pagefind.js`, que no trae sus tipos porque se genera con el sitio. */
export interface Pagefind {
  readonly options: (opciones: { readonly excerptLength: number }) => Promise<void>;
  readonly search: (
    texto: string,
  ) => Promise<{ readonly results: readonly { readonly data: () => Promise<PaginaEncontrada> }[] }>;
}

export function esPagefind(modulo: unknown): modulo is Pagefind {
  return (
    typeof modulo === 'object' &&
    modulo !== null &&
    'options' in modulo &&
    'search' in modulo &&
    typeof modulo.options === 'function' &&
    typeof modulo.search === 'function'
  );
}

const PALABRAS_DEL_EXTRACTO = 18;
/** Con el índice entero en la mano, abrir más páginas que estas solo retrasa las que se van a mirar. */
const MAXIMO_DE_PAGINAS = 6;

const ENTIDADES: Readonly<Record<string, string>> = {
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&amp;': '&',
};
const deshacerEntidades = (html: string): string =>
  html.replace(/&(?:lt|gt|quot|#39|amp);/gu, (entidad) => ENTIDADES[entidad] ?? entidad);

/** El extracto llega como HTML, con lo que coincide entre `<mark>` y `</mark>` y lo demás escapado. */
export function trocearExtracto(html: string): readonly Fragmento[] {
  return html
    .split(/<mark>(.*?)<\/mark>/u)
    .map((trozo, cual) => ({ texto: deshacerEntidades(trozo), coincide: cual % 2 === 1 }))
    .filter(({ texto }) => texto !== '');
}

const cuantoDice = ({ weighted_locations: palabras }: ApartadoEncontrado): number =>
  palabras.reduce((suma, { balanced_score: cuenta }) => suma + cuenta, 0);

/** El apartado que más dice de lo buscado. Contar coincidencias daría el que más repite «un» y «en». */
function comoHallazgo(
  { url, meta, excerpt, sub_results: apartados }: PaginaEncontrada,
  raiz: string,
): readonly Hallazgo[] {
  const pagina = meta['title'] ?? '';
  const propio = { title: pagina, url, excerpt, weighted_locations: [] };
  const mejor = apartados.reduce<ApartadoEncontrado>(
    (uno, otro) => (cuantoDice(otro) > cuantoDice(uno) ? otro : uno),
    propio,
  );
  const elemento = elementoEn(mejor.url, raiz);
  if (elemento === null) return [];
  return [
    {
      elemento,
      titulo: mejor.title,
      contexto: mejor.title === pagina ? '' : pagina,
      coincidencia: 'texto',
      extracto: trocearExtracto(mejor.excerpt),
    },
  ];
}

export function crearBuscadorDeTexto(traer: () => Promise<Pagefind>, raiz: string): Buscador {
  let traido: Promise<Pagefind> | null = null;
  const abrir = async (): Promise<Pagefind> => {
    traido ??= traer().then(async (pagefind) => {
      await pagefind.options({ excerptLength: PALABRAS_DEL_EXTRACTO });
      return pagefind;
    });
    try {
      return await traido;
    } catch (error) {
      traido = null;
      throw error;
    }
  };
  return {
    preparar: async () => {
      await abrir();
    },
    buscar: async ({ texto, maximo }) => {
      const { results } = await (await abrir()).search(texto);
      const paginas = await Promise.all(
        results.slice(0, Math.min(maximo, MAXIMO_DE_PAGINAS)).map((resultado) => resultado.data()),
      );
      return paginas.flatMap((pagina) => comoHallazgo(pagina, raiz));
    },
  };
}
