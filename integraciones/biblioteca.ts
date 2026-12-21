/**
 * La biblioteca, comprobada antes de construir (ADR 0003, punto 3). Si algo no cuadra, no se construye.
 *
 *   pnpm build   comprueba los maestros, la instantánea y cada documento, y dice el modo
 *   pnpm dev     lo mismo al empezar, y además abre los documentos en /documentos/
 *
 * Las páginas abren la biblioteca por su cuenta, con otra copia de los módulos. El resultado de la
 * comprobación les llega en `ESTRATOS_BIBLIOTECA` (`abrirBiblioteca`), y así no se repite.
 */
import type { AstroIntegration, AstroIntegrationLogger } from 'astro';
import { documentosLegibles } from '../src/application/documentos/documentos.ts';
import { cargarBiblioteca, MODO_DE_LA_BIBLIOTECA } from '../src/infrastructure/biblioteca/biblioteca.ts';
import { comprobarBiblioteca } from '../src/infrastructure/biblioteca/completa.ts';
import type { Comprobacion } from '../src/infrastructure/biblioteca/completa.ts';
import { documentosEnDesarrollo } from '../servidor/desarrollo.ts';

const cifra = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });
const segundos = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

async function comprobar(logger: AstroIntegrationLogger): Promise<Comprobacion> {
  const empieza = performance.now();
  const comprobacion = await comprobarBiblioteca({ repositorio: process.cwd(), entorno: process.env });
  process.env[MODO_DE_LA_BIBLIOTECA] = comprobacion.modo;
  if (comprobacion.modo === 'instantanea') {
    logger.info('Sin la biblioteca en disco: se usa la instantánea y las páginas no abren documentos.');
  } else {
    const { archivos, leidos } = comprobacion;
    const tiempo = segundos.format((performance.now() - empieza) / 1000);
    logger.info(
      `Con la biblioteca: ${cifra.format(archivos)} documentos comprobados en ${tiempo} s, ${cifra.format(leidos)} leídos enteros.`,
    );
  }
  return comprobacion;
}

export function biblioteca(): AstroIntegration {
  let base = '/';
  return {
    name: 'estratos:biblioteca',
    hooks: {
      'astro:config:done': ({ config }) => {
        base = config.base;
      },
      'astro:build:start': async ({ logger }) => {
        await comprobar(logger);
      },
      'astro:server:setup': async ({ server, logger }) => {
        const comprobacion = await comprobar(logger);
        if (comprobacion.modo === 'instantanea') return;
        const { recursos } = await cargarBiblioteca(process.cwd(), 'completa');
        const documentos = { raiz: comprobacion.raiz, archivos: documentosLegibles(recursos) };
        server.middlewares.use(await documentosEnDesarrollo(base, documentos));
      },
    },
  };
}
