/**
 * Crea las mismas listas de números con GCC, G++, `rustc` y HotSpot, lee su memoria y la compara con la de
 * la mesa. Guarda en `medidas.json` lo que ha salido, para que la CI lo compruebe sin compiladores.
 *
 *     node pruebas/lab06/una-lista-de-numeros/medir.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { escribirTipo } from '#dominio/laboratorios/lab06/comun/opcion.ts';
import type { EscalarDeRust, TipoDeValor } from '#dominio/laboratorios/lab06/comun/opcion.ts';
import { tipoDeLista } from '#dominio/laboratorios/lab06/una-lista-de-numeros/nombres.ts';
import type { Lista } from '#dominio/laboratorios/lab06/una-lista-de-numeros/tipos.ts';
import { MONTON_DE_JAVA } from '../llamar-sin-saber-a-quien/casos.ts';
import { casosDe, SEMILLA, TIPOS, VARIANTES } from './casos.ts';
import type { Caso } from './casos.ts';
import { huellaDe, imagenDe, sinLoQueNoSignifica } from './imagen.ts';

const carpeta = mkdtempSync(join(tmpdir(), 'lab06-listas-'));
const correr = (orden: string, argumentos: readonly string[], entrada = ''): string =>
  execFileSync(orden, argumentos, {
    cwd: carpeta,
    encoding: 'utf8',
    input: entrada,
    maxBuffer: 1 << 28,
    stdio: ['pipe', 'pipe', 'inherit'],
  });
const version = (orden: string): string => correr(orden, ['--version']).split('\n')[0]?.trim() ?? '';
const fuente = (archivo: string): string =>
  readFileSync(new URL(`programas/${archivo}`, import.meta.url), 'utf8');

/** Cómo se crea cada tipo a partir de un número. */
const CREAR: Readonly<Record<Exclude<EscalarDeRust, '&u8'>, string>> = {
  u8: 'n as u8',
  u32: 'n as u32',
  i32: 'n as i32',
  u64: 'n as u64',
  f64: 'n as f64',
  bool: 'n != 0',
  char: 'char::from_u32(n as u32).unwrap()',
  NonZeroU32: 'NonZeroU32::new(n as u32).unwrap()',
};

function brazoDe(tipo: TipoDeValor): string {
  let escalar = tipo;
  let opciones = 0;
  for (; typeof escalar !== 'string'; escalar = escalar.opcion) opciones += 1;
  const nombre = escribirTipo(tipo);
  // `None` es siempre el `Option` de fuera; los de dentro llevan algo.
  const envolver = (dentro: string): string =>
    opciones === 0
      ? `n.map(|n| ${dentro}).unwrap()`
      : `n.map(|n| ${'Some('.repeat(opciones - 1)}${dentro}${')'.repeat(opciones - 1)})`;
  return escalar === '&u8'
    ? `"${nombre}" => referencias::<${nombre}>(&numeros, &orden, &mut ajenos, |n| ${envolver('n')}),`
    : `"${nombre}" => valores::<${nombre}>(&numeros, |n| ${envolver(CREAR[escalar])}),`;
}

const escribirCaso = ({ configuracion: { numeros }, orden }: Caso): string =>
  [numeros.length, ...orden, ...numeros.map((numero) => numero ?? '-')].join(' ');

writeFileSync(join(carpeta, 'lista.c'), fuente('lista.c'));
writeFileSync(join(carpeta, 'lista.cpp'), fuente('lista.cpp'));
writeFileSync(join(carpeta, 'Listas.java'), fuente('Listas.java'));
writeFileSync(
  join(carpeta, 'lista.rs'),
  fuente('lista.rs').replace('// CASOS', TIPOS.map(brazoDe).join('\n')),
);
correr('gcc', ['-std=c23', '-O2', '-w', 'lista.c', '-o', 'lista-c']);
correr('g++', ['-std=c++23', '-O2', '-w', 'lista.cpp', '-o', 'lista-cpp']);
correr('javac', ['-nowarn', '-XDignore.symbol.file', 'Listas.java']);
correr('rustc', ['--edition=2024', '-O', '-Ccodegen-units=1', 'lista.rs', '-o', 'lista-rs']);

function medir(lista: Lista, casos: readonly Caso[]): readonly (readonly string[])[] {
  const partir = (salida: string): readonly string[] =>
    salida
      .trimEnd()
      .split('\n')
      .map((linea) => linea.replace(/^iguales ?$/u, 'iguales -'));
  switch (lista.lenguaje) {
    case 'c':
    case 'cpp':
      return casos.map((caso) => partir(correr(`./lista-${lista.lenguaje}`, [], escribirCaso(caso))));
    case 'rust':
      return casos.map((caso) =>
        partir(correr('./lista-rs', [], `${escribirTipo(lista.tipo)} ${escribirCaso(caso)}`)).slice(1),
      );
    case 'java': {
      const entrada = casos.map((caso) => `${lista.guarda} ${escribirCaso(caso)}\n`).join('');
      return partir(correr('java', [MONTON_DE_JAVA, 'Listas'], entrada)).map((linea) =>
        linea.replace(/iguales $/u, 'iguales -').split('|'),
      );
    }
  }
}

const HERRAMIENTA = { c: version('gcc'), cpp: version('g++'), java: version('java'), rust: version('rustc') };
const huellas: string[] = [];
const resumen = VARIANTES.map((lista, indice) => {
  const casos = casosDe(lista, indice);
  const respuestas = medir(lista, casos);
  let palabras = 0;
  let distintas = 0;
  casos.forEach((caso, cual) => {
    const modelo = imagenDe(caso);
    const medida = sinLoQueNoSignifica(respuestas[cual] ?? [], modelo);
    palabras += medida.length;
    huellas.push(huellaDe(medida));
    if (huellaDe(medida) === huellaDe(modelo)) return;
    distintas += 1;
    if (distintas > 1) return;
    modelo.forEach((linea, posicion) => {
      if (linea !== medida[posicion])
        process.stdout.write(`  modelo ${linea}   medido ${medida[posicion] ?? 'nada'}\n`);
    });
  });
  const tipo = tipoDeLista(lista);
  process.stdout.write(`${tipo}: ${casos.length} listas, ${palabras} líneas, ${distintas} distintas\n`);
  return {
    tipo,
    herramienta: HERRAMIENTA[lista.lenguaje],
    listas: casos.length,
    lineas: palabras,
    distintas,
  };
});

/** Las instrucciones que leen la memoria en el último código de C2 de cada bucle. */
function lecturasDe(volcado: string, bucle: string): readonly string[] {
  const partes = volcado
    .split(/^=+ C2-compiled nmethod =+$/mu)
    .slice(1)
    .filter((parte) =>
      new RegExp(`Compiled method \\(c2\\)\\s+\\d+\\s+\\d+\\s+[^%]*?Listas::${bucle}`, 'u').test(parte),
    );
  const maquina = /\[MachCode\]([\s\S]*?)\[\/MachCode\]/u.exec(partes.at(-1) ?? '')?.[1] ?? '';
  const octetos = [...maquina.matchAll(/^\s*0x[0-9a-f]+: ([0-9a-f |]+)$/gmu)]
    .map(([, linea = '']) => linea.replace(/[ |]/gu, ''))
    .join('');
  writeFileSync(join(carpeta, 'octetos.bin'), Buffer.from(octetos, 'hex'));
  const opciones = ['-D', '-b', 'binary', '-mi386:x86-64', '-M', 'intel', '--no-show-raw-insn'];
  return correr('objdump', [...opciones, 'octetos.bin'])
    .split('\n')
    .map((linea) => linea.split('\t').at(-1)?.trim().replace(/\s+/gu, ' ') ?? '')
    .filter((linea) => /^(?:mov|movsxd|cmp) .*(?:\*4\+0x10|\+0x8|\+0xc|,0x[0-9a-f]{5})\]?$/u.test(linea));
}
const imprimir = ['sumarCajas', 'sumarEnteros'].flatMap((bucle) => [
  `-XX:CompileCommand=dontinline,Listas::${bucle}`,
  `-XX:CompileCommand=print,Listas::${bucle}`,
]);
const volcado = correr('java', [MONTON_DE_JAVA, '-XX:CompileCommand=quiet', ...imprimir, 'Listas', 'sumar']);
const lecturas = {
  cajas: lecturasDe(volcado, 'sumarCajas').slice(0, 12),
  enteros: lecturasDe(volcado, 'sumarEnteros').slice(0, 12),
};
process.stdout.write(`${JSON.stringify(lecturas, null, 1)}\n`);
rmSync(carpeta, { recursive: true });
writeFileSync(
  new URL('medidas.json', import.meta.url),
  JSON.stringify({ semilla: SEMILLA, resumen, lecturas, huellas }),
);
