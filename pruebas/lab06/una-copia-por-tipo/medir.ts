/**
 * Compila los mismos proyectos con G++, `rustc` y `javac`, y mira qué copias de `maximo` han escrito y qué
 * queda en el programa. Guarda en `medidas.json` lo que ha salido, para que la CI lo compruebe sin ellos.
 *
 *     node pruebas/lab06/una-copia-por-tipo/medir.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFINICIONES, tipoEn } from '#dominio/laboratorios/lab06/una-copia-por-tipo/nombres.ts';
import { TIPOS } from '#dominio/laboratorios/lab06/una-copia-por-tipo/tipos.ts';
import type { Uso } from '#dominio/laboratorios/lab06/una-copia-por-tipo/tipos.ts';
import { CASOS, SEMILLA } from './casos.ts';
import { proyectoDe } from './modelo.ts';
import type { Proyecto } from './modelo.ts';

const carpeta = mkdtempSync(join(tmpdir(), 'lab06-copias-'));
const correr = (orden: string, ...argumentos: readonly string[]): string =>
  execFileSync(orden, argumentos, { cwd: carpeta, encoding: 'utf8', maxBuffer: 1 << 28 });
const guardar = (archivo: string, texto: string): void => {
  writeFileSync(join(carpeta, archivo), texto);
};
const version = (orden: string): string => correr(orden, '--version').split('\n')[0]?.trim() ?? '';

interface Funcion {
  readonly simbolo: string;
  readonly bytes: number;
}

const deRust = (simbolo: string): string => simbolo.replace(/^\w+::/u, '').replace('alloc::string::', '');

/** Las funciones `maximo` de un objeto o de un programa, con lo que ocupan. */
const maximosDe = (archivo: string, ...opciones: readonly string[]): readonly Funcion[] =>
  correr('nm', '-S', '--defined-only', ...opciones, archivo)
    .split('\n')
    .flatMap((linea) => {
      const [, bytes = '0', simbolo = ''] = /^\w+ (\w+) \w (.*maximo.*)$/u.exec(linea) ?? [];
      return simbolo === '' ? [] : [{ simbolo: deRust(simbolo), bytes: Number.parseInt(bytes, 16) }];
    });

const numerados = (usos: readonly Uso[]) => usos.map((uso, posicion) => ({ ...uso, numero: posicion + 1 }));
const archivosDe = (usos: readonly Uso[]): readonly number[] =>
  [...new Set(usos.map(({ archivo }) => archivo))].toSorted((uno, otro) => uno - otro);

function medirCpp(usos: readonly Uso[]): Pick<Proyecto, 'archivos' | 'programa'> {
  const archivos = archivosDe(usos);
  const objetos = archivos.map((archivo) => {
    const llamadas = numerados(usos).flatMap(({ archivo: suyo, tipo, numero }) => {
      const nombre = tipoEn('cpp', tipo);
      return suyo === archivo
        ? [`${nombre} uso_${numero}(${nombre} a, ${nombre} b) { return maximo(a, b); }`]
        : [];
    });
    guardar(`parte${archivo}.cpp`, ['#include <string>', DEFINICIONES.cpp, ...llamadas].join('\n'));
    correr('g++', '-std=c++23', '-O0', '-c', `parte${archivo}.cpp`);
    return `parte${archivo}.o`;
  });
  guardar('main.cpp', 'int main() {}');
  correr('g++', 'main.cpp', ...objetos, '-o', 'programa');
  return {
    archivos: archivos
      .flatMap((archivo) => maximosDe(`parte${archivo}.o`).map(({ simbolo }) => `${archivo} ${simbolo}`))
      .toSorted(),
    programa: maximosDe('programa')
      .map(({ simbolo }) => simbolo)
      .toSorted(),
  };
}

function medirRust(usos: readonly Uso[]): readonly string[] {
  const modulos = archivosDe(usos).map((archivo) => {
    const llamadas = numerados(usos).flatMap(({ archivo: suyo, tipo, numero }) => {
      const nombre = tipoEn('rust', tipo);
      return suyo === archivo
        ? [`pub fn uso_${numero}(a: ${nombre}, b: ${nombre}) -> ${nombre} { super::maximo(a, b) }`]
        : [];
    });
    return `pub mod parte${archivo} { ${llamadas.join('\n')} }`;
  });
  guardar(
    'proyecto.rs',
    [
      '#![crate_type = "cdylib"]',
      '#![allow(dead_code)]',
      '#[inline(never)]',
      DEFINICIONES.rust,
      ...modulos,
      // Sin una referencia que se conserve, `rustc` tiraría todo el proyecto por no usarlo nadie.
      ...numerados(usos).map(({ archivo, tipo, numero }) => {
        const nombre = tipoEn('rust', tipo);
        return `#[used] static USO_${numero}: fn(${nombre}, ${nombre}) -> ${nombre} = parte${archivo}::uso_${numero};`;
      }),
    ].join('\n'),
  );
  correr('rustc', '--edition=2024', '-O', 'proyecto.rs', '-o', 'proyecto.so');
  return maximosDe('proyecto.so', '-C')
    .map(({ simbolo }) => simbolo)
    .toSorted();
}

/** El bytecode de un método, sin las instrucciones que cargan argumentos ni la vuelta. */
const bytecodeDe = (texto: string, metodo: string): string =>
  (texto.split(new RegExp(` ${metodo}\\(.*\\);\\n\\s+Code:\\n`, 'u'))[1] ?? '')
    .split(/\n\s*\n|\n\}/u)[0]
    ?.split('\n')
    .flatMap((linea) => {
      const [, instruccion = '', resto = ''] = /^\s+\d+: (\w+)(.*)$/u.exec(linea) ?? [];
      if (!/^(?:invoke|checkcast)/u.test(instruccion)) return [];
      const destino = /\/\/ (?:Method|class) (?:java\/lang\/)?([\w./]+)/u.exec(resto)?.[1] ?? '';
      return [`${instruccion} ${destino.replace(/^Maximo\./u, '')}`];
    })
    .join('; ') ?? '';

function medirJava(proyectos: readonly (readonly Uso[])[]): readonly (readonly string[])[] {
  guardar('Maximo.java', `class Maximo { ${DEFINICIONES.java} }`);
  const clases = proyectos.map((usos, cual) => {
    const llamadas = numerados(usos).map(({ tipo, numero }) => {
      const nombre = tipoEn('java', tipo);
      return `static ${nombre} uso_${numero}(${nombre} a, ${nombre} b) { return Maximo.maximo(a, b); }`;
    });
    guardar(`Proyecto${cual}.java`, `class Proyecto${cual} { ${llamadas.join('\n')} }`);
    return `Proyecto${cual}`;
  });
  correr('javac', 'Maximo.java', ...clases.map((clase) => `${clase}.java`));
  return proyectos.map((usos, cual) => {
    const texto = correr('javap', '-c', '-p', `Proyecto${cual}.class`);
    return numerados(usos).map(({ numero }) => bytecodeDe(texto, `uso_${numero}`));
  });
}

/** Las copias con las optimizaciones puestas: instrucciones y tamaños. */
function medirCopias(): Readonly<Record<string, { bytes: number; instrucciones: readonly string[] }>> {
  guardar(
    'copias.cpp',
    [
      '#include <string>',
      DEFINICIONES.cpp,
      ...TIPOS.map((tipo) => {
        const nombre = tipoEn('cpp', tipo);
        return `template ${nombre} maximo(${nombre}, ${nombre});`;
      }),
    ].join('\n'),
  );
  correr('g++', '-std=c++23', '-O2', '-c', 'copias.cpp');
  guardar(
    'copias.rs',
    [
      '#![crate_type = "lib"]',
      `pub ${DEFINICIONES.rust}`,
      ...TIPOS.map((tipo, cual) => {
        const nombre = tipoEn('rust', tipo);
        return `#[used] static C${cual}: fn(${nombre}, ${nombre}) -> ${nombre} = maximo::<${nombre}>;`;
      }),
    ].join('\n'),
  );
  correr(
    'rustc',
    '--edition=2024',
    '-O',
    '-Ccodegen-units=1',
    '--emit=obj',
    'copias.rs',
    '-o',
    'copias-rs.o',
  );
  return Object.fromEntries(
    [
      { objeto: 'copias.o', opciones: [] },
      { objeto: 'copias-rs.o', opciones: ['-C'] },
    ].flatMap(({ objeto, opciones }) => {
      const volcado = correr('objdump', '-d', ...opciones, '-M', 'intel', '--no-show-raw-insn', objeto);
      const cuerpos = new Map(
        volcado.split(/\n(?=[0-9a-f]+ <)/u).map((parte) => {
          const simbolo = deRust(/^[0-9a-f]+ <(.*)>:/u.exec(parte)?.[1] ?? '');
          const instrucciones = [...parte.matchAll(/^\s+[0-9a-f]+:\t(.*)$/gmu)].map(([, una = '']) =>
            una.replace(/\s+/gu, ' ').trim(),
          );
          return [simbolo, instrucciones] as const;
        }),
      );
      return maximosDe(objeto, ...opciones).map(
        ({ simbolo, bytes }) => [simbolo, { bytes, instrucciones: cuerpos.get(simbolo) ?? [] }] as const,
      );
    }),
  );
}

function medirMetodo(): { bytes: number; descriptor: string; instrucciones: readonly string[] } {
  const texto = correr('javap', '-v', '-p', 'Maximo.class');
  const metodo = texto.split(' maximo(')[1] ?? '';
  const instrucciones = [...metodo.matchAll(/^\s+(\d+): (\w+)(.*)$/gmu)].map(
    ([, sitio = '', nombre = '', resto = '']) => {
      const destino = /\/\/ InterfaceMethod java\/lang\/(.*)$/u.exec(resto)?.[1];
      const salto = /^\s+(\d+)$/u.exec(resto)?.[1];
      return { sitio: Number(sitio), texto: [nombre, destino ?? salto].filter(Boolean).join(' ') };
    },
  );
  const cuantas = instrucciones.findIndex(({ texto: una }) => una === 'areturn') + 1;
  return {
    bytes: (instrucciones[cuantas - 1]?.sitio ?? 0) + 1,
    descriptor: /descriptor: (\S+)/u.exec(metodo)?.[1] ?? '',
    instrucciones: instrucciones.slice(0, cuantas).map(({ texto: una }) => una),
  };
}

const deJava = medirJava(CASOS);
const proyectos = CASOS.map((usos, cual): Proyecto => ({
  ...medirCpp(usos),
  rust: medirRust(usos),
  java: deJava[cual] ?? [],
}));
const distintos = proyectos.filter((medido, cual) => {
  const modelo = proyectoDe(CASOS[cual] ?? []);
  const igual = JSON.stringify(medido) === JSON.stringify({ ...modelo });
  if (!igual) process.stdout.write(`${JSON.stringify({ medido, modelo }, null, 1)}\n`);
  return !igual;
});
const copias = medirCopias();
const metodo = medirMetodo();
const herramientas = [version('g++'), version('rustc'), version('javac')];
process.stdout.write(
  `${proyectos.length} proyectos, ${distintos.length} distintos (${herramientas.join('; ')})\n`,
);
process.stdout.write(`${JSON.stringify({ copias, metodo }, null, 1).slice(0, 4000)}\n`);
rmSync(carpeta, { recursive: true });
writeFileSync(
  new URL('medidas.json', import.meta.url),
  JSON.stringify({ semilla: SEMILLA, herramientas, proyectos, copias, metodo }),
);
