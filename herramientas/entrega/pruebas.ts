/**
 * Pasa las pruebas a las que llega lo que cambia una rama, y dice qué se queda sin mirar. Se queja de cada lámina, cada
 * simulador y cada figura que cambia y de la que no haya pasado ninguna.
 *
 *   node herramientas/entrega/pruebas.ts        todas. En GitHub, si son muchas, dice en cuántas máquinas se reparten
 *   node herramientas/entrega/pruebas.ts 2/3    las que le tocan a la segunda de tres
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cambiadosDesde } from '../calidad/elegir.ts';
import { leerParte } from '../calidad/reparto.ts';
import type { Parte } from '../calidad/reparto.ts';
import { leerArchivos } from './alcance.ts';
import { cuantasMaquinas, encargar, parteDe, titulosDe } from './encargo.ts';
import type { SinMirar, Tanda } from './encargo.ts';
import { leerInforme, loQueFalta, miradoEnBalde } from './informe.ts';
import type { Vuelta } from './informe.ts';

const VITEST = 'node_modules/.bin/vitest';
/** Lo que puede tardar una prueba larga con otras tres al lado. */
const PLAZO = '--testTimeout=240000';

function contar({ que, pruebas, cosas }: Tanda): string {
  const archivos = `${String(pruebas.length)} ${pruebas.length === 1 ? 'archivo' : 'archivos'} de pruebas`;
  return `${que}: ${archivos}${cosas.length === 0 ? '' : `, con ${String(cosas.length)} de uno en uno`}`;
}

function pasar(tanda: Tanda, { parte }: Parte): Vuelta {
  const { que, pruebas, cosas, familia, conMilCasos } = tanda;
  const carpeta = mkdtempSync(join(tmpdir(), 'entrega-'));
  const informe = join(carpeta, 'informe.json');
  const porTitulo =
    familia === null || familia.porVariable ? [] : ['-t', titulosDe(cosas, familia.nombre, parte === 1)];
  console.log(`::group::${que}`);
  const { status } = spawnSync(
    VITEST,
    [
      'run',
      ...pruebas,
      ...porTitulo,
      PLAZO,
      '--reporter=default',
      '--reporter=json',
      `--outputFile.json=${informe}`,
    ],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        ...(conMilCasos ? { CASOS: '1000' } : {}),
        ...(familia?.porVariable === true ? { MESAS_DE_LA_MUTACION: cosas.join(',') } : {}),
      },
    },
  );
  console.log('::endgroup::');
  const pasadas = existsSync(informe)
    ? leerInforme(JSON.parse(readFileSync(informe, 'utf8')), process.cwd())
    : [];
  rmSync(carpeta, { recursive: true, force: true });
  return { tanda, bien: status === 0, pasadas };
}

/** Lo que no ha mirado nadie se dice también en la página de la ejecución, para que no haya que abrir el registro. */
function decirSinMirar(sinMirar: readonly SinMirar[]): void {
  if (sinMirar.length === 0) return;
  const renglones = sinMirar.map(({ que, porque }) => `${que}: ${porque}`);
  console.log(['Sin mirar:', ...renglones].join('\n  '));
  if (process.env['GITHUB_ACTIONS'] === 'true')
    console.log(`::notice title=Sin mirar::${renglones.join('%0A')}`);
}

function quejarse(faltan: readonly string[]): void {
  for (const una of faltan) console.log(`✗ ${una}`);
  if (faltan.length > 0) process.exitCode = 1;
}

if (import.meta.main) {
  const [cual] = process.argv.slice(2);
  const encargo = encargar(cambiadosDesde('origin/main'), leerArchivos(), existsSync);
  const { tandas, sinNada, sinMirar, soloPor, seMiraAlgo } = encargo;
  const maquinas = cuantasMaquinas(tandas);
  const salida = process.env['GITHUB_OUTPUT'];
  if (cual === undefined) {
    decirSinMirar(sinMirar);
    quejarse(sinNada.map((una) => `${una}: no tiene montaje ni relatos, y ninguna prueba pasa por ella`));
    if (!seMiraAlgo) quejarse(['nada de lo que cambia lo mira esta comprobación']);
    for (const tanda of tandas) console.log(contar(tanda));
  }
  if (cual === undefined && maquinas > 1 && salida !== undefined) {
    console.log(`Se reparten en ${String(maquinas)} máquinas.`);
    appendFileSync(salida, `partes=${JSON.stringify(Array.from({ length: maquinas }, (_, i) => i + 1))}\n`);
  } else {
    const parte = cual === undefined ? { parte: 1, de: 1 } : leerParte(cual);
    const vueltas = parteDe(tandas, parte.parte, parte.de).map((tanda) => pasar(tanda, parte));
    decirSinMirar(miradoEnBalde(soloPor, vueltas));
    quejarse(loQueFalta(vueltas));
  }
}
