/**
 * La biblioteca tal como la enseñan las páginas: con la historia que tiene texto propio. La usan el sitio y
 * `pnpm contenido:comprobar`, para que la orden no dé por bueno un hito que no tiene página.
 */
import { historiaPublica } from '#aplicacion/historia/publica.ts';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import comparaciones from '#datos/textos/comparaciones.json' with { type: 'json' };
import recorridos from '#datos/textos/recorridos.json' with { type: 'json' };
import respuestas from '#datos/textos/respuestas.json' with { type: 'json' };
import titulos from '#datos/textos/titulos.json' with { type: 'json' };

const TEXTOS = { ...titulos, ...respuestas, ...comparaciones, ...recorridos };

export const conHistoriaPublica = (biblioteca: Biblioteca): Biblioteca => ({
  ...biblioteca,
  hipergrafo: historiaPublica(biblioteca, TEXTOS),
});
