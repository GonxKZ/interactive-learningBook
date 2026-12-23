/**
 * Ejecuta en esta máquina las pruebas de `../pruebas.ts` y guarda en qué han acabado en `resultados.json`.
 *
 * El ensamblador sale de las mismas configuraciones que usa el modelo, así que los dos hacen lo mismo. Son
 * cuentas: el resultado no depende de la velocidad del procesador, y en cada ejecución cambia un poco.
 *
 * Uso:
 *   node pruebas/lab02/orden/maquina/generar.ts [rondas]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { columnasDe, registrosDe } from '#dominio/laboratorios/lab02/orden/modelo.ts';
import { enCodigo } from '#dominio/laboratorios/lab02/orden/textos.ts';
import type { Configuracion, Instruccion } from '#dominio/laboratorios/lab02/orden/tipos.ts';
import { PUBLICADAS } from '../pruebas.ts';

const cuenta = z.int().nonnegative();
export const esquemaDeResultados = z.object({
  procesador: z.string(),
  compilador: z.string(),
  rondas: cuenta,
  pruebas: z.array(
    z.object({
      id: z.string(),
      /** El programa de cada núcleo, para saber si lo que se ejecutó sigue siendo lo que hay en la escena. */
      programas: z.array(z.string()),
      finales: z.array(z.object({ valores: z.array(cuenta), veces: cuenta })),
    }),
  ),
});

const BASE = 4;

/** Lo que hace cada núcleo, en una línea: «x = 1; r1 = y». */
export const enTexto = (configuracion: Configuracion): string[] =>
  configuracion.programas.map((programa) =>
    programa.map((instruccion) => enCodigo(configuracion, instruccion)).join('; '),
  );

function enEnsamblador(instruccion: Instruccion): readonly string[] {
  switch (instruccion.tipo) {
    case 'escribir':
      return [`movl $${instruccion.valor}, %[v${instruccion.variable}]`];
    case 'leer':
      return [`movl %[v${instruccion.variable}], %[${instruccion.registro}]`];
    case 'barrera':
      return ['mfence'];
    case 'intercambiar':
      return [
        `movl $${instruccion.valor}, %%eax`,
        `xchgl %%eax, %[v${instruccion.variable}]`,
        ...(instruccion.registro === null ? [] : [`movl %%eax, %[${instruccion.registro}]`]),
      ];
  }
}

/** El `programa.h` de una configuración. */
export function escribirCabecera(configuracion: Configuracion): string {
  const { programas, variables, alFinal } = configuracion;
  const valores = programas.flat().flatMap((una) => ('valor' in una ? [una.valor] : []));
  if (valores.some((valor) => valor >= BASE)) throw new RangeError(`Los valores van del 0 al ${BASE - 1}`);
  const registros = programas.map(registrosDe);
  const hilos = programas.map((programa, h) => {
    const suyos = registros[h] ?? [];
    const lineas = programa.flatMap(enEnsamblador).map((linea) => `    "${linea}\\n\\t"`);
    const salidas = suyos.map((nombre) => `[${nombre}] "=&r"(${nombre})`).join(', ');
    const entradas = variables.map((_, v) => `[v${v}] "m"(v[${v}].valor)`).join(', ');
    return `static void hilo${h}(Celda *v, uint32_t *r) {
${suyos.map((nombre) => `  uint32_t ${nombre};\n`).join('')}  __asm__ volatile(
${lineas.join('\n')}
    : ${salidas} : ${entradas} : "eax", "memory");
${suyos.map((nombre, i) => `  r[${i}] = ${nombre};\n`).join('')}  (void)r;
}`;
  });
  return `enum { HILOS = ${programas.length}, VARIABLES = ${variables.length}, AL_FINAL = ${alFinal.length}, REGISTROS = ${Math.max(...registros.map((suyos) => suyos.length))} };
static const int registros_de[HILOS] = {${registros.map((suyos) => suyos.length).join(', ')}};
static const int al_final[AL_FINAL + 1] = {${[...alFinal, 0].join(', ')}};
${hilos.join('\n')}
static void (*const programa[HILOS])(Celda *, uint32_t *) = {${programas.map((_, h) => `hilo${h}`).join(', ')}};
`;
}

/** Los dígitos de un número en base 4, uno por columna. */
function enValores(final: number, columnas: number): number[] {
  return Array.from({ length: columnas }, (_, i) => Math.floor(final / BASE ** (columnas - 1 - i)) % BASE);
}

function principal(): void {
  const carpeta = dirname(fileURLToPath(import.meta.url));
  const rondas = Number(process.argv[2] ?? 20_000_000);
  const temporal = mkdtempSync(join(tmpdir(), 'estratos-orden-'));
  const procesador =
    /^model name\s*: (.+)$/mu.exec(readFileSync('/proc/cpuinfo', 'utf8'))?.[1] ?? 'desconocido';
  try {
    const pruebas = PUBLICADAS.map(({ id, configuracion }) => {
      const binario = join(temporal, id);
      writeFileSync(join(temporal, 'programa.h'), escribirCabecera(configuracion), 'utf8');
      execFileSync('gcc', [
        '-std=c23',
        '-O2',
        '-Wall',
        '-Wextra',
        '-Werror',
        '-pthread',
        `-I${temporal}`,
        join(carpeta, 'rondas.c'),
        '-o',
        binario,
      ]);
      // Los núcleos 1 a 4 son físicos y distintos: el 0 atiende más interrupciones que los demás.
      const nucleos = configuracion.programas.map((_, h) => String(h + 1));
      const salida = execFileSync(binario, [String(rondas), ...nucleos], { encoding: 'utf8' });
      const columnas = columnasDe(configuracion).length;
      const finales = z
        .array(z.tuple([cuenta, cuenta]))
        .parse(JSON.parse(salida))
        .map(([final, veces]) => ({ valores: enValores(final, columnas), veces }));
      process.stdout.write(
        `${id}: ${finales.map((uno) => `${uno.valores.join('')} ${uno.veces}`).join(' · ')}\n`,
      );
      return { id, programas: enTexto(configuracion), finales };
    });
    const compilador = execFileSync('gcc', ['--version'], { encoding: 'utf8' }).split('\n')[0] ?? '';
    const resultado = esquemaDeResultados.parse({ procesador, compilador, rondas, pruebas });
    writeFileSync(join(carpeta, 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`, 'utf8');
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal();
