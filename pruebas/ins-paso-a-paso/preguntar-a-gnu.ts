import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/** Sin las extensiones de los últimos procesadores, en las que `add` puede llevar tres registros. */
const PROCESADOR = 'generic64+ibt';

/** Con qué se ha preguntado: la primera línea de `as --version`, y las opciones. */
export const quienContesta = (): string =>
  `${execFileSync('as', ['--version'], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } }).split('\n')[0] ?? ''}, as -march=${PROCESADOR}`;

/** Pasa un texto por `as`. Devuelve los bytes de cada renglón y los renglones de los que se queja. */
function pasar(renglones: readonly string[]): {
  readonly bytes: ReadonlyMap<number, string>;
  readonly quejas: ReadonlySet<number>;
} {
  const carpeta = mkdtempSync(path.join(tmpdir(), 'ensamblado-'));
  try {
    const fuente = path.join(carpeta, 'a.s');
    writeFileSync(fuente, `${renglones.join('\n')}\n`);
    // La lista de as dice qué bytes salen de cada línea, y así no hay que adivinar dónde se parte.
    const { stderr } = spawnSync(
      'as',
      [`-march=${PROCESADOR}`, `-aln=${fuente}.lst`, '--listing-lhs-width=8', fuente, '-o', `${fuente}.o`],
      { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' }, maxBuffer: 2 ** 28 },
    );
    const quejas = new Set(
      [...stderr.matchAll(/a\.s:(\d+): (?:Error|Warning):/gu)].map(([, renglon]) => Number(renglon)),
    );
    const bytes = new Map<number, string>();
    for (const renglon of readFileSync(`${fuente}.lst`, 'utf8').split('\n')) {
      const [, cual = '', suyos = ''] =
        /^\s*(\d+) [\da-f?]{4} ([\dA-F ]+?)(?:\s+\t|\t|$)/u.exec(renglon) ?? [];
      if (cual !== '' && !bytes.has(Number(cual))) {
        bytes.set(Number(cual), suyos.replaceAll(' ', '').toLowerCase());
      }
    }
    return { bytes, quejas };
  } finally {
    rmSync(carpeta, { recursive: true });
  }
}

/** Lo que separa los renglones de un caso. */
export const SEPARA = ' ; ';

/**
 * Los bytes que da `as` a la primera línea de cada caso, o `null` si no la admite. Un aviso también cuenta como que no:
 * sale cuando ha tenido que recortar un número. En cada caso, la etiqueta se llama `aqui`.
 */
export function preguntarAGnu(casos: readonly string[]): readonly (string | null)[] {
  const enRenglones = (elegidos: readonly string[]): readonly (readonly string[])[] =>
    elegidos.map((caso, cual) => caso.replaceAll('aqui', `aqui${cual}`).split(SEPARA));
  const principios = (partes: readonly (readonly string[])[]): readonly number[] => {
    let siguiente = 1;
    return partes.map(({ length }) => (siguiente += length) - length);
  };
  // Con un solo error, as no acaba de colocar los demás: primero se apartan los que no admite.
  const todos = enRenglones(casos);
  const { quejas } = pasar(todos.flat());
  const donde = principios(todos);
  const admitidos = casos.filter((_, cual) => !quejas.has(donde[cual] ?? 0));
  const suyos = enRenglones(admitidos);
  const { bytes, quejas: tardias } = pasar(suyos.flat());
  if (tardias.size > 0) throw new Error(`as se queja también de ${[...tardias].join(', ')}`);
  const porCaso = new Map(
    principios(suyos).map((renglon, cual) => [admitidos[cual] ?? '', bytes.get(renglon) ?? '?']),
  );
  return casos.map((caso) => porCaso.get(caso) ?? null);
}
