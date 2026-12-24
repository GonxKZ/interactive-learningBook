/** Dibuja las hojas de momentos (`hoja.tsx`) y las sirve en la propia máquina, para medirlas en Chrome. */
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { globSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getViteConfig } from 'astro/config';
import { createViteServer } from 'vitest/node';
import { servirCarpeta } from '../../herramientas/auditoria/navegador/servidor.ts';
import { esIdInstrumento, esIdMesa } from '../../src/domain/compartido/identificadores.ts';
import type { IdMotor } from '../../src/domain/compartido/identificadores.ts';
import type * as ModuloDeHoja from '../../src/ui/laboratorio/revision/hoja.tsx';
import { abrirDibujante, capituloDeLaminas } from './en-el-libro.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

/** Las mesas y los instrumentos que ya tienen dibujo, y el de muestra. */
export const dibujadas: readonly IdMotor[] = [
  ...globSync('src/ui/{instrumentos/*,laboratorios/*/*}/Vista.tsx', { cwd: RAIZ })
    .map((ruta) => ruta.replace(/^src\/ui\/(?:instrumentos|laboratorios)\/|\/Vista\.tsx$/gu, ''))
    .filter((id) => esIdMesa(id) || esIdInstrumento(id))
    .sort(),
  'ins-muestra',
  'ins-formas',
];

const esModuloDeHoja = (modulo: object): modulo is typeof ModuloDeHoja =>
  'hojaDeMomentos' in modulo &&
  typeof modulo.hojaDeMomentos === 'function' &&
  'escenasDe' in modulo &&
  typeof modulo.escenasDe === 'function';

interface Lugar {
  readonly origen: string;
  readonly pagina: string;
}

export interface Hojas {
  /** Dibuja la hoja de una mesa, con todos sus momentos o solo con algunos, y dice en qué página está. */
  readonly dibujar: (mesa: IdMotor, cuales?: ReadonlySet<number>) => Promise<Lugar>;
  /** Pone en un libro la lámina de cada una de sus escenas, y dice en qué página está. */
  readonly ponerEnElLibro: (mesa: IdMotor) => Promise<Lugar>;
  readonly cerrar: () => Promise<void>;
}

export async function abrirHojas(): Promise<Hojas> {
  const configurar = getViteConfig(
    { server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' },
    { logLevel: 'error' },
  );
  const configuracion = await configurar({ command: 'serve', mode: 'test' });
  // Durante una prueba no cambia ningún archivo, y vigilarlos todos agota los que deja vigilar el sistema. Se quita
  // después de juntar la configuración, porque Vite no hace caso de un `null` antes.
  const vite = await createViteServer({
    ...configuracion,
    server: { ...configuracion.server, watch: null },
  });
  const modulo = await vite.ssrLoadModule('/src/ui/laboratorio/revision/hoja.tsx');
  if (!esModuloDeHoja(modulo)) throw new Error('No se han podido cargar las hojas');
  const carpeta = await mkdtemp(join(tmpdir(), 'hojas-'));
  await symlink(join(RAIZ, 'public/fuentes'), join(carpeta, 'fuentes'));
  const servidor = await servirCarpeta(carpeta);
  const dibujar = await abrirDibujante(vite);
  const guardar = async (lugar: string, html: string): Promise<Lugar> => {
    await mkdir(join(carpeta, lugar), { recursive: true });
    await writeFile(join(carpeta, lugar, 'index.html'), html);
    return { origen: servidor.origen, pagina: `/${lugar}/` };
  };
  return {
    dibujar: async (mesa, cuales) =>
      guardar(
        join(mesa, cuales === undefined ? 'todos' : 'algunos'),
        await modulo.hojaDeMomentos(mesa, cuales),
      ),
    ponerEnElLibro: async (mesa) =>
      guardar(join(mesa, 'libro'), await capituloDeLaminas(dibujar, mesa, await modulo.escenasDe(mesa))),
    cerrar: async () => {
      await servidor.cerrar();
      await vite.close();
      await rm(carpeta, { recursive: true });
    },
  };
}
