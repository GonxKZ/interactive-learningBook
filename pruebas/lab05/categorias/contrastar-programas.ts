/**
 * Contrasta los programas pequeños de la mesa con lo que pasa al compilarlos y ejecutarlos.
 *
 *   nice -n 10 node pruebas/lab05/categorias/contrastar-programas.ts [casos] [semilla]
 *
 * Se escriben programas al azar con la clase `T` y las funciones que ve el lector. Aquí `T` lleva dentro un
 * testigo que cuenta en voz alta: cuándo nace cada objeto, de cuál se copia o se mueve y cuándo muere. Lo
 * que cuenta el programa compilado tiene que ser, línea a línea, lo que cuenta la mesa, con GCC y con
 * Clang y con las tres maneras de compilar. Los programas que la mesa rechaza tienen que rechazarlos los
 * dos. El resumen y una muestra quedan en `contraste-programas.json`.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ejecutar, OPCIONES, PREAMBULO } from '#dominio/laboratorios/lab05/comun/programa.ts';
import type { Ejecucion, Modo } from '#dominio/laboratorios/lab05/comun/programa.ts';
import { compilar, correr, version } from '../declaraciones/compiladores.ts';
import { escribirPrograma, relato } from './programas-al-azar.ts';

const MODOS: readonly Modo[] = ['cpp23', 'cpp23-sin-elidir', 'cpp14-sin-elidir'];
const POR_ARCHIVO = 250;

/**
 * Un miembro de una conversión a referencia: `const int& k = static_cast<T&&>(crear()).n;`. El temporal vive
 * lo que viva la referencia ([class.temporary] ¶6.4 y ¶6.6), y así lo hace Clang. GCC 15 lo destruye en el `;`.
 * Se perdona solo si Clang cuenta lo mismo que la mesa.
 */
const VIDA_DE_GCC = /&&? \w+ = .*(?:static_cast<(?:T&&|const T&)>|\(const T&\)).*\.n;/u;

/** El mismo `T` del lector, con un número para cada objeto y una línea por cada cosa que hace. */
const TESTIGO = `#include <cstdio>
#include <utility>
struct T {
  static int cuenta; int n; int id;
  T(int v) : n(v), id(++cuenta) { printf("nace %d con %d\\n", id, n); }
  T(const T& o) : n(o.n), id(++cuenta) { printf("copia %d de %d\\n", id, o.id); }
  T(T&& o) : n(o.n), id(++cuenta) { o.n = 0; printf("mueve %d de %d\\n", id, o.id); }
  T& operator=(const T& o) { n = o.n; printf("asigna copia %d de %d\\n", id, o.id); return *this; }
  T& operator=(T&& o) { int v = o.n; o.n = 0; n = v; printf("asigna mueve %d de %d\\n", id, o.id); return *this; }
  ~T() { printf("muere %d\\n", id); }
};
int T::cuenta = 0;
${PREAMBULO.slice(PREAMBULO.indexOf('T crear()'))}`;

interface Caso {
  readonly lineas: string;
  readonly ejecucion: Ejecucion;
}
interface Diferencia extends Caso {
  readonly juez: string;
  readonly real: string;
}

/** Todo el programa en una línea del archivo, para saber de quién es cada error. */
function enUnaLinea({ lineas, ejecucion: { numeros } }: Caso, numero: number): string {
  const vivos = [...numeros].filter(([, valor]) => valor !== null).map(([nombre]) => nombre);
  const valores = vivos.map((nombre) => `printf("${nombre} vale %d\\n", ${nombre});`);
  return `void caso${numero}() { ${[...lineas.split('\n'), ...valores].join(' ')} }`;
}

async function lote(casos: readonly Caso[], modo: Modo, carpeta: string): Promise<Diferencia[]> {
  const diferencias: Diferencia[] = [];
  const cabecera = TESTIGO.split('\n').length;
  for (const programa of ['clang++', 'g++']) {
    const opciones = OPCIONES[modo].split(' ');
    const archivo = join(carpeta, 'casos.cpp');
    await writeFile(archivo, `${TESTIGO}\n${casos.map(enUnaLinea).join('\n')}\n`);
    const limite = programa === 'g++' ? '-fmax-errors=0' : '-ferror-limit=0';
    const { errores } = await compilar([programa, ...opciones], ['-w', limite], archivo);
    const buenos: [Caso, number][] = [];
    for (const [numero, caso] of casos.entries()) {
      const error = errores.get(cabecera + 1 + numero);
      const { fallo, sucesos } = caso.ejecucion;
      if ((error === undefined) !== (fallo === null)) {
        diferencias.push({ ...caso, juez: `${programa} ${modo}`, real: error ?? 'la acepta' });
      } else if (error === undefined && !sucesos.some(({ clase }) => clase === 'indefinido')) {
        buenos.push([caso, numero]);
      }
    }
    const llamadas = buenos.map(([, numero]) => `T::cuenta = 0; puts("#"); caso${numero}();`);
    const funciones = buenos.map(([caso, numero]) => enUnaLinea(caso, numero));
    await writeFile(
      archivo,
      `${TESTIGO}\n${funciones.join('\n')}\nint main() {\n${llamadas.join('\n')}\n}\n`,
    );
    const ejecutable = join(carpeta, 'casos');
    await correr(programa, [...opciones, '-w', '-O0', '-o', ejecutable, archivo]);
    const { stdout } = await correr(ejecutable, [], { maxBuffer: 2 ** 28 });
    const deClang = new Set(diferencias.map(({ lineas }) => lineas));
    const reales = stdout.split('#\n').slice(1);
    for (const [posicion, [caso]] of buenos.entries()) {
      const real = (reales[posicion] ?? '').trimEnd();
      if (real === relato(caso.ejecucion).join('\n')) continue;
      if (programa === 'g++' && !deClang.has(caso.lineas) && VIDA_DE_GCC.test(caso.lineas)) rarezasDeGcc += 1;
      else diferencias.push({ ...caso, juez: `${programa} ${modo}`, real });
    }
  }
  return diferencias;
}

let rarezasDeGcc = 0;

const [, , pedidos = '1000', escrita = '20261222'] = process.argv;
const cuantos = Number(pedidos);
const carpeta = await mkdtemp(join(tmpdir(), 'lab05-programas-'));
try {
  const cifras: Record<string, Record<string, number>> = {};
  const diferencias: Diferencia[] = [];
  const muestra: { lineas: string; modo: Modo; relato: readonly string[] | string }[] = [];
  let semilla = Number(escrita);
  for (const modo of MODOS) {
    const casos: Caso[] = [];
    const vistos = new Set<string>();
    const limites = new Map<string, number>();
    let intentos = 0;
    while (casos.length < cuantos) {
      intentos += 1;
      semilla += 1;
      const lineas = escribirPrograma(semilla);
      if (vistos.has(lineas)) continue;
      vistos.add(lineas);
      const ejecucion = ejecutar(lineas, modo);
      if (ejecucion.fallo?.clase === 'limite') {
        limites.set(ejecucion.fallo.mensaje, (limites.get(ejecucion.fallo.mensaje) ?? 0) + 1);
      } else casos.push({ lineas, ejecucion });
    }
    for (let desde = 0; desde < casos.length; desde += POR_ARCHIVO)
      diferencias.push(...(await lote(casos.slice(desde, desde + POR_ARCHIVO), modo, carpeta)));
    const con = (clase: string) =>
      casos.filter(({ ejecucion }) => ejecucion.sucesos.some((s) => s.clase === clase)).length;
    cifras[modo] = {
      casos: casos.length,
      rechazados: casos.filter(({ ejecucion }) => ejecucion.fallo !== null).length,
      sinDefinir: con('indefinido'),
      fueraDeLaMesa: intentos - casos.length,
    };
    if (limites.size > 0) process.stderr.write(`${modo}: ${JSON.stringify([...limites])}\n`);
    for (const { lineas, ejecucion } of casos.slice(0, 60))
      muestra.push({ lineas, modo, relato: ejecucion.fallo?.mensaje ?? relato(ejecucion) });
  }
  process.stdout.write(`${JSON.stringify({ ...cifras, rarezasDeGcc, diferencias: diferencias.length })}\n`);
  for (const { lineas, ejecucion, juez, real } of diferencias.slice(0, 25)) {
    const mesa = ejecucion.fallo?.mensaje ?? relato(ejecucion).join(' · ');
    process.stdout.write(`\n${lineas}\n  mesa: ${mesa}\n  ${juez}: ${real.replaceAll('\n', ' · ')}\n`);
  }
  if (diferencias.length > 0) process.exitCode = 1;
  else {
    const salida = {
      orden: `node pruebas/lab05/categorias/contrastar-programas.ts ${pedidos} ${escrita}`,
      versiones: { clang: await version('clang++'), gcc: await version('g++') },
      cifras,
      rarezasDeGcc,
      diferencias: 0,
      muestra,
    };
    await writeFile(
      new URL('./contraste-programas.json', import.meta.url),
      `${JSON.stringify(salida, null, 1)}\n`,
    );
  }
} finally {
  await rm(carpeta, { recursive: true });
}
