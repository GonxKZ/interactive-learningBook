/**
 * Graba con lackey, la herramienta de Valgrind que anota cada lectura y cada escritura, lo que tocan los
 * seis programas de `ejemplos/cinco-arquitecturas/pecera/`, y lo compara con lo que dice el motor.
 *
 * Compilados sin optimizar (-O0) se compara la secuencia entera: cada acceso, en su orden, con su
 * dirección, su tamaño y si lee o escribe. Con -O2 el compilador junta y cambia de sitio los accesos, y
 * se comparan los bytes que se tocan en cada línea de caché y cada fotograma. En los dos casos, los bits
 * de las partículas al terminar.
 *
 * No se graba la búsqueda de vecinas, que es la misma para todos y ocurre antes. De lo demás se dejan
 * fuera la pila, las constantes que el compilador guarda en el ejecutable y las cabeceras que
 * dicen dónde empieza cada array: no son datos de las partículas.
 *
 * Uso: node pruebas/lab10/arquitecturas/generar.ts [casos por variante]
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { sha256Ascii } from '#dominio/particulas/sha256.ts';
import { disponer } from '#dominio/laboratorios/lab10/arquitecturas/disposicion.ts';
import {
  bytesPorLinea,
  escribirAcceso,
  escribirResultado,
  mundoDe,
  resumir,
  simular,
  sortearCasos,
  VARIANTES,
} from './casos.ts';
import type { Caso, LoQuePasa, Variante } from './casos.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const PECERA = join(CARPETA, '../../../ejemplos/cinco-arquitecturas/pecera');
const CLASES = ['chispa', 'humo', 'metralla', 'brasa'] as const;
const OPTIMIZACIONES = ['-O0', '-O2'] as const;
type Optimizacion = (typeof OPTIMIZACIONES)[number];

function compilar(carpeta: string, { conBrasa, bytesFrios }: Variante, optimizacion: Optimizacion): string {
  const nombre = join(carpeta, `traza-${conBrasa ? 1 : 0}-${bytesFrios}${optimizacion}`);
  const comunes = [
    optimizacion,
    '-Wall',
    '-Wextra',
    '-Werror',
    '-ffp-contract=off',
    `-DCON_BRASA=${conBrasa ? 1 : 0}`,
    `-DBYTES_FRIOS=${bytesFrios}`,
    `-I${PECERA}`,
  ];
  execFileSync('gcc', ['-std=c23', ...comunes, '-c', join(PECERA, 'tabla.c'), '-o', `${nombre}.o`]);
  // Los empujones no entran en la comparación: optimizados, dejan una traza mucho más corta.
  execFileSync('g++', [
    '-std=c++23',
    ...comunes,
    '-O2',
    '-c',
    join(PECERA, 'vecinas.cpp'),
    '-o',
    `${nombre}-v.o`,
  ]);
  const fuentes = ['objetos', 'variante', 'campos', 'ecs', 'mezcla'].map((uno) => join(PECERA, `${uno}.cpp`));
  // En estático no hay cargador que trazar, y las variables están siempre en la misma dirección.
  const enlace = [
    '-static',
    '-no-pie',
    join(CARPETA, 'traza.cpp'),
    ...fuentes,
    `${nombre}.o`,
    `${nombre}-v.o`,
    '-o',
    nombre,
  ];
  execFileSync('g++', ['-std=c++23', ...comunes, ...enlace]);
  return nombre;
}

interface Acceso {
  readonly tipo: 'lectura' | 'escritura';
  readonly direccion: number;
  readonly bytes: number;
}

interface Grabacion {
  /** Accesos de cada fotograma de cada caso, seguidos, sin traducir todavía. */
  readonly fotogramas: readonly (readonly Acceso[])[];
  readonly salida: readonly string[];
}

const escribirCasos = (variante: Variante, casos: readonly Caso[]): string =>
  casos
    .map((c) => {
      const { clases } = mundoDe(variante, c);
      return `${c.programa} ${c.cuantas} ${c.fotogramas} ${c.semilla} ${clases} ${c.barajados ? 1 : 0}\n`;
    })
    .join('');

/** Los volcados de los casos, que da el mismo ejecutable fuera de lackey. */
function volcar(ejecutable: string, variante: Variante, casos: readonly Caso[]): readonly string[] {
  const salida = execFileSync(ejecutable, ['volcar'], {
    input: escribirCasos(variante, casos),
    encoding: 'utf8',
  });
  return salida
    .split(/^caso .*\n/mu)
    .slice(1)
    .map((volcado) => sha256Ascii(volcado));
}

/** Ejecuta los casos bajo lackey y separa los fotogramas por las escrituras en la marca. */
async function grabar(ejecutable: string, variante: Variante, casos: readonly Caso[]): Promise<Grabacion> {
  const simbolo = execFileSync('nm', [ejecutable], { encoding: 'utf8' })
    .split('\n')
    .find((linea) => linea.endsWith('_ZL5marca'));
  if (simbolo === undefined) throw new Error('El ejecutable no tiene la marca');
  const marca = Number.parseInt(simbolo, 16);
  const proceso = spawn('valgrind', ['--tool=lackey', '--trace-mem=yes', ejecutable]);
  proceso.stdin.end(escribirCasos(variante, casos));
  const salida: string[] = [];
  const leerSalida = (async () => {
    for await (const linea of createInterface({ input: proceso.stdout })) salida.push(linea);
  })();
  const fotogramas: Acceso[][] = [];
  let actual: Acceso[] | null = null;
  const procesar = (linea: string): void => {
    const encontrado = /^ ([LSM]) ([0-9a-f]+),(\d+)$/u.exec(linea);
    if (encontrado === null) return;
    const [, letra = '', hexadecimal = '', bytes = ''] = encontrado;
    const direccion = Number.parseInt(hexadecimal, 16);
    if (direccion === marca && letra === 'S') {
      if (actual === null) actual = [];
      else {
        fotogramas.push(actual);
        actual = null;
      }
      return;
    }
    if (actual === null) return;
    if (letra !== 'S') actual.push({ tipo: 'lectura', direccion, bytes: Number(bytes) });
    if (letra !== 'L') actual.push({ tipo: 'escritura', direccion, bytes: Number(bytes) });
  };
  for await (const linea of createInterface({ input: proceso.stderr })) {
    if (linea.startsWith(' ')) procesar(linea);
  }
  await leerSalida;
  return { fotogramas, salida };
}

const campoHexadecimal = (linea: string, nombre: string): number | null => {
  const encontrado = new RegExp(`(?:^| )${nombre}=([0-9a-f]+)`, 'u').exec(linea);
  return encontrado?.[1] === undefined ? null : Number.parseInt(encontrado[1], 16);
};

/** Traduce las direcciones de la máquina a las del motor y deja fuera lo que no son datos. */
function traducir(
  accesos: readonly Acceso[],
  primero: number,
  cabecera: string,
  variante: Variante,
  caso: Caso,
) {
  const { base, hasta, bloques } = disponer(caso.programa, mundoDe(variante, caso));
  const tramos: { desde: number; bytes: number; hacia: number }[] = [
    { desde: primero - 16, bytes: hasta - base, hacia: base },
  ];
  for (const { guarda, direccion, bytes, clase } of bloques) {
    if (guarda === 'tabla-virtual') {
      const suya = campoHexadecimal(cabecera, `v${CLASES.findIndex((una) => una === clase)}`);
      if (suya !== null) tramos.push({ desde: suya - 16, bytes, hacia: direccion });
    }
    if (guarda === 'funciones') {
      tramos.push({ desde: campoHexadecimal(cabecera, 'funciones') ?? 0, bytes, hacia: direccion });
    }
  }
  return accesos.flatMap((acceso): Acceso[] => {
    const tramo = tramos.find(
      ({ desde, bytes }) => acceso.direccion >= desde && acceso.direccion < desde + bytes,
    );
    return tramo === undefined
      ? []
      : [{ ...acceso, direccion: acceso.direccion - tramo.desde + tramo.hacia }];
  });
}

interface CasoGrabado {
  readonly caso: Caso;
  readonly huella: string;
  readonly fotogramas: readonly (readonly Acceso[])[];
}

function repartir(
  { fotogramas, salida }: Grabacion,
  huellas: readonly string[],
  variante: Variante,
  casos: readonly Caso[],
): CasoGrabado[] {
  const [cabecera = '', ...resto] = salida;
  let fotograma = 0;
  return casos.map((caso, lugar) => {
    const primero = campoHexadecimal(resto[lugar] ?? '', 'primero');
    const huella = huellas[lugar];
    if (primero === null || huella === undefined) throw new Error(`Falta el caso ${JSON.stringify(caso)}`);
    const suyos = fotogramas.slice(fotograma, fotograma + caso.fotogramas);
    fotograma += caso.fotogramas;
    return {
      caso,
      huella,
      fotogramas: suyos.map((accesos) => traducir(accesos, primero, cabecera, variante, caso)),
    };
  });
}

const enOrden = (accesos: readonly Acceso[]): string =>
  accesos.map(({ tipo, direccion, bytes }) => escribirAcceso(tipo, direccion, bytes)).join(' ');

async function contrastar(carpeta: string, indice: number, cuantos: number) {
  const variante = VARIANTES[indice];
  if (variante === undefined) throw new RangeError(`No hay variante ${indice}`);
  const casos = sortearCasos(indice, cuantos);
  const [sinOptimizar, conO2] = await Promise.all(
    OPTIMIZACIONES.map(async (optimizacion) => {
      const ejecutable = compilar(carpeta, variante, optimizacion);
      return repartir(
        await grabar(ejecutable, variante, casos),
        volcar(ejecutable, variante, casos),
        variante,
        casos,
      );
    }),
  );
  let distintos = 0;
  const grabados = casos.map((caso, lugar): LoQuePasa & { readonly caso: Caso } => {
    const lento = sinOptimizar?.[lugar];
    const rapido = conO2?.[lugar];
    if (lento === undefined || rapido === undefined) throw new Error('Faltan casos en la traza');
    const real: LoQuePasa = {
      huella: rapido.huella,
      accesos: lento.fotogramas.reduce((suma, accesos) => suma + accesos.length, 0),
      secuencia: resumir(lento.fotogramas.map(enOrden)),
      lineas: resumir(rapido.fotogramas.map(bytesPorLinea)),
    };
    const nuestro = simular(variante, caso);
    const falla = (['huella', 'accesos', 'secuencia', 'lineas'] as const).filter(
      (campo) => real[campo] !== nuestro[campo],
    );
    if (lento.huella !== rapido.huella) falla.push('huella');
    if (falla.length > 0) {
      distintos += 1;
      if (distintos <= 3) {
        decir(`Distinto en ${falla.join(', ')}: ${JSON.stringify({ ...variante, ...caso })}`);
        decir(`  -O0: ${lento.fotogramas.map(enOrden)[0]?.slice(0, 600) ?? ''}`);
        decir(`  -O2: ${rapido.fotogramas.map(bytesPorLinea)[0]?.slice(0, 600) ?? ''}`);
      }
    }
    return { caso, ...real };
  });
  return { ...variante, distintos, casos: grabados };
}

function decir(linea: string): void {
  process.stdout.write(`${linea}\n`);
}

async function principal(): Promise<void> {
  const cuantos = Number(process.argv[2] ?? 1000);
  const carpeta = mkdtempSync(join(tmpdir(), 'pecera-'));
  try {
    const variantes = [];
    for (let indice = 0; indice < VARIANTES.length; indice += 2) {
      variantes.push(
        ...(await Promise.all([indice, indice + 1].map((una) => contrastar(carpeta, una, cuantos)))),
      );
    }
    const distintos = variantes.reduce((suma, una) => suma + una.distintos, 0);
    const accesos = variantes.reduce(
      (suma, una) => suma + una.casos.reduce((suya, { accesos: suyos }) => suya + suyos, 0),
      0,
    );
    decir(`${cuantos * VARIANTES.length} casos, ${accesos} accesos sin optimizar, ${distintos} distintos`);
    if (distintos > 0) {
      process.exitCode = 1;
      return;
    }
    const primera = (orden: string, argumentos: readonly string[]): string =>
      execFileSync(orden, argumentos, { encoding: 'utf8' }).split('\n')[0] ?? '';
    const resultados = {
      herramienta: primera('valgrind', ['--version']),
      compilador: primera('g++', ['--version']),
      biblioteca: primera('ldd', ['--version']),
      accesos,
      variantes: variantes.map(({ conBrasa, bytesFrios, casos }) => ({
        conBrasa,
        bytesFrios,
        casos: casos.map(escribirResultado),
      })),
    };
    const destino = join(CARPETA, 'resultados.json');
    writeFileSync(destino, `${JSON.stringify(resultados)}\n`);
    execFileSync('pnpm', ['exec', 'prettier', '--write', destino], { stdio: 'inherit' });
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await principal();
