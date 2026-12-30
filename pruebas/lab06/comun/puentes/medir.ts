/**
 * Compila con `javac` jerarquías genéricas al azar y lee con `javap` los descriptores, las firmas y los
 * puentes que ha escrito. Guarda en `medidas.json` lo que ha salido, para que la CI lo compruebe sin JDK.
 *
 *     node pruebas/lab06/comun/puentes/medir.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { escribirTipo } from '#dominio/laboratorios/lab06/comun/genericos-java.ts';
import type { ClaseGenerica, TipoGenerico } from '#dominio/laboratorios/lab06/comun/genericos-java.ts';
import { CASOS, SEMILLA } from './casos.ts';
import { loQueDiceElModelo } from './modelo.ts';

const carpeta = mkdtempSync(join(tmpdir(), 'lab06-puentes-'));

const lista = (palabra: string, tipos: readonly TipoGenerico[]): string =>
  tipos.length === 0 ? '' : ` ${palabra} ${tipos.map(escribirTipo).join(', ')}`;

function escribir({ nombre, esInterfaz, variables, padre, interfaces, metodos }: ClaseGenerica): string {
  const pide = variables.map(
    (una) => una.nombre + (una.cota === null ? '' : ` extends ${escribirTipo(una.cota)}`),
  );
  const cabecera = `${esInterfaz ? 'interface' : 'abstract class'} ${nombre}${pide.length === 0 ? '' : `<${pide.join(', ')}>`}`;
  const hereda = esInterfaz
    ? lista('extends', interfaces)
    : lista('extends', padre === null ? [] : [padre]) + lista('implements', interfaces);
  const cuerpo = metodos.map(({ nombre: suyo, parametros, devuelve, abstracto }) => {
    const recibe = parametros.map((tipo, cual) => `${escribirTipo(tipo)} p${cual}`).join(', ');
    const vuelta = escribirTipo(devuelve);
    const hace = vuelta === 'void' ? '' : ` return ${vuelta === 'int' ? '0' : 'null'}; `;
    return `  public ${abstracto ? 'abstract ' : ''}${vuelta} ${suyo}(${recibe})${abstracto ? ';' : ` {${hace}}`}`;
  });
  return `${cabecera}${hereda} {\n${cuerpo.join('\n')}\n}`;
}

const corto = (nombre: string): string => nombre.replace('java/lang/', '');

/** Los métodos de una clase, cada uno en una línea: qué recibe, qué firma lleva y, si es puente, qué hace. */
function leerClase(texto: string): readonly string[] {
  const nombre = /^(?:abstract class|interface) (\w+)/mu.exec(texto)?.[1] ?? '';
  return [...texto.matchAll(/^ {2}\S.* (\w+)\(.*\);\n(?: {4}.*\n|\n(?= {4}))*/gmu)].map(
    ([metodo, suyo = '']) => {
      const descriptor = /descriptor: (\S+)/u.exec(metodo)?.[1] ?? '';
      const base = `${nombre}.${suyo}${descriptor}`;
      if (!metodo.includes('ACC_BRIDGE')) {
        const firma = /Signature: #\d+\s+\/\/ (\S+)/u.exec(metodo)?.[1];
        return firma === undefined ? base : `${base} ${firma}`;
      }
      const hace = [
        ...metodo.matchAll(/^\s+\d+: (checkcast|invoke\w+)\s.*\/\/ (?:class|\w*Method) (\S+)/gmu),
      ].map(([, orden = '', que = '']) => (orden === 'checkcast' ? `(${corto(que)})` : `${orden} ${que}`));
      return `${base} puente: ${hace.join(' ')}`;
    },
  );
}

CASOS.forEach((clases, cual) => {
  mkdirSync(join(carpeta, String(cual)));
  writeFileSync(join(carpeta, String(cual), 'Programa.java'), clases.map(escribir).join('\n'));
});
const salida = execFileSync(
  'java',
  [join(import.meta.dirname, 'Compilar.java'), ...CASOS.map((_, cual) => String(cual))],
  { cwd: carpeta, encoding: 'utf8', maxBuffer: 1 << 30 },
);
const medidos = salida
  .split(/^== \d+\n/mu)
  .slice(1)
  .map((texto) =>
    texto.startsWith('no compila')
      ? null
      : texto
          .split(/^Classfile .*\n/mu)
          .slice(1)
          .flatMap(leerClase)
          .toSorted(),
  );

let distintos = 0;
medidos.forEach((medido, cual) => {
  const clases = CASOS[cual];
  if (medido === null || clases === undefined) return;
  const modelo = loQueDiceElModelo(clases);
  if (JSON.stringify(modelo) === JSON.stringify(medido)) return;
  distintos += 1;
  if (distintos > 5) return;
  process.stdout.write(`${clases.map(escribir).join('\n')}\n`);
  process.stdout.write(`  javac:  ${medido.filter((uno) => !modelo.includes(uno)).join('\n          ')}\n`);
  process.stdout.write(`  modelo: ${modelo.filter((uno) => !medido.includes(uno)).join('\n          ')}\n\n`);
});
const compilados = medidos.filter((uno) => uno !== null);
const puentes = compilados.flat().filter((uno) => uno.includes('puente:')).length;
const herramienta = execFileSync('javac', ['--version'], { encoding: 'utf8' }).trim();
process.stdout.write(
  `${herramienta}: ${compilados.length} de ${CASOS.length} compilan, ${puentes} puentes, ${distintos} distintos\n`,
);
rmSync(carpeta, { recursive: true });
writeFileSync(
  new URL('medidas.json', import.meta.url),
  JSON.stringify({ semilla: SEMILLA, herramienta, programas: medidos }),
);
