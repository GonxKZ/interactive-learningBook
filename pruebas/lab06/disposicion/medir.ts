/**
 * Compara las reglas de disposición del laboratorio 6 con GCC, Clang, `rustc`, la glibc y HotSpot en
 * miles de casos al azar, y guarda en `medidas.json` lo que han dado para que la CI lo compruebe sin
 * compiladores.
 *
 *     node pruebas/lab06/disposicion/medir.ts
 */
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import {
  interfacesDeJava,
  jerarquiasDeCpp,
  jerarquiasDeJava,
  pedidosDeMemoria,
  SEMILLA,
  structsDeC,
  structsDeRust,
} from './casos.ts';
import {
  escribirTablasDeJava,
  huellaDeC,
  huellaDeCpp,
  huellaDeInterfaces,
  huellaDeJava,
  huellaDeMalloc,
  huellaDeRust,
} from './huella.ts';
import {
  programaDeC,
  programaDeCpp,
  programaDeInterfaces,
  programaDeJava,
  programaDeMalloc,
  programaDeRust,
} from './programas.ts';

const CASOS = 1000;
/** De cada herramienta se guardan unas cuantas medidas enteras; del resto, solo si coincidían. */
const GUARDADAS = 150;
const EXPORTAR = ['hotspot', 'runtime', 'meta'].map(
  (parte) => `--add-exports=jdk.internal.vm.ci/jdk.vm.ci.${parte}=ALL-UNNAMED`,
);
const JVMCI = ['--add-modules=jdk.internal.vm.ci', ...EXPORTAR];

const ejecutar = promisify(execFile);
const carpeta = mkdtempSync(join(tmpdir(), 'lab06-'));

async function correr(orden: string, ...argumentos: readonly string[]): Promise<readonly string[]> {
  const { stdout } = await ejecutar('nice', ['-n', '10', orden, ...argumentos], {
    cwd: carpeta,
    maxBuffer: 1 << 28,
  });
  return stdout.split('\n').slice(0, -1);
}

const version = (orden: string, argumento = '--version'): string =>
  execFileSync(orden, [argumento], { encoding: 'utf8' }).split('\n')[0]?.trim() ?? '';

function escribir(archivo: string, texto: string): string {
  writeFileSync(join(carpeta, archivo), texto);
  return archivo;
}

const ordenar = (lista: string): string => lista.split(',').toSorted().join(',');

async function medirC(compilador: string): Promise<readonly string[]> {
  const fuente = escribir(`${compilador}.c`, programaDeC(structsDeC(CASOS)));
  await correr(compilador, '-std=c23', '-O0', '-w', fuente, '-o', `${compilador}-c`);
  const lineas = await correr(`./${compilador}-c`);
  return lineas.map((linea) => {
    const [medidas = '', campos = ''] = linea.split('|');
    return `${medidas}|${ordenar(campos)}`;
  });
}

async function medirMalloc(): Promise<readonly string[]> {
  await correr(
    'gcc',
    '-std=c23',
    '-O2',
    escribir('malloc.c', programaDeMalloc(pedidosDeMemoria(CASOS))),
    '-o',
    'malloc',
  );
  return correr('./malloc');
}

/** `_ZThn16_N4K1n25f0Ev` → `K1n2.f0-16`, y así con todos los símbolos que caben en una tabla. */
function leerSimbolo(simbolo: string): string {
  if (/^-?\d+$/u.test(simbolo)) return simbolo;
  if (simbolo === '__cxa_pure_virtual') return 'pura';
  const [, ajuste, resto = ''] = /^_Z(?:Thn(\d+)_)?(.*)$/u.exec(simbolo) ?? [];
  const clase = (desde: string): readonly [string, string] => {
    const [largo = ''] = /^\d+/u.exec(desde) ?? [];
    const fin = largo.length + Number(largo);
    return [desde.slice(largo.length, fin), desde.slice(fin)];
  };
  if (resto.startsWith('TI')) return `tipo ${clase(resto.slice(2))[0]}`;
  const [nombre, sigue] = clase(resto.slice(1));
  const cual = /^D[12]/u.test(sigue)
    ? '~completo'
    : sigue.startsWith('D0')
      ? '~con-borrado'
      : clase(sigue)[0];
  return `${nombre}.${cual}${ajuste === undefined ? '' : `-${ajuste}`}`;
}

async function medirCpp(compilador: string): Promise<readonly string[]> {
  const jerarquias = jerarquiasDeCpp(CASOS);
  const partes = Array.from({ length: 4 }, (_, parte) =>
    jerarquias.slice((parte * CASOS) / 4, ((parte + 1) * CASOS) / 4),
  );
  const salidas = await Promise.all(
    partes.map(async (parte, numero) => {
      const nombre = `${compilador}-${numero}`;
      const fuente = escribir(`${nombre}.cpp`, programaDeCpp(parte));
      await correr(compilador, '-std=c++23', '-O0', '-w', '-rdynamic', fuente, '-o', nombre, '-ldl');
      return correr(`./${nombre}`);
    }),
  );
  return salidas.flat().map((linea) => {
    const [objeto = '', punteros = '', tabla = ''] = linea.split('\t');
    const [medidas = '', bases = '', campos = ''] = objeto.split('|');
    const entradas = tabla === '?' ? '?' : tabla.split(';').map(leerSimbolo).join(';');
    return `${medidas}|${ordenar(bases)}|${ordenar(campos)}\t${punteros}\t${tabla === '' ? '' : entradas}`;
  });
}

/** `-fdump-lang-class` escribe el tamaño de cada clase y el que tiene cuando es base de otra. */
async function medirTablasEscritas(): Promise<number> {
  const jerarquias = jerarquiasDeCpp(CASOS / 4);
  const fuente = escribir('volcado.cpp', programaDeCpp(jerarquias));
  await correr(
    'g++',
    '-std=c++23',
    '-O0',
    '-w',
    '-fdump-lang-class=volcado.txt',
    '-c',
    fuente,
    '-o',
    'volcado.o',
  );
  const volcado = (await correr('cat', 'volcado.txt')).join('\n');
  let distintas = 0;
  for (const clases of jerarquias) {
    const nombre = clases.at(-1)?.nombre ?? '';
    const { objeto, tablas } = huellaDeCpp(clases);
    const medida = new RegExp(`^Class ${nombre}\\n +size=(\\d+) align=(\\d+)`, 'mu').exec(volcado);
    const entradas = new RegExp(`^${nombre}::_ZTV\\d+${nombre}: (\\d+) entries`, 'mu').exec(volcado);
    const esperadas = tablas === '' || tablas === null ? undefined : String(tablas.split(';').length);
    if (objeto.split('|')[0] !== `${medida?.[1]}/${medida?.[2]}` || entradas?.[1] !== esperadas)
      distintas += 1;
  }
  return distintas;
}

async function medirJava(): Promise<readonly string[]> {
  const jerarquias = jerarquiasDeJava(CASOS);
  escribir('Medir.java', programaDeJava(jerarquias));
  await correr('javac', '-nowarn', '-XDignore.symbol.file', ...JVMCI, '-d', 'clases', 'Medir.java');
  const lineas = await correr(
    'java',
    '-XX:+UnlockExperimentalVMOptions',
    '-XX:+EnableJVMCI',
    ...JVMCI,
    '-cp',
    'clases',
    'Medir',
  );
  return lineas.map((linea) => {
    const [objetos = '', tablas = '', sinHueco = ''] = linea.split('\t');
    const leidas = tablas.split('|').map((tabla) =>
      tabla.split(',').map((entrada) => {
        const [clase = '', metodo = ''] = entrada.split('.');
        return { clase, metodo };
      }),
    );
    return `${objetos}||${escribirTablasDeJava(leidas)}||${ordenar(sinHueco)}`;
  });
}

/** Los métodos de cada interfaz salen en el orden de sus nombres en memoria: se ordenan entre ellos. */
const ordenarMetodos = (linea: string): string => {
  const [largo = '', tabla = ''] = linea.split('|');
  const palabras = tabla.split(',');
  const metodos = palabras.filter((palabra) => palabra.includes('m'));
  const deInterfaz = (palabra: string): number => palabras.indexOf(palabra.split('m')[0] ?? '');
  const ordenados = metodos.toSorted(
    (uno, otro) =>
      deInterfaz(uno.replace('i', 'I')) - deInterfaz(otro.replace('i', 'I')) || uno.localeCompare(otro),
  );
  return `${largo}|${[...palabras.slice(0, palabras.length - metodos.length), ...ordenados].join(',')}`;
};

async function medirInterfaces(): Promise<readonly string[]> {
  escribir('Interfaces.java', programaDeInterfaces(interfacesDeJava(CASOS)));
  await correr('javac', '-nowarn', '-XDignore.symbol.file', ...JVMCI, '-d', 'interfaces', 'Interfaces.java');
  const lineas = await correr(
    'java',
    '-XX:+UnlockExperimentalVMOptions',
    '-XX:+EnableJVMCI',
    ...JVMCI,
    '--add-opens=jdk.internal.vm.ci/jdk.vm.ci.hotspot=ALL-UNNAMED',
    '-cp',
    'interfaces',
    'Interfaces',
  );
  return lineas.map(ordenarMetodos);
}

async function medirRust(): Promise<readonly string[]> {
  const fuente = escribir('medir.rs', programaDeRust(structsDeRust(CASOS)));
  await correr(
    'rustc',
    '--edition=2024',
    '-C',
    'opt-level=0',
    '-C',
    'debuginfo=0',
    '-C',
    'codegen-units=1',
    fuente,
    '-o',
    'medir-rs',
  );
  return correr('./medir-rs');
}

interface Contraste {
  readonly herramienta: string;
  readonly modelo: readonly string[];
  readonly medido: Promise<readonly string[]>;
}

const deCpp = jerarquiasDeCpp(CASOS).map((clases) => {
  const { objeto, punteros, tablas } = huellaDeCpp(clases);
  return `${objeto}\t${punteros ?? ''}\t${tablas ?? ''}`;
});
const deC = structsDeC(CASOS).map(huellaDeC);
const contrastes: Readonly<Record<string, Contraste>> = {
  'c-gcc': { herramienta: version('gcc'), modelo: deC, medido: medirC('gcc') },
  'c-clang': { herramienta: version('clang'), modelo: deC, medido: medirC('clang') },
  malloc: {
    herramienta: version('ldd'),
    modelo: pedidosDeMemoria(CASOS).map(huellaDeMalloc),
    medido: medirMalloc(),
  },
  'cpp-gcc': { herramienta: version('g++'), modelo: deCpp, medido: medirCpp('g++') },
  'cpp-clang': { herramienta: version('clang++'), modelo: deCpp, medido: medirCpp('clang++') },
  java: {
    herramienta: version('java'),
    modelo: jerarquiasDeJava(CASOS).map(huellaDeJava),
    medido: medirJava(),
  },
  'java-interfaces': {
    herramienta: version('java'),
    modelo: interfacesDeJava(CASOS).map(huellaDeInterfaces),
    medido: medirInterfaces(),
  },
  rust: {
    herramienta: version('rustc'),
    modelo: structsDeRust(CASOS).map(huellaDeRust),
    medido: medirRust(),
  },
};

/** Donde el programa no pudo medir (`?`: la clase es abstracta), no se compara. */
const coinciden = (modelo: string, medido: string): boolean => {
  const [uno, otro] = [modelo.split('\t'), medido.split('\t')];
  return (
    uno.length === otro.length &&
    uno.every((parte, posicion) => otro[posicion] === '?' || otro[posicion] === parte)
  );
};

const resultado: Record<string, unknown> = {};
for (const [nombre, { herramienta, modelo, medido }] of Object.entries(contrastes)) {
  const medidas = await medido;
  const distintos = modelo.flatMap((esperado, indice) =>
    coinciden(esperado, medidas[indice] ?? 'sin medida')
      ? []
      : [{ indice, esperado, medido: medidas[indice] }],
  );
  process.stdout.write(
    `${nombre}: ${medidas.length} casos, ${distintos.length} distintos (${herramienta})\n`,
  );
  for (const caso of distintos.slice(0, 3)) process.stdout.write(`${JSON.stringify(caso)}\n`);
  resultado[nombre] = {
    herramienta,
    casos: medidas.length,
    diferencias: distintos.length,
    medidas: medidas.slice(0, GUARDADAS),
  };
}
const distintas = await medirTablasEscritas();
process.stdout.write(`-fdump-lang-class: ${CASOS / 4} clases, ${distintas} distintas\n`);
rmSync(carpeta, { recursive: true });
writeFileSync(
  new URL('medidas.json', import.meta.url),
  `${JSON.stringify({ semilla: SEMILLA, volcadoDeGcc: { casos: CASOS / 4, diferencias: distintas }, contrastes: resultado }, null, 1)}\n`,
);
