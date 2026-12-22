/**
 * `pnpm servir [--puerto 4322]`: el libro ya construido y, si la biblioteca está en disco, sus documentos.
 * Solo para esta máquina. Ver `servidor.ts` y docs/guias/servidor.md
 */
import { arrancar } from './arrancar.ts';

const { servidor } = await arrancar({
  argumentos: process.argv.slice(2),
  entorno: process.env,
  repositorio: process.cwd(),
  decir: console.log,
});
if (servidor === null) process.exitCode = 1;
else {
  for (const aviso of ['SIGINT', 'SIGTERM'] as const) process.once(aviso, () => void servidor.cerrar());
  await servidor.calentar();
}
