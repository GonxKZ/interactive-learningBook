/**
 * Al construir, el libro no puede tener hilos sueltos: si los tiene, la construcción se detiene y dice
 * cuáles, con su línea. En desarrollo solo se avisa en la consola, y se vuelve a leer el contenido cuando
 * cambia un archivo del que sale. Ver docs/adr/0013-lectura-sin-huecos.md
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { olvidarContenido } from '#infra/contenido/generacion.ts';
import { vigilarContenido } from '#infra/contenido/vigilancia.ts';

/** Al guardar varios archivos seguidos se comprueba una sola vez, cuando ha pasado este rato en calma. */
const CALMA = 400;

const ORDEN = join('herramientas', 'contenido', 'comprobar.ts');

/** Las pruebas de la construcción hacen libros de cuatro líneas, sin plan, con sus propios capítulos. */
const esUnLibroDePrueba = (): boolean => process.env['ESTRATOS_CAPITULOS'] !== undefined;

export interface Comprobacion {
  readonly bien: boolean;
  /** Lo mismo que lee en su terminal quien ejecuta `pnpm contenido:comprobar`. */
  readonly texto: string;
}

/**
 * Va en un proceso aparte. Astro carga su configuración con un ejecutor de módulos que cierra antes de
 * construir, y a partir de ahí la configuración ya no puede importar nada, tampoco los datos del libro.
 */
export async function comprobarElLibro(proyecto: string, libro = proyecto): Promise<Comprobacion> {
  const proceso = spawn(process.execPath, [join(proyecto, ORDEN), '--raiz', libro], { cwd: proyecto });
  const trozos: string[] = [];
  for (const flujo of [proceso.stdout, proceso.stderr]) {
    flujo.setEncoding('utf8').on('data', (trozo: string) => trozos.push(trozo));
  }
  const codigo = await new Promise<number | null>((listo, fallo) => {
    proceso.on('error', fallo).on('close', listo);
  });
  return { bien: codigo === 0, texto: trozos.join('').trim() };
}

export function contenido(): AstroIntegration {
  let proyecto = process.cwd();
  return {
    name: 'estratos:contenido',
    hooks: {
      'astro:config:done': ({ config }) => {
        proyecto = fileURLToPath(config.root);
      },
      'astro:build:start': async ({ logger }) => {
        if (esUnLibroDePrueba()) return;
        const { bien, texto } = await comprobarElLibro(proyecto);
        if (!bien) throw new Error(`El libro tiene hilos sueltos.\n\n${texto}`);
        logger.info(texto);
      },
      'astro:server:setup': ({ server, logger }) => {
        // Las pruebas levantan servidores que no vigilan archivos. Ahí el aviso no lo lee nadie, y cada comprobación
        // pide casi un gigabyte: con seis a la vez, GitHub apagaba la máquina.
        if (server.config.server.watch === null) return;
        let espera: NodeJS.Timeout | undefined;
        const avisar = async (): Promise<void> => {
          const { bien, texto } = await comprobarElLibro(proyecto);
          if (!bien) logger.warn(`Aquí solo se avisa, pero al construir esto detiene.\n\n${texto}`);
        };
        const avisarLuego = (): void => {
          if (esUnLibroDePrueba()) return;
          clearTimeout(espera);
          espera = setTimeout(() => void avisar(), CALMA);
        };
        vigilarContenido(server.config.root, server.watcher, {
          olvidar: () => {
            olvidarContenido();
            avisarLuego();
          },
          recargar: () => {
            server.ws.send({ type: 'full-reload' });
          },
        });
        avisarLuego();
      },
    },
  };
}
