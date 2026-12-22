/**
 * Comprueba que `pnpm rapido` no da por bueno nada que rechace la comprobación entera. En un árbol de
 * trabajo aparte, que borra al acabar, siembra defectos de uno en uno y compara lo que dice cada una.
 *
 *   node herramientas/calidad/contraste-rapido.ts                     los de `defectos-sembrados.ts`
 *   node herramientas/calidad/contraste-rapido.ts --azar 10           y diez cambios al azar
 *   node herramientas/calidad/contraste-rapido.ts --parte 2/6         la segunda sexta parte
 *   node herramientas/calidad/contraste-rapido.ts --solo contraste    los que tengan eso en el nombre
 *
 * De un cambio al azar no se sabe quién debería verlo, así que se pasa entero todo lo que la rápida haya
 * dado por bueno. Son varios minutos por cambio: está pensado para la CI.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { crearAzar, tirarEntero } from '../../src/domain/azar/azar.ts';
import type { Azar } from '../../src/domain/azar/azar.ts';
import { cambiarAlAzar } from './cambios-al-azar.ts';
import { DEFECTOS } from './defectos-sembrados.ts';
import type { Defecto, Taller } from './defectos-sembrados.ts';
import { FILAS } from './rapido/pasos.ts';
import { leerParte } from './reparto.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

const git = (carpeta: string, ...argumentos: readonly string[]): string =>
  execFileSync('git', argumentos, { cwd: carpeta, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();

interface Salida {
  readonly bien: boolean;
  readonly texto: string;
}

function lanzar(carpeta: string, orden: string, argumentos: readonly string[]): Salida {
  const { status, stdout, stderr } = spawnSync(orden, argumentos, {
    cwd: carpeta,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    // La misma semilla para las dos, porque si no una prueba de propiedades podría fallar solo en una. Es la de los PR.
    env: { ...process.env, SEMILLA: process.env['SEMILLA'] ?? '20261216' },
  });
  return { bien: status === 0, texto: `${stdout}${stderr}` };
}

const rapida = (carpeta: string): Salida => lanzar(carpeta, 'node', ['herramientas/calidad/rapido.ts']);
const entera = (carpeta: string, [paso, ...argumentos]: readonly string[]): Salida =>
  lanzar(carpeta, 'pnpm', ['run', paso ?? '', ...argumentos]);

/** Los pasos que `pnpm rapido` ha rechazado. */
const rechazados = (texto: string): ReadonlySet<string> =>
  new Set([...texto.matchAll(/^✗ (\S+) \(/gmu)].map(([, paso = '']) => paso));

function crearTaller(carpeta: string): Taller {
  return {
    leer: (ruta) => readFileSync(join(carpeta, ruta), 'utf8'),
    escribir: (ruta, texto) => {
      mkdirSync(dirname(join(carpeta, ruta)), { recursive: true });
      writeFileSync(join(carpeta, ruta), texto);
    },
    borrar: (ruta) => {
      rmSync(join(carpeta, ruta));
    },
    buscar: (patron) =>
      git(carpeta, 'ls-files')
        .split('\n')
        .filter((ruta) => patron.test(ruta))
        .sort(),
  };
}

function* azaroso(semilla: number, cuantos: number): Generator<Defecto> {
  let azar: Azar = crearAzar(semilla);
  for (let i = 0; i < cuantos; i += 1) {
    const { valor, azar: siguiente } = tirarEntero(azar, 0, 2 ** 31);
    azar = siguiente;
    yield { nombre: `al azar ${valor}`, sembrar: cambiarAlAzar(valor), loVe: [''] };
  }
}

/** Lo que falla en la comprobación entera y la rápida ha dado por bueno. */
function seEscapan(carpeta: string, defecto: Defecto, vistos: ReadonlySet<string>): readonly string[] {
  const [paso] = defecto.loVe;
  if (paso !== '') {
    if (entera(carpeta, defecto.loVe).bien) throw new Error('la comprobación entera ya no lo ve');
    return vistos.has(paso) ? [] : [paso];
  }
  return FILAS.flat().filter((otro) => !vistos.has(otro) && !entera(carpeta, [otro]).bien);
}

function contrastar(carpeta: string, defectos: readonly Defecto[]): boolean {
  let bien = true;
  for (const defecto of defectos) {
    git(carpeta, 'checkout', '-q', '--', '.');
    git(carpeta, 'clean', '-fdq');
    try {
      defecto.sembrar(crearTaller(carpeta));
      const cambio = git(carpeta, 'status', '--porcelain').split('\n').slice(0, 3).join(' ');
      if (cambio === '') throw new Error('no ha cambiado nada');
      const inicio = performance.now();
      const { bien: verde, texto } = rapida(carpeta);
      const segundos = Math.round((performance.now() - inicio) / 1000);
      const vistos = rechazados(texto);
      if (!verde && vistos.size === 0) throw new Error(`rapido no ha terminado:\n${texto.slice(-2000)}`);
      const escapan = seEscapan(carpeta, defecto, vistos);
      const dice = vistos.size === 0 ? 'verde' : [...vistos].join(', ');
      if (escapan.length === 0) {
        console.log(`✓ ${defecto.nombre} (${cambio}): ${dice}, ${segundos} s`);
      } else {
        bien = false;
        console.error(`✗ ${defecto.nombre} (${cambio}): ${dice}, pero falla ${escapan.join(', ')}`);
      }
    } catch (error) {
      bien = false;
      console.error(`✗ ${defecto.nombre}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return bien;
}

function principal(): boolean {
  const { values } = parseArgs({
    options: {
      parte: { type: 'string', default: '1/1' },
      azar: { type: 'string', default: '0' },
      semilla: { type: 'string', default: '1' },
      solo: { type: 'string', default: '' },
    },
  });
  const { parte, de } = leerParte(values.parte);
  const defectos = [...DEFECTOS, ...azaroso(Number(values.semilla), Number(values.azar))]
    .filter(({ nombre }) => nombre.includes(values.solo))
    .filter((_, indice) => indice % de === parte - 1);

  const comun = git(RAIZ, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  const carpeta = join(dirname(comun), '.worktrees', `contraste-${process.pid}`);
  git(RAIZ, 'worktree', 'add', '-q', '--detach', carpeta, 'HEAD');
  try {
    const instalar = lanzar(carpeta, 'pnpm', [
      'install',
      '--frozen-lockfile',
      '--prefer-offline',
      '--silent',
    ]);
    if (!instalar.bien) throw new Error(instalar.texto);
    const base = rapida(carpeta);
    if (!base.bien) throw new Error(`Sin ningún defecto ya falla:\n${base.texto.slice(-4000)}`);
    console.log(`Sin defectos, en verde. ${defectos.length} que sembrar.`);
    return contrastar(carpeta, defectos);
  } finally {
    git(RAIZ, 'worktree', 'remove', '--force', carpeta);
  }
}

process.exitCode = principal() ? 0 : 1;
