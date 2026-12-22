/**
 * Compila con `javac` cada línea que se puede escribir en la mesa y ejecuta programas al azar, con los
 * puentes y sin ellos. Guarda en `medidas.json` lo que ha salido, para que la CI lo compruebe sin JDK.
 *
 *     node pruebas/lab06/el-puente/medir.ts
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { escribirTipo } from '#dominio/laboratorios/lab06/comun/genericos-java.ts';
import { compilarLinea } from '#dominio/laboratorios/lab06/el-puente/compilar.ts';
import { cabeceraDe, escribirLlamada } from '#dominio/laboratorios/lab06/el-puente/nombres.ts';
import {
  CODIGO,
  NOMBRES_DE_PROGRAMA,
  PROGRAMAS,
  programaDe,
} from '#dominio/laboratorios/lab06/el-puente/programas.ts';
import type { NombreDePrograma } from '#dominio/laboratorios/lab06/el-puente/programas.ts';
import type { Linea } from '#dominio/laboratorios/lab06/el-puente/tipos.ts';
import { CASOS, LINEAS, SEMILLA } from './casos.ts';
import type { LineaSuelta } from './casos.ts';
import { ejecucionDelModelo, lineaDelModelo } from './modelo.ts';

const carpeta = mkdtempSync(join(tmpdir(), 'lab06-puente-'));
const correr = (orden: string, ...argumentos: readonly string[]): string =>
  execFileSync(orden, argumentos, { cwd: carpeta, encoding: 'utf8', maxBuffer: 1 << 28 });
const guardar = (archivo: string, texto: string): void => {
  writeFileSync(join(carpeta, archivo), texto);
};

const CLASES = new Map(
  NOMBRES_DE_PROGRAMA.flatMap((nombre) => PROGRAMAS[nombre].clases)
    .filter(({ nombre }) => CODIGO[nombre] !== undefined)
    .map((clase) => [clase.nombre, clase]),
);
guardar(
  'Clases.java',
  [...CLASES.values()]
    .map((clase) => {
      const { campos = [], metodos = {} } = CODIGO[clase.nombre] ?? {};
      return `${cabeceraDe(clase)} {\n${[...campos, ...Object.values(metodos)].join('\n')}\n}`;
    })
    .join('\n'),
);
correr('javac', 'Clases.java');

const tipoDe = (programa: NombreDePrograma, { como }: Linea): string => {
  const tipo = programaDe(programa).vistas[como];
  return tipo === null ? 'Object' : escribirTipo(tipo);
};
/** Lo que se escribe a la izquierda de `dame`: lo que haya en el tipo de la variable. */
const dato = ({ programa, linea }: LineaSuelta): string => {
  const compilada = compilarLinea(programa, linea);
  const escrita = compilada?.compila === true ? compilada.llamada.escrita : '';
  return linea.metodo === 'dame' && escrita !== '' ? (escrita.split(' ')[0] ?? 'Object') : 'Object';
};

/** Un archivo con una sola línea, como la escribe quien usa la mesa. */
function escribirSuelta(suelta: LineaSuelta, cual: number): string {
  const { programa, linea } = suelta;
  const { variable } = programaDe(programa);
  const archivo = `Linea${cual}.java`;
  guardar(
    archivo,
    `class Linea${cual} { static void linea(${tipoDe(programa, linea)} ${variable}, Caja<Integer> otra) {
      ${linea.metodo === 'dame' ? `${dato(suelta)} dato = ` : ''}${escribirLlamada(programa, linea)}; } }`,
  );
  return archivo;
}

/** Lo que dice `javac` de cada archivo. Van todos juntos porque arrancarlo cuesta más que compilarlos. */
function compilarJuntos(archivos: readonly string[]): (archivo: string) => readonly string[] {
  const { stderr } = spawnSync(
    'javac',
    ['-Xlint:unchecked', '-Xmaxerrs', '1000', '-Xmaxwarns', '1000', '-cp', '.', ...archivos],
    { cwd: carpeta, encoding: 'utf8', maxBuffer: 1 << 28 },
  );
  const dichos = stderr.split('\n');
  return (archivo) =>
    dichos.filter((dicho) => dicho.startsWith(`${archivo}:`)).map((dicho) => dicho.replace(/^\S+ /u, ''));
}

const archivos = LINEAS.map(escribirSuelta);
const errores = compilarJuntos(archivos);
const errorDe = (archivo: string): string | undefined =>
  errores(archivo).find((dicho) => dicho.startsWith('error: '));
// Con un solo error no se escribe ninguna clase, así que los que compilan van otra vez, solos.
const compilan = archivos.filter((archivo) => errorDe(archivo) === undefined);
const avisos = compilarJuntos(compilan);
const instrucciones = new Map(
  correr('javap', '-c', '-p', ...compilan.map((archivo) => archivo.replace('.java', '.class')))
    .split(/^Compiled from "/mu)
    .slice(1)
    .map((clase) => [clase.slice(0, clase.indexOf('"')), clase]),
);

const lineas = archivos.map((archivo) => {
  const error = errorDe(archivo);
  if (error !== undefined) return error;
  const ordenes = [
    ...(instrucciones.get(archivo) ?? '').matchAll(/^\s+\d+: (invoke\w+|checkcast)\s.*\/\/ \w+ (\S+)$/gmu),
  ]
    .map(
      ([, orden = '', que = '']) =>
        `${orden} ${orden === 'checkcast' ? que.replace('java/lang/', '') : que.replace(/^java\/lang\/(?=Comparable\.)/u, '')}`,
    )
    .filter((una) => !/<init>|valueOf/u.test(una));
  return [
    ...ordenes,
    ...(avisos(archivo).some((dicho) => dicho.includes('[unchecked]')) ? ['aviso'] : []),
  ].join('; ');
});
const lineasDistintas = LINEAS.filter((suelta, cual) => {
  const modelo = lineaDelModelo(suelta);
  if (modelo === lineas[cual]) return false;
  process.stdout.write(
    `${suelta.programa}: ${tipoDe(suelta.programa, suelta.linea)} ${escribirLlamada(suelta.programa, suelta.linea)}\n  javac:  ${lineas[cual] ?? ''}\n  modelo: ${modelo}\n`,
  );
  return true;
});

/** Cada programa al azar es un método; cada línea que compila va en su propio `try`. */
const metodos = CASOS.map(({ programa, lineas: suyas }, cual) => {
  const { variable, crea, cuenta } = programaDe(programa);
  const cuerpo = suyas.map((linea) => {
    if (lineaDelModelo({ programa, linea }).startsWith('error')) return 'System.out.println("no compila");';
    const llamada = `((${tipoDe(programa, linea)}) ${variable}).${escribirLlamada(programa, linea).slice(variable.length + 1)}`;
    const hace =
      linea.metodo === 'echa'
        ? `${llamada}; System.out.println("bien hecha");`
        : `${linea.metodo === 'dame' ? dato({ programa, linea }) : 'int'} dato = ${llamada}; System.out.println("bien " + escribir(dato));`;
    return `try { ${hace} } catch (Throwable fallo) { contar(fallo); }`;
  });
  const nuevo = `${escribirTipo(crea)} ${variable} = new ${escribirTipo(crea)}(${programa === 'caja' ? '42' : ''});`;
  const queda = programa === 'caja' ? 'caja.dame()' : `((Buzon) ${variable}).dame()`;
  return `static void caso${cual}(Caja<Integer> otra) {
    ${nuevo}
    ${cuerpo.join('\n    ')}
    Object queda = ${queda};
    System.out.println("queda " + escribir(queda) + " " + ${cuenta === null ? '0' : `${variable}.${cuenta}`});
  }`;
});
guardar(
  'Casos.java',
  `@SuppressWarnings({"unchecked", "rawtypes"})
  class Casos {
    static String escribir(Object dato) { return dato instanceof String texto ? '"' + texto + '"' : dato instanceof Caja ? "otra" : String.valueOf(dato); }
    static void contar(Throwable fallo) {
      String donde = fallo instanceof AbstractMethodError ? "busqueda" : fallo.getStackTrace()[0].getMethodName().startsWith("caso") ? "linea" : "puente";
      System.out.println(fallo.getClass().getSimpleName() + ": " + fallo.getMessage().replaceFirst(" (\\\\(| ?'abstract).*", "") + " (" + donde + ")");
    }
    public static void main(String[] a) {
      Caja<Integer> otra = new Caja<>(42);
      ${CASOS.map((_, cual) => `System.out.println("== ${cual}"); caso${cual}(otra);`).join('\n      ')}
    }
    ${metodos.join('\n    ')}
  }`,
);
correr('javac', '-cp', '.', 'Casos.java');
mkdirSync(join(carpeta, 'sin'));
correr(
  'java',
  '--add-exports=java.base/jdk.internal.org.objectweb.asm=ALL-UNNAMED',
  join(import.meta.dirname, 'programas/SinPuentes.java'),
  '.',
  'sin',
  ...[...CLASES.keys()].map((nombre) => `${nombre}.class`),
);
const ejecutar = (...donde: readonly string[]): readonly (readonly string[])[] =>
  correr('java', '-cp', donde.join(':'), 'Casos')
    .split(/^== \d+\n/mu)
    .slice(1)
    .map((texto) => texto.trim().split('\n'));
const [con, sin] = [ejecutar('.'), ejecutar('sin', '.')];
const ejecuciones = CASOS.map(({ puentes }, cual) => (puentes ? con : sin)[cual] ?? []);
const distintas = CASOS.filter((caso, cual) => {
  const modelo = ejecucionDelModelo(caso);
  if (JSON.stringify(modelo) === JSON.stringify(ejecuciones[cual])) return false;
  process.stdout.write(
    `${JSON.stringify({ caso, java: ejecuciones[cual], modelo }, null, 1)}\n`.slice(0, 2000),
  );
  return true;
});
const herramienta = correr('javac', '--version').trim();
process.stdout.write(
  `${herramienta}: ${lineas.length} líneas, ${lineasDistintas.length} distintas; ${CASOS.length} programas, ${distintas.length} distintos\n`,
);
rmSync(carpeta, { recursive: true });
writeFileSync(
  new URL('medidas.json', import.meta.url),
  JSON.stringify({ semilla: SEMILLA, herramienta, lineas, ejecuciones }),
);
