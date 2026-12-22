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

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

/** Las mesas y los instrumentos que ya tienen dibujo, y el de muestra. */
export const dibujadas: readonly IdMotor[] = [
  ...globSync('src/ui/{instrumentos/*,laboratorios/*/*}/Vista.tsx', { cwd: RAIZ })
    .map((ruta) => ruta.replace(/^src\/ui\/(?:instrumentos|laboratorios)\/|\/Vista\.tsx$/gu, ''))
    .filter((id) => esIdMesa(id) || esIdInstrumento(id))
    .sort(),
  'ins-muestra',
];

const esModuloDeHoja = (modulo: object): modulo is typeof ModuloDeHoja =>
  'hojaDeMomentos' in modulo && typeof modulo.hojaDeMomentos === 'function';

export interface Hojas {
  /** Dibuja la hoja de una mesa, con todos sus momentos o solo con algunos, y dice en qué página está. */
  readonly dibujar: (
    mesa: IdMotor,
    cuales?: ReadonlySet<number>,
  ) => Promise<{ readonly origen: string; readonly pagina: string }>;
  readonly cerrar: () => Promise<void>;
}

export async function abrirHojas(): Promise<Hojas> {
  const configurar = getViteConfig(
    { server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' },
    { logLevel: 'error' },
  );
  const vite = await createViteServer(await configurar({ command: 'serve', mode: 'test' }));
  const modulo = await vite.ssrLoadModule('/src/ui/laboratorio/revision/hoja.tsx');
  if (!esModuloDeHoja(modulo)) throw new Error('No se han podido cargar las hojas');
  const carpeta = await mkdtemp(join(tmpdir(), 'hojas-'));
  await symlink(join(RAIZ, 'public/fuentes'), join(carpeta, 'fuentes'));
  const servidor = await servirCarpeta(carpeta);
  return {
    dibujar: async (mesa, cuales) => {
      const lugar = join(mesa, cuales === undefined ? 'todos' : 'algunos');
      await mkdir(join(carpeta, lugar), { recursive: true });
      await writeFile(join(carpeta, lugar, 'index.html'), await modulo.hojaDeMomentos(mesa, cuales));
      return { origen: servidor.origen, pagina: `/${lugar}/` };
    },
    cerrar: async () => {
      await servidor.cerrar();
      await vite.close();
      await rm(carpeta, { recursive: true });
    },
  };
}
