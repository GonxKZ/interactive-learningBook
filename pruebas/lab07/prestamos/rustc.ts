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

const ORDEN = [
  '--edition',
  '2024',
  '--crate-type',
  'lib',
  '--emit',
  'metadata',
  '--error-format',
  'json',
  '-A',
  'warnings',
];

export const versionDeRustc = (): string =>
  spawnSync('rustc', ['--version'], { encoding: 'utf8' }).stdout.trim();

/** Cada programa va en su propio módulo. Los préstamos se comprueban función a función, y un error no tapa a otro. */
export function preguntarARustc(programas: readonly string[]): readonly (readonly ErrorDeRustc[])[] {
  const carpeta = mkdtempSync(join(tmpdir(), 'prestamos-'));
  const archivo = join(carpeta, 'todos.rs');
  const empiezan: number[] = [];
  const lineas = ['#![allow(warnings)]'];
  programas.forEach((programa, cual) => {
    lineas.push(`mod p${cual} {`);
    empiezan.push(lineas.length);
    lineas.push(...programa.split('\n'), '}');
  });
  try {
    writeFileSync(archivo, `${lineas.join('\n')}\n`);
    const { stderr } = spawnSync('rustc', [...ORDEN, archivo, '-o', join(carpeta, 'todos.rmeta')], {
      encoding: 'utf8',
      maxBuffer: 1 << 30,
    });
    const errores: ErrorDeRustc[][] = programas.map(() => []);
    for (const linea of stderr.split('\n')) {
      if (!linea.startsWith('{')) continue;
      const { message, level, code, spans } = Aviso.parse(JSON.parse(linea));
      const donde = spans.flatMap((span) => (span.is_primary ? (lineaEn(archivo, span) ?? []) : []))[0];
      if (level !== 'error' || donde === undefined) continue;
      const cual = empiezan.findLastIndex((empieza) => empieza < donde);
      errores[cual]?.push({
        codigo: code?.code ?? null,
        linea: donde - (empiezan[cual] ?? 0),
        mensaje: message,
      });
    }
    return errores;
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}
