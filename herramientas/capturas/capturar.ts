/**
 * Rehace las imágenes de la documentación, en claro y en oscuro, con el libro servido en esta máquina.
 *
 *   pnpm build && pnpm servir              en una terminal
 *   pnpm capturas [memoria …]              en otra
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { capturar, type Tema } from './camara.ts';
import { GUIONES } from './guiones.ts';

const CARPETA = new URL('../../docs/imagenes/', import.meta.url);
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { servidor: { type: 'string', default: 'http://127.0.0.1:4322' }, tema: { type: 'string' } },
});
const desconocidos = positionals.filter((id) => !GUIONES.some((guion) => guion.id === id));
if (desconocidos.length > 0) {
  console.error(
    `No hay ninguna captura «${desconocidos.join('», «')}». Hay: ${GUIONES.map(({ id }) => id).join(', ')}`,
  );
  process.exit(64);
}

mkdirSync(CARPETA, { recursive: true });
const temas = (['claro', 'oscuro'] as const).filter(
  (tema) => values.tema === undefined || values.tema === tema,
);
const guardar = async (
  nombre: string,
  tema: Tema,
  que: Promise<{ readonly bytes: Uint8Array; readonly cuantos: number }>,
) => {
  const { bytes, cuantos } = await que;
  const archivo = `${nombre}${tema === 'oscuro' ? '-oscuro' : ''}.webp`;
  writeFileSync(new URL(archivo, CARPETA), bytes);
  console.log(
    `${archivo}  ${(bytes.length / 1024).toFixed(0)} kB  ${String(cuantos)} ${cuantos === 1 ? 'imagen' : 'fotogramas'}`,
  );
};
for (const { id, hacer, ...pedido } of GUIONES) {
  if (positionals.length > 0 && !positionals.includes(id)) continue;
  await Promise.all(
    temas.map((tema) =>
      guardar(id, tema, capturar({ ...pedido, tema, servidor: values.servidor, guion: hacer })),
    ),
  );
}
