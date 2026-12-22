/**
 * Repite el contraste de la mesa de traducción y guarda el resumen y una muestra en `resultados.json`.
 *
 *   node pruebas/lab03/traduccion/generar.ts [accesos en miles, 1000 por omisión]
 *
 * Compila `mmu.c` y `traductor.c`, que inventan tablas y direcciones, y compara el motor con lo que dicen.
 * El primero necesita un procesador x86-64 con virtualización y permiso para usar /dev/kvm.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import type { IdDeArquitectura } from '#dominio/laboratorios/lab03/traduccion/arquitecturas.ts';
import { comparar, crearLector, type Atajos, type Conjunto } from './comparar.ts';

const AQUI = import.meta.dirname;
const SEMILLA = 20_261_216;
const ACCESOS_POR_CONJUNTO = 50;
const CONJUNTOS_EN_LA_MUESTRA = 5;
const VECES_CON_LA_VIEJA = 100_000;
const CON_ATAJOS: Atajos = { tlb1: 4, tlb2: 8, cacheDeNiveles: 4 };
const SIN_ATAJOS: Atajos = { tlb1: 0, tlb2: 0, cacheDeNiveles: 0 };

interface Origen {
  readonly nombre: string;
  readonly arquitectura: IdDeArquitectura;
  readonly programa: 'mmu' | 'traductor';
  readonly argumentos: (conjuntos: number) => readonly string[];
  readonly atajos: Atajos;
}

const accesosPedidos = Number(process.argv[2] ?? '1000') * 1000;
const conjuntos = Math.ceil(accesosPedidos / ACCESOS_POR_CONJUNTO);
const deLaMmu = (extra: readonly string[]) => (cuantos: number) => [
  String(SEMILLA + extra.length),
  String(cuantos),
  String(ACCESOS_POR_CONJUNTO),
  ...extra,
];
const delTraductor = (id: IdDeArquitectura) => (cuantos: number) => [
  id,
  String(SEMILLA),
  String(cuantos),
  String(ACCESOS_POR_CONJUNTO),
];

const ORIGENES: readonly Origen[] = [
  {
    nombre: 'mmu-vaciando-la-tlb',
    arquitectura: 'x86-64',
    programa: 'mmu',
    argumentos: deLaMmu([]),
    atajos: SIN_ATAJOS,
  },
  {
    nombre: 'mmu-con-la-tlb',
    arquitectura: 'x86-64',
    programa: 'mmu',
    argumentos: deLaMmu(['sin-vaciar']),
    atajos: CON_ATAJOS,
  },
  ...(['x86-64-5', 'sv39', 'aarch64'] as const).map((id): Origen => ({
    nombre: `traductor-${id}`,
    arquitectura: id,
    programa: 'traductor',
    argumentos: delTraductor(id),
    atajos: CON_ATAJOS,
  })),
];

async function contrastar(carpeta: string, { nombre, arquitectura, programa, argumentos, atajos }: Origen) {
  const resumen = { nombre, arquitectura, conjuntos: 0, accesos: 0, llegan: 0, lineas: 0, diferencias: 0 };
  const muestra: Conjunto[] = [];
  const ejemplos: string[] = [];
  const leer = crearLector((conjunto) => {
    const { accesos, llegan, lineas, diferencias } = comparar(arquitectura, conjunto, atajos);
    if (muestra.length < CONJUNTOS_EN_LA_MUESTRA) muestra.push(conjunto);
    if (ejemplos.length < 5) ejemplos.push(...diferencias.slice(0, 5));
    resumen.conjuntos += 1;
    resumen.accesos += accesos;
    resumen.llegan += llegan;
    resumen.lineas += lineas;
    resumen.diferencias += diferencias.length;
  });
  const proceso = spawn(join(carpeta, programa), argumentos(conjuntos), {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const salida = new Promise<number | null>((listo) => proceso.on('close', listo));
  for await (const linea of createInterface({ input: proceso.stdout })) leer(linea);
  const codigo = await salida;
  if (codigo !== 0 || resumen.conjuntos !== conjuntos)
    throw new Error(`${nombre} ha terminado mal (${String(codigo)})`);
  process.stdout.write(`${JSON.stringify(resumen)}\n${ejemplos.map((uno) => `  ${uno}\n`).join('')}`);
  return { ...resumen, muestra };
}

const carpeta = mkdtempSync(join(tmpdir(), 'traduccion-'));
try {
  for (const programa of ['mmu', 'traductor']) {
    execFileSync('gcc', [
      '-O2',
      '-Wall',
      '-Wextra',
      '-Werror',
      '-o',
      join(carpeta, programa),
      join(AQUI, `${programa}.c`),
    ]);
  }
  const resultados = [];
  for (const origen of ORIGENES) resultados.push(await contrastar(carpeta, origen));
  const [, veces = 0, conLaVieja = 0, conLaNuevaTrasInvlpg = 0] = execFileSync(
    join(carpeta, 'mmu'),
    ['vieja', String(VECES_CON_LA_VIEJA)],
    { encoding: 'utf8' },
  )
    .trim()
    .split(' ')
    .map(Number);
  const microcodigo = /^microcode\s*: (?<version>\S+)$/mu.exec(readFileSync('/proc/cpuinfo', 'utf8'))
    ?.groups?.['version'];
  const datos = {
    fecha: new Date().toISOString().slice(0, 10),
    procesador: cpus()[0]?.model ?? '',
    microcodigo: microcodigo ?? '',
    compilador: execFileSync('gcc', ['-dumpfullversion'], { encoding: 'utf8' }).trim(),
    semilla: SEMILLA,
    traduccionVieja: { veces, conLaVieja, conLaNuevaTrasInvlpg },
    resultados,
  };
  writeFileSync(join(AQUI, 'resultados.json'), `${JSON.stringify(datos)}\n`);
} finally {
  rmSync(carpeta, { recursive: true });
}
