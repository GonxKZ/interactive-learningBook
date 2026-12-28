/**
 * pnpm rendimiento [página…] [opciones]
 *
 * Mide cuánto tarda en abrirse y en responder el libro construido, y cuánto código lleva, y lo compara con sus límites.
 * Termina con código 1 si alguna página se pasa, y con 2 si no ha podido medir. Los números dependen de la máquina: los
 * que valen son los de GitHub, que es siempre la misma (`gh workflow run rendimiento.yml`).
 *
 *   pnpm rendimiento                       unas cuantas páginas de cada clase
 *   pnpm rendimiento /libro/raft/          solo esa
 *
 * Opciones: --veces 3  --raiz dist  --informe reports/rendimiento  --json
 */
import { existsSync } from 'node:fs';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { servir } from '../../servidor/servidor.ts';
import { abrirMedidor } from './navegador/rendimiento.ts';
import { enTabla, incumplidos } from './nucleo/presupuestos.ts';
import type { Medida } from './nucleo/presupuestos.ts';

/** Una de cada clase, y de los capítulos, uno corriente, los dos que más llevan dentro y uno que empieza por una lámina. */
const DE_CADA_CLASE = [
  '/',
  '/volumenes/1/',
  '/libro/raft/',
  '/libro/dram/',
  '/libro/coherencia/',
  '/libro/ordenar/',
  '/glosario/',
  '/biblioteca/',
];

async function principal(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      veces: { type: 'string', default: '3' },
      raiz: { type: 'string', default: 'dist' },
      informe: { type: 'string', default: 'reports/rendimiento' },
      json: { type: 'boolean', default: false },
    },
  });
  const veces = Number(values.veces);
  if (!Number.isInteger(veces) || veces < 1)
    throw new Error('--veces es un número entero, de uno en adelante');
  if (!existsSync(values.raiz))
    throw new Error(`No existe «${values.raiz}»: construye antes el libro con pnpm build`);
  const paginas = positionals.length > 0 ? positionals : DE_CADA_CLASE;
  const faltan = paginas.filter((pagina) => !existsSync(join(values.raiz, pagina, 'index.html')));
  if (faltan.length > 0) throw new Error(`No están en el libro construido: ${faltan.join(', ')}`);

  const servidor = await servir({ sitio: values.raiz, puerto: 0, documentos: null });
  const medidor = await abrirMedidor();
  const medidas: Medida[] = [];
  await mkdir(values.informe, { recursive: true });
  try {
    await servidor.calentar();
    for (const pagina of paginas) {
      medidas.push(await medidor.medir(servidor.origen, pagina, veces));
      // Se guarda sobre la marcha: si falla una página, no se pierden las demás.
      await writeFile(join(values.informe, 'medidas.json'), `${JSON.stringify(medidas, null, 2)}\n`);
      if (!values.json) console.log(`medida ${pagina}`);
    }
  } finally {
    await medidor.cerrar();
    await servidor.cerrar();
  }
  const tabla = enTabla(medidas);
  const resumen = process.env['GITHUB_STEP_SUMMARY'];
  if (resumen !== undefined && resumen !== '') await appendFile(resumen, `${tabla}\n`);
  console.log(values.json ? JSON.stringify(medidas) : tabla);
  for (const { pagina, detalles } of medidas)
    if (!values.json) console.log(`${pagina}\n  ${detalles.join('\n  ')}`);
  const mal = medidas.flatMap((medida) =>
    incumplidos(medida).map((uno) => ({ ...uno, pagina: medida.pagina })),
  );
  for (const { pagina, que, limite, sale } of mal)
    console.error(`${pagina}: ${que}, ${sale}; el límite es ${limite}`);
  return mal.length === 0 ? 0 : 1;
}

try {
  process.exitCode = await principal();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
}
