/**
 * Contraste de la mesa `prediccion`. Se repite con `node pruebas/lab02/prediccion/contrastar.ts`. Necesita
 * GCC y Valgrind.
 *
 * 1. Compila tres programas (`victimas.c`), los ejecuta y graba todos sus saltos condicionales, más de un
 *    millón en cada uno.
 * 2. Pasa cada traza por nuestros predictores y por `referencia.c`, escrita aparte. Tienen que coincidir todas
 *    las apuestas, una por una.
 * 3. Cuenta los saltos y los fallos de cada programa con Cachegrind, que lleva dentro un predictor de
 *    16 384 contadores que no hemos escrito nosotros. Tienen que salir los mismos números.
 *
 * Valgrind traduce el programa a trozos antes de ejecutarlo. Si dos saltos seguidos van al mismo sitio
 * (`if (a || b)`), los junta en uno, y entonces Lackey apunta instrucciones que no se ejecutaron y
 * Cachegrind cuenta un salto donde había dos. En la criba de primos eran 182 014 saltos de más en la traza.
 * `--vex-guest-chase=no` lo impide, y los dos ven los saltos del programa.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import {
  EL_DE_CACHEGRIND,
  PREDICTORES_CONTRASTADOS,
  argumentosDe,
  comoCachegrind,
  nombreDe,
  pasarTraza,
} from './predictores.ts';
import type { Pasada } from './predictores.ts';

const AQUI = import.meta.dirname;
const PROGRAMAS = [
  { numero: 1, que: 'Ordenar 24 000 números y buscar 20 000 por mitades' },
  { numero: 2, que: 'Criba de primos y longitudes de la sucesión de Collatz' },
  { numero: 3, que: 'Separar en palabras, números y signos un texto inventado' },
] as const;
const OPCIONES =
  '-O1 -fno-if-conversion -fno-if-conversion2 -ffreestanding -nostdlib -static -no-pie -fno-stack-protector'.split(
    ' ',
  );
const SIN_JUNTAR_SALTOS = '--vex-guest-chase=no';
const SALTOS_DE_LA_CORTA = 3000;

const ejecutar = (orden: string, argumentos: readonly string[]): string =>
  execFileSync(orden, argumentos, {
    encoding: 'utf8',
    maxBuffer: 2 ** 28,
    stdio: ['ignore', 'pipe', 'inherit'],
  });

const leerTraza = (ruta: string): Uint32Array => {
  const bytes = readFileSync(ruta);
  return new Uint32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
};

const Referencia = z.string().transform((salida) => {
  const [saltos, fallos, huella = ''] = salida.trim().split(' ');
  return { saltos: Number(saltos), fallos: Number(fallos), huella };
});

/** Los saltos condicionales y sus fallos según Cachegrind, y su versión. */
function contarConCachegrind(programa: string): { readonly saltos: number; readonly fallos: number } {
  const informe = ejecutar('valgrind', [
    '--tool=cachegrind',
    '--cache-sim=no',
    '--branch-sim=yes',
    SIN_JUNTAR_SALTOS,
    '--cachegrind-out-file=/dev/null',
    '--log-fd=1',
    programa,
  ]);
  const cifra = (linea: string): number => {
    const hallada = new RegExp(`${linea}:.*?\\(\\s*([\\d,]+) cond`, 'u').exec(informe);
    if (hallada?.[1] === undefined) throw new Error(`Cachegrind no dice «${linea}»`);
    return Number(hallada[1].replaceAll(',', ''));
  };
  return { saltos: cifra('Branches'), fallos: cifra('Mispredicts') };
}

const iguales = (una: Pasada, otra: Pasada): boolean =>
  una.saltos === otra.saltos && una.fallos === otra.fallos && una.huella === otra.huella;

function contrastar(carpeta: string): number {
  const en = (nombre: string): string => path.join(carpeta, nombre);
  for (const nombre of ['grabar', 'referencia'])
    ejecutar('gcc', ['-O2', '-Wall', '-Wextra', '-Werror', path.join(AQUI, `${nombre}.c`), '-o', en(nombre)]);
  for (const { numero } of PROGRAMAS)
    ejecutar('gcc', [
      ...OPCIONES,
      '-Wall',
      '-Wextra',
      '-Werror',
      `-DPROGRAMA=${String(numero)}`,
      path.join(AQUI, 'victimas.c'),
      '-o',
      en(`programa-${String(numero)}`),
    ]);
  let diferencias = 0;
  const programas = PROGRAMAS.map(({ numero, que }) => {
    const programa = en(`programa-${String(numero)}`);
    const ruta = en(`traza-${String(numero)}`);
    const [instrucciones] = ejecutar('bash', [
      '-o',
      'pipefail',
      '-c',
      `valgrind --tool=lackey --trace-mem=yes ${SIN_JUNTAR_SALTOS} --log-fd=1 "$1" | "$2" "$3" "$1"`,
      '_',
      programa,
      en('grabar'),
      ruta,
    ]).split(' ');
    const traza = leerTraza(ruta);
    const predictores = PREDICTORES_CONTRASTADOS.map((predictor) => {
      const nuestro = pasarTraza(predictor, traza);
      const suyo = Referencia.parse(ejecutar(en('referencia'), [ruta, ...argumentosDe(predictor)]));
      const coincide = iguales(nuestro, suyo);
      if (!coincide) diferencias += 1;
      process.stdout.write(
        `${coincide ? '=' : '≠'} ${nombreDe(predictor)}: ${String(nuestro.fallos)} y ${String(suyo.fallos)}\n`,
      );
      return { predictor: nombreDe(predictor), fallos: nuestro.fallos, coincide };
    });
    const deCachegrind = contarConCachegrind(programa);
    const { saltos, fallos } = pasarTraza(EL_DE_CACHEGRIND, traza, comoCachegrind);
    const coincide = saltos === deCachegrind.saltos && fallos === deCachegrind.fallos;
    if (!coincide) diferencias += 1;
    process.stdout.write(
      `${coincide ? '=' : '≠'} Cachegrind en ${que}: ${String(fallos)} y ${String(deCachegrind.fallos)} de ${String(saltos)}\n`,
    );
    return {
      que,
      instrucciones: Number(instrucciones),
      saltos,
      predictores,
      cachegrind: { ...deCachegrind, nuestros: { saltos, fallos }, coincide },
    };
  });

  // Un trozo corto se guarda con sus respuestas para repetir la comparación sin compiladores.
  const corta = leerTraza(en('traza-3')).slice(0, 2 * SALTOS_DE_LA_CORTA);
  writeFileSync(en('corta'), corta);
  const respuestas = PREDICTORES_CONTRASTADOS.map((predictor) =>
    Referencia.parse(ejecutar(en('referencia'), [en('corta'), ...argumentosDe(predictor)])),
  );
  const sitios = [
    ...new Set(
      Array.from(
        { length: SALTOS_DE_LA_CORTA },
        (_, orden) => `${String(corta[2 * orden])} ${String((corta[2 * orden + 1] ?? 0) % 2 ** 31)}`,
      ),
    ),
  ];
  const pasos = Array.from({ length: SALTOS_DE_LA_CORTA }, (_, orden) => {
    const resultado = corta[2 * orden + 1] ?? 0;
    const sitio = sitios.indexOf(`${String(corta[2 * orden])} ${String(resultado % 2 ** 31)}`);
    return `${sitio.toString(36)}${resultado >= 2 ** 31 ? 'S' : 'N'}`;
  });
  writeFileSync(
    path.join(AQUI, 'traza-corta.json'),
    `${JSON.stringify({ sitios: sitios.map((sitio) => sitio.split(' ').map(Number)), pasos: pasos.join(' '), respuestas })}\n`,
  );
  const [compilador = ''] = ejecutar('gcc', ['--version']).split('\n');
  writeFileSync(
    path.join(AQUI, 'resultados.json'),
    `${JSON.stringify({ orden: 'node pruebas/lab02/prediccion/contrastar.ts', compilador, valgrind: ejecutar('valgrind', ['--version']).trim(), opciones: OPCIONES.join(' '), diferencias, programas }, null, 2)}\n`,
  );
  return diferencias;
}

const carpeta = mkdtempSync(path.join(tmpdir(), 'estratos-prediccion-'));
try {
  process.exitCode = contrastar(carpeta) === 0 ? 0 : 1;
} finally {
  rmSync(carpeta, { recursive: true, force: true });
}
