/**
 * Contraste de los viajes de la mesa `teselas` con cachegrind.
 *
 *   node pruebas/lab12/teselas/contrastar.ts
 *
 * Una caché con un solo conjunto y tantas vías como números caben en la mesa echa siempre al que lleva más tiempo
 * sin usarse, igual que la mesa. Cachegrind la simula mientras se ejecuta `viajes.c` y apunta los fallos de cada
 * línea del programa. Las de A, B y C son tres líneas distintas, así que se sabe cuántos se traen de cada una. No
 * mide tiempo: da lo mismo lo ocupada que esté la máquina.
 *
 * Cachegrind no dice cuántas líneas se devuelven, así que los devueltos no se contrastan aquí.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { enOrden } from '#dominio/laboratorios/lab12/teselas/programa.ts';
import { huella } from '../comun/gpu.ts';
import { CASOS, huellaDeLosCasos } from './casos.ts';
import type { Caso } from './casos.ts';

const FUENTE = new URL('./viajes.c', import.meta.url);
// `-g`, para saber de qué línea es cada fallo. Las demás, para que el compilador no adelante cuentas fuera de los
// bucles: con menos que recordar a la vez, todo cabe en los registros.
const OPCIONES = [
  '-O1',
  '-g',
  '-std=c23',
  '-fno-tree-loop-im',
  '-fno-move-loop-invariants',
  '-fno-ivopts',
  '-fno-pie',
  '-no-pie',
];
/** Lo que toca la pila la orden de parar, ya al final. */
const AL_PARAR = 7;
/** Dónde se toca cada matriz en `viajes.c`. */
const TOQUES = { A: '= a[i][k]', B: '= b[k][j]', C: 'c[i][j].valor +=' } as const;

const lineasDelPrograma = readFileSync(FUENTE, 'utf8').split('\n');
const lineaDe = (trozo: string): string =>
  String(lineasDelPrograma.findIndex((linea) => linea.includes(trozo)) + 1);

const carpeta = mkdtempSync(join(tmpdir(), 'estratos-teselas-'));

/** Lo que cachegrind apunta de cada línea: `Ir I1mr ILmr Dr D1mr DLmr Dw D1mw DLmw`, sin los ceros del final. */
function contar({ programa, sitio }: Caso): readonly number[] {
  const [primero = 'i', segundo = 'j', ultimo = 'k'] = enOrden(programa.orden);
  const letras = Object.entries({ 1: primero, 2: segundo, 3: ultimo }).flatMap(([n, letra]) => [
    `-DF${n}=${letra}`,
    `-DT${n}=${letra}t`,
  ]);
  const binario = join(carpeta, 'viajes');
  const apuntes = join(carpeta, 'apuntes');
  const constantes = [`-DLADO=${programa.lado}`, `-DTESELA=${programa.tesela}`, ...letras];
  execFileSync('gcc', [...OPCIONES, ...constantes, '-o', binario, fileURLToPath(FUENTE)], {
    stdio: 'inherit',
  });
  execFileSync('valgrind', [
    '--quiet',
    '--tool=cachegrind',
    '--cache-sim=yes',
    '--instr-at-start=no',
    `--cachegrind-out-file=${apuntes}`,
    `--D1=${sitio * 64},${sitio},64`,
    '--LL=1048576,16,64',
    binario,
  ]);
  const porLinea = readFileSync(apuntes, 'utf8')
    .split('\n')
    .filter((linea) => /^\d+ /u.test(linea))
    .map((linea) => linea.split(' '));
  const vueltas = programa.lado ** 3;
  let ajenos = 0;
  for (const [linea = '', ...eventos] of porLinea) {
    if (Object.values(TOQUES).every((trozo) => lineaDe(trozo) !== linea)) {
      ajenos += Number(eventos[3] ?? 0) + Number(eventos[6] ?? 0);
    }
  }
  if (ajenos > AL_PARAR) throw new Error(`Hay ${ajenos} accesos que no son de las matrices`);
  return Object.values(TOQUES).map((trozo) => {
    const suyas = porLinea.filter(([linea]) => linea === lineaDe(trozo));
    const suma = (evento: number): number =>
      suyas.reduce((total, [, ...eventos]) => total + Number(eventos[evento] ?? 0), 0);
    if (suma(3) !== vueltas) throw new Error(`«${trozo}» lee ${suma(3)} veces, y hay ${vueltas} vueltas`);
    return suma(4) + suma(7);
  });
}

const version = (orden: string): string =>
  execFileSync(orden, ['--version'], { encoding: 'utf8' }).split('\n')[0]?.trim() ?? '';

const traidos = CASOS.map((caso) => {
  const { programa, sitio } = caso;
  const suyos = contar(caso);
  process.stdout.write(
    `${programa.orden}, teselas de ${programa.tesela}, ${sitio} sitios: ${suyos.join(' ')}\n`,
  );
  return suyos;
});
rmSync(carpeta, { recursive: true });

writeFileSync(
  new URL('./medido.json', import.meta.url),
  `${JSON.stringify(
    {
      herramientas: { valgrind: version('valgrind'), gcc: version('gcc'), opciones: OPCIONES.join(' ') },
      huella: huella(FUENTE),
      huellaDeLosCasos: huellaDeLosCasos(CASOS),
      traidos,
    },
    null,
    2,
  )}\n`,
);
