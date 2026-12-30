/**
 * ¿Hace el código que se lee en pantalla los accesos que cuenta la mesa?
 *
 * Coge el C de cada programa de `programas.ts` tal cual, lo envuelve lo justo para que compile, lo ejecuta
 * con `valgrind --tool=lackey --trace-mem=yes` y traduce cada dirección al dato que hay en ella, según los
 * símbolos del binario. Se compila con `-O0` para que cada lectura del código sea una lectura de verdad: así
 * los contadores y las sumas van a la pila, y se descartan porque no son datos del programa.
 *
 * Uso:
 *   node pruebas/lab02/cache/accesos/generar.ts
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escenariosDeCache } from '#dominio/laboratorios/lab02/cache/escenarios.ts';
import { prepararPrograma } from '#dominio/laboratorios/lab02/cache/programas.ts';
import type { Programa, ProgramaPreparado } from '#dominio/laboratorios/lab02/cache/programas.ts';

export interface Contrastado {
  readonly programa: Programa;
  /** «L a[0][0]» o «S total», en orden, como los ha visto Valgrind. */
  readonly accesos: readonly string[];
}

/** Los programas de todas las escenas, sin repetir, y los que solo se eligen en la escena libre. */
export function programasDeLaMesa(): readonly Programa[] {
  const deLasEscenas = escenariosDeCache.flatMap((escena) => [
    ...escena.configuracion.carriles.map(({ programa }) => programa),
    ...(escena.comparar?.configuracion.carriles.map(({ programa }) => programa) ?? []),
  ]);
  const elegibles: readonly Programa[] = [
    { tipo: 'sumar-al-azar', elementos: 64, lecturas: 40, semilla: 7 },
    { tipo: 'transponer', lado: 8, bloque: 2 },
  ];
  return [...new Map([...deLasEscenas, ...elegibles].map((uno) => [JSON.stringify(uno), uno])).values()];
}

export const accesosDelModelo = (programa: Programa): readonly string[] => {
  const { pasos, celdas } = prepararPrograma(programa);
  return pasos.map(
    ({ acceso, celda }) => `${acceso.tipo === 'lectura' ? 'L' : 'S'} ${celdas[celda]?.nombre ?? '?'}`,
  );
};

/** El nombre de la variable de C en la que está un dato: `a` para `a[2][3]`. */
const variableDe = (nombre: string): string => /^\w+/u.exec(nombre)?.[0] ?? '';

/** Las declaraciones que crean los datos van fuera de la función, para que tengan símbolo. */
function esGlobal(linea: string, variables: ReadonlySet<string>): boolean {
  if (!/^(?:volatile |struct nodo \{|long |int |char |double )/u.test(linea) || /=\s*\w*[a-z]/u.test(linea))
    return false;
  return [...variables].some((variable) => new RegExp(`\\b${variable}\\b`, 'u').test(linea));
}

function fuenteEnC({ codigo, celdas }: ProgramaPreparado, indicesAlAzar: readonly number[]): string {
  const variables = new Set(celdas.map(({ nombre }) => variableDe(nombre)));
  const lineas = codigo.map(({ texto }) => texto);
  const fuera = lineas.filter((linea) => esGlobal(linea, variables));
  const dentro = lineas.filter((linea) => !esGlobal(linea, variables));
  const enlaces = celdas
    .filter(({ esPuntero }) => esPuntero)
    .map(({ direccion, valor }) => `  *(void **)((char *)n + ${direccion}) = (char *)n + ${valor};`);
  return [
    'volatile char marca;',
    ...fuera,
    `static const int elegidos[] = {${[...indicesAlAzar, 0].join(', ')}};`,
    'static int tirada;',
    'static int al_azar(int hasta) { (void)hasta; return elegidos[tirada++]; }',
    'static void programa(void) {',
    ...dentro,
    '}',
    'void _start(void) {',
    ...enlaces,
    '  (void)al_azar;',
    '  marca = 1;',
    '  programa();',
    '  marca = 2;',
    '  __asm__ volatile("syscall" : : "a"(60), "D"(0));',
    '}',
    '',
  ].join('\n');
}

function simbolos(binario: string): ReadonlyMap<string, number> {
  const salida = execFileSync('nm', [binario], { encoding: 'utf8' });
  return new Map(
    [...salida.matchAll(/^([0-9a-f]+) \w (\w+)$/gmu)].map(([, direccion = '0', nombre = '']) => [
      nombre,
      Number.parseInt(direccion, 16),
    ]),
  );
}

export function accesosDeVerdad(programa: Programa, carpeta: string): readonly string[] {
  const preparado = prepararPrograma(programa);
  const { celdas, pasos } = preparado;
  const indices = programa.tipo === 'sumar-al-azar' ? pasos.map(({ celda }) => celda) : [];
  const [fuente, binario] = [join(carpeta, 'programa.c'), join(carpeta, 'programa')];
  writeFileSync(fuente, fuenteEnC(preparado, indices), 'utf8');
  execFileSync('gcc', [
    '-O0',
    '-w',
    '-nostdlib',
    '-static',
    '-no-pie',
    '-fno-stack-protector',
    fuente,
    '-o',
    binario,
  ]);
  const direcciones = simbolos(binario);

  // La dirección de verdad de cada dato: la de su variable más lo que lo separa del primero de ella.
  const principios = new Map<string, number>();
  const nombres = new Map<number, string>();
  for (const { nombre, direccion } of celdas) {
    const variable = variableDe(nombre);
    const principio = principios.get(variable) ?? direccion;
    principios.set(variable, principio);
    nombres.set((direcciones.get(variable) ?? Number.NaN) + direccion - principio, nombre);
  }

  const { status, stderr } = spawnSync('valgrind', ['--tool=lackey', '--trace-mem=yes', binario], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (status !== 0) throw new Error(`Valgrind ha fallado: ${stderr.slice(-400)}`);
  const marca = direcciones.get('marca');
  const accesos: string[] = [];
  let contando = false;
  for (const [, letra = '', donde = ''] of stderr.matchAll(/^ ([LSM]) ([0-9a-f]+),\d+$/gmu)) {
    const direccion = Number.parseInt(donde, 16);
    if (direccion === marca) contando = !contando;
    const nombre = nombres.get(direccion);
    if (contando && nombre !== undefined) accesos.push(`${letra} ${nombre}`);
  }
  return accesos;
}

function principal(): void {
  const temporal = mkdtempSync(join(tmpdir(), 'estratos-accesos-'));
  try {
    const contrastados = programasDeLaMesa().map((programa): Contrastado => {
      const accesos = accesosDeVerdad(programa, temporal);
      const modelo = accesosDelModelo(programa);
      const distinto = modelo.findIndex((acceso, indice) => acceso !== accesos[indice]);
      if (distinto !== -1 || modelo.length !== accesos.length) {
        throw new Error(
          `${JSON.stringify(programa)}: ${modelo.length} accesos en el modelo y ${accesos.length} de verdad; ` +
            `el primero distinto es el ${distinto}: «${modelo[distinto] ?? ''}» frente a «${accesos[distinto] ?? ''}»`,
        );
      }
      process.stdout.write(`✓ ${JSON.stringify(programa)}: ${accesos.length} accesos iguales\n`);
      return { programa, accesos };
    });
    const resultado = {
      herramienta: execFileSync('valgrind', ['--version'], { encoding: 'utf8' }).trim(),
      compilador: execFileSync('gcc', ['--version'], { encoding: 'utf8' }).split('\n')[0],
      contrastados: contrastados.map(({ programa, accesos }) => ({ programa, accesos: accesos.join('|') })),
    };
    const carpeta = dirname(fileURLToPath(import.meta.url));
    writeFileSync(join(carpeta, 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`, 'utf8');
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal();
