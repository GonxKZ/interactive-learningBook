/**
 * Un banco de pruebas para dibujar componentes `.astro` sin construir el sitio: los carga con la misma
 * configuración de Vite que usa Astro y los dibuja con su contenedor, con React para las piezas `.tsx`.
 *
 * Arrancarlo cuesta un segundo, así que cada archivo de pruebas abre uno y lo cierra al terminar.
 */
import { getViteConfig } from 'astro/config';
import { experimental_AstroContainer } from 'astro/container';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import type { SSRLoadedRendererValue } from 'astro';
import { createViteServer } from 'vitest/node';
import type * as ModuloDeAlcance from '../../src/ui/editorial/alcance.ts';
import type { Alcance, DatosDeEditorial } from '../../src/ui/editorial/alcance.ts';

export interface Dibujo {
  readonly props?: Record<string, unknown>;
  readonly slots?: Record<string, string>;
  /** Hace de `Astro.locals`: la llave con la que los componentes de una misma página se encuentran. */
  readonly locals?: object;
  readonly url?: string;
}

export interface Banco {
  readonly dibujar: (ruta: string, dibujo?: Dibujo) => Promise<string>;
  /**
   * Abre el alcance de una página con el mismo módulo que usan los componentes. El que importa la prueba
   * es otra copia, cargada por otro Vite, y los componentes no lo verían.
   */
  readonly abrirAlcance: (locals: object, pagina: string, datos: DatosDeEditorial) => Promise<Alcance>;
  readonly cerrar: () => Promise<void>;
}

function esComponente(valor: unknown): valor is AstroComponentFactory {
  return typeof valor === 'function';
}

function esRenderizador(valor: unknown): valor is SSRLoadedRendererValue {
  return typeof valor === 'object' && valor !== null && 'renderToStaticMarkup' in valor;
}

function esModuloDeAlcance(valor: unknown): valor is typeof ModuloDeAlcance {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    'abrirAlcance' in valor &&
    typeof valor.abrirAlcance === 'function'
  );
}

const porDefecto = (modulo: Record<string, unknown>): unknown => modulo['default'];

export async function abrirBanco(): Promise<Banco> {
  const configurar = getViteConfig(
    // Sin recarga en vivo: abre siempre el mismo puerto, y dos bancos a la vez chocan en él.
    { server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' },
    { logLevel: 'error' },
  );
  const configuracion = await configurar({ command: 'serve', mode: 'test' });
  // Y sin vigilar archivos: son miles, con los del sitio construido, y varios bancos a la vez agotan los que Linux deja
  // vigilar. Va aquí porque, al juntar configuraciones, Vite no hace caso de un `null`.
  const servidor = await createViteServer({
    ...configuracion,
    server: { ...configuracion.server, watch: null },
  });
  const contenedor = await experimental_AstroContainer.create();
  const react = porDefecto(await servidor.ssrLoadModule('@astrojs/react/server.js'));
  if (!esRenderizador(react)) throw new Error('No se ha podido cargar el dibujante de React.');
  contenedor.addServerRenderer({ name: '@astrojs/react', renderer: react });

  return {
    dibujar: async (ruta, { props = {}, slots = {}, locals = {}, url = 'https://libro.prueba/' } = {}) => {
      const componente = porDefecto(await servidor.ssrLoadModule(ruta));
      if (!esComponente(componente)) throw new Error(`${ruta} no es un componente de Astro.`);
      return contenedor.renderToString(componente, { props, slots, locals, request: new Request(url) });
    },
    abrirAlcance: async (locals, pagina, datos) => {
      const modulo = await servidor.ssrLoadModule('/src/ui/editorial/alcance.ts');
      if (!esModuloDeAlcance(modulo)) throw new Error('No se ha podido cargar el alcance.');
      return modulo.abrirAlcance(locals, pagina, datos);
    },
    cerrar: () => servidor.close(),
  };
}
