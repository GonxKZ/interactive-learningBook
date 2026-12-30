/** Pregunta a `rustc` por muchos programas de una vez, y dice qué errores da en cada uno y en qué línea. */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';

export interface ErrorDeRustc {
  /** `null` cuando `rustc` cuenta el error sin darle código. */
  readonly codigo: string | null;
  readonly linea: number;
  readonly mensaje: string;
}

/** Dónde está un error. Si cae dentro de una macro, como `vec!`, `expansion` dice desde dónde se la llamó. */
interface Lugar {
  readonly file_name: string;
  readonly line_start: number;
  readonly is_primary: boolean;
  readonly expansion?: { readonly span: Lugar } | null | undefined;
}
const Lugar: z.ZodType<Lugar> = z.lazy(() =>
  z.object({
    file_name: z.string(),
    line_start: z.number(),
    is_primary: z.boolean(),
    expansion: z.object({ span: Lugar }).nullish(),
  }),
);
const Aviso = z.object({
  message: z.string(),
  level: z.string(),
  code: z.object({ code: z.string() }).nullable(),
  spans: z.array(Lugar),
});

function lineaEn(archivo: string, lugar: Lugar): number | null {
  if (lugar.file_name === archivo) return lugar.line_start;
  return lugar.expansion ? lineaEn(archivo, lugar.expansion.span) : null;
}

const ORDEN = ['--edition', '2024', '--emit', 'metadata', '--error-format', 'json', '-A', 'warnings'];

/** Con la cuenta de siempre, o con la que `rustc` lleva dentro apagada. Para encenderla hay que forzarlo. */
export type Cuenta = 'usos' | 'polonius';
const CON_POLONIUS = { opciones: ['-Zpolonius=next'], entorno: { ...process.env, RUSTC_BOOTSTRAP: '1' } };

export const versionDeRustc = (): string =>
  spawnSync('rustc', ['--version'], { encoding: 'utf8' }).stdout.trim();

/** Compila un archivo y dice qué errores salen en él, cada uno en su línea. */
function compilar(codigo: string, que: 'lib' | 'bin', cuenta: Cuenta): readonly ErrorDeRustc[] {
  const { opciones, entorno } = cuenta === 'polonius' ? CON_POLONIUS : { opciones: [], entorno: process.env };
  const carpeta = mkdtempSync(join(tmpdir(), 'prestamos-'));
  const archivo = join(carpeta, 'todos.rs');
  try {
    writeFileSync(archivo, codigo);
    const { stderr } = spawnSync(
      'rustc',
      [...ORDEN, ...opciones, '--crate-type', que, archivo, '-o', join(carpeta, 'todos.rmeta')],
      { encoding: 'utf8', maxBuffer: 1 << 30, env: entorno },
    );
    return stderr.split('\n').flatMap((dicho) => {
      if (!dicho.startsWith('{')) return [];
      const { message, level, code, spans } = Aviso.parse(JSON.parse(dicho));
      const linea = spans.flatMap((span) => (span.is_primary ? (lineaEn(archivo, span) ?? []) : []))[0];
      return level !== 'error' || linea === undefined
        ? []
        : [{ codigo: code?.code ?? null, linea, mensaje: message }];
    });
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

/** Un programa suelto, tal como lo escribiría el lector. Si no tiene `main`, se le pone uno vacío detrás. */
export const preguntarPorUno = (programa: string, cuenta: Cuenta = 'usos'): readonly ErrorDeRustc[] =>
  compilar(/\bfn main\b/u.test(programa) ? programa : `${programa}\nfn main() {}\n`, 'bin', cuenta);

/** Cada programa va en su propio módulo. Los préstamos se comprueban función a función, y un error no tapa a otro. */
export function preguntarARustc(
  programas: readonly string[],
  cuenta: Cuenta = 'usos',
): readonly (readonly ErrorDeRustc[])[] {
  const empiezan: number[] = [];
  const lineas = ['#![allow(warnings)]'];
  programas.forEach((programa, cual) => {
    lineas.push(`mod p${cual} {`);
    empiezan.push(lineas.length);
    lineas.push(...programa.split('\n'), '}');
  });
  const errores: ErrorDeRustc[][] = programas.map(() => []);
  for (const error of compilar(`${lineas.join('\n')}\n`, 'lib', cuenta)) {
    const cual = empiezan.findLastIndex((empieza) => empieza < error.linea);
    errores[cual]?.push({ ...error, linea: error.linea - (empiezan[cual] ?? 0) });
  }
  return errores;
}
