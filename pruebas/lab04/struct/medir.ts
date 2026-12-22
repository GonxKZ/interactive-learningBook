/**
 * Contrasta el modelo de disposición de `lab04/struct` contra GCC y Clang reales en x86-64, más una
 * comprobación cruzada con `pahole`, y guarda el resultado en `contraste.json` para que la CI lo
 * verifique sin necesitar compiladores.
 *
 * Uso: node pruebas/lab04/struct/medir.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escribirDeclaraciones } from '#dominio/laboratorios/lab04/comun/codigo.ts';
import { generarCasos } from '#dominio/laboratorios/lab04/comun/_pruebas/generador.ts';
import type { Caso } from '#dominio/laboratorios/lab04/comun/_pruebas/generador.ts';
import { huellaDelCodigo, huellaDelModelo } from './huella.ts';

const SEMILLAS = [4425, 987_654];
/** Declaraciones con cada semilla. */
const CASOS = 20_000;
/** Las primeras se guardan, para que la integración continua las repita sin compilar nada. */
const GUARDADOS = 2000;
const LOTE = 100;

/** Dónde está el primer bit encendido y cuántos lo están. Si no van seguidos, sale un aviso en su lugar. */
const DECIR_BITS = [
  'static void decir_bits(const char *quien, const unsigned char *b, size_t n) {',
  '    size_t primero = 0, cuantos = 0, ultimo = 0;',
  '    for (size_t i = 0; i < 8 * n; i++) {',
  '        if (!((b[i / 8] >> (i % 8)) & 1u)) continue;',
  '        if (cuantos++ == 0) primero = i;',
  '        ultimo = i;',
  '    }',
  '    if (cuantos == 0 || ultimo - primero + 1 != cuantos) printf("%s@partido", quien);',
  '    else printf("%s@%zu+%zu", quien, primero, cuantos);',
  '}',
] as const;

interface Compilador {
  readonly nombre: string;
  readonly binC: string;
  readonly binCpp: string;
}

const COMPILADORES: readonly Compilador[] = [
  { nombre: 'gcc', binC: 'gcc', binCpp: 'g++' },
  { nombre: 'clang', binC: 'clang', binCpp: 'clang++' },
];

function primeraLinea(orden: string, args: readonly string[]): string {
  return execFileSync(orden, args, { encoding: 'utf8' }).trim().split('\n')[0] ?? '';
}

function bloqueC(caso: Caso, indice: number): string {
  const { tipos, agregado } = caso;
  const prefijo = agregado.clase === 'struct' ? 'struct' : 'union';
  const codigo = escribirDeclaraciones(tipos, agregado, 'c');
  const tieneFlexible = agregado.miembros.some(({ flexible }) => flexible === true);
  const lineas: string[] = [
    `static void caso_${indice}(void) {`,
    codigo
      .split('\n')
      .map((l) => `    ${l}`)
      .join('\n'),
    `    printf("${indice}\\t%zu/%zu|", sizeof(${prefijo} S), _Alignof(${prefijo} S));`,
  ];
  const nombrados = agregado.miembros.filter(({ anonimo }) => anonimo !== true);
  nombrados.forEach((miembro, pos) => {
    const sep = pos === 0 ? '' : ',';
    if (miembro.bits !== undefined) {
      lineas.push(`    {`);
      lineas.push(`        ${prefijo} S obj;`);
      lineas.push(`        memset(&obj, 0, sizeof(obj));`);
      lineas.push(`        obj.${miembro.nombre} = -1;`);
      lineas.push(
        `        decir_bits("${sep}m:${miembro.nombre}", (const unsigned char *)&obj, sizeof(obj));`,
      );
      lineas.push(`    }`);
    } else if (tieneFlexible) {
      lineas.push(
        `    printf("${sep}m:${miembro.nombre}@%zu", 8 * offsetof(${prefijo} S, ${miembro.nombre}));`,
      );
    } else {
      lineas.push(
        `    printf("${sep}m:${miembro.nombre}@%zu", 8 * offsetof(${prefijo} S, ${miembro.nombre}));`,
      );
    }
  });
  lineas.push(`    putchar('\\n');`);
  lineas.push(`}`);
  return lineas.join('\n');
}

function bloqueCpp(caso: Caso, indice: number): string {
  const { tipos, agregado } = caso;
  const codigo = escribirDeclaraciones(tipos, agregado, 'c++');
  const lineas: string[] = [
    `static void caso_${indice}() {`,
    codigo
      .split('\n')
      .map((l) => `    ${l}`)
      .join('\n'),
    `    S obj;`,
    `    const auto *base_ptr = reinterpret_cast<const unsigned char *>(&obj);`,
    `    std::printf("${indice}\\t%zu/%zu|", sizeof(S), alignof(S));`,
  ];
  let primero = true;
  for (const base of agregado.bases ?? []) {
    const sep = primero ? '' : ',';
    primero = false;
    lineas.push(
      `    std::printf("${sep}B:${base}@%zu", 8 * static_cast<std::size_t>(reinterpret_cast<const unsigned char *>(static_cast<const ${base} *>(&obj)) - base_ptr));`,
    );
  }
  for (const miembro of agregado.miembros) {
    if (miembro.anonimo === true) continue;
    const sep = primero ? '' : ',';
    primero = false;
    if (miembro.bits !== undefined) {
      lineas.push(`    {`);
      lineas.push(`        S tmp;`);
      lineas.push(`        std::memset(&tmp, 0, sizeof(tmp));`);
      lineas.push(`        tmp.${miembro.nombre} = ${miembro.tipo === 'bool' ? 'true' : '-1'};`);
      lineas.push(
        `        decir_bits("${sep}m:${miembro.nombre}", reinterpret_cast<const unsigned char *>(&tmp), sizeof(tmp));`,
      );
      lineas.push(`    }`);
    } else {
      lineas.push(
        `    std::printf("${sep}m:${miembro.nombre}@%zu", 8 * static_cast<std::size_t>(reinterpret_cast<const unsigned char *>(&obj.${miembro.nombre}) - base_ptr));`,
      );
    }
  }
  lineas.push(`    std::putchar('\\n');`);
  lineas.push(`}`);
  return lineas.join('\n');
}

function medirLote(
  dir: string,
  compilador: Compilador,
  lenguaje: 'c' | 'c++',
  entradas: readonly { readonly indice: number; readonly caso: Caso }[],
  loteId: number,
): Map<number, string> {
  const esC = lenguaje === 'c';
  const ext = esC ? 'c' : 'cpp';
  const fuente = join(dir, `${compilador.nombre}_${ext}_${loteId}.${ext}`);
  const binario = join(dir, `${compilador.nombre}_${ext}_${loteId}.out`);
  const cabecera = esC
    ? ['#include <stddef.h>', '#include <stdio.h>', '#include <string.h>', ...DECIR_BITS].join('\n')
    : [
        '#include <stddef.h>',
        '#include <stdio.h>',
        '#include <cstddef>',
        '#include <cstdio>',
        '#include <cstring>',
        ...DECIR_BITS,
      ].join('\n');

  const funciones = entradas.map(({ caso, indice }) =>
    esC ? bloqueC(caso, indice) : bloqueCpp(caso, indice),
  );
  const llamadas = entradas.map(({ indice }) => `    caso_${indice}();`).join('\n');
  const programa = `${cabecera}\n\n${funciones.join('\n\n')}\n\nint main(void) {\n${llamadas}\n    return 0;\n}\n`;
  writeFileSync(fuente, programa, 'utf8');

  const bin = esC ? compilador.binC : compilador.binCpp;
  const std = esC ? '-std=c23' : '-std=c++23';
  execFileSync(bin, [std, '-O0', '-Wno-packed', '-Wno-attributes', fuente, '-o', binario], {
    stdio: 'pipe',
  });
  const salida = execFileSync(binario, [], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  rmSync(fuente);
  rmSync(binario);
  const mapa = new Map<number, string>();
  for (const linea of salida.trim().split('\n')) {
    if (linea === '') continue;
    const [indiceTexto = '', medida = ''] = linea.split('\t');
    mapa.set(Number(indiceTexto), medida);
  }
  return mapa;
}

function medirCompilador(dir: string, compilador: Compilador, casos: readonly Caso[]): readonly string[] {
  const porLenguaje = {
    c: casos.flatMap((caso, indice) => (caso.lenguaje === 'c' ? [{ indice, caso }] : [])),
    'c++': casos.flatMap((caso, indice) => (caso.lenguaje === 'c++' ? [{ indice, caso }] : [])),
  } as const;
  const resultados = new Map<number, string>();
  for (const lenguaje of ['c', 'c++'] as const) {
    const lista = porLenguaje[lenguaje];
    for (let inicio = 0; inicio < lista.length; inicio += LOTE) {
      const parcial = medirLote(dir, compilador, lenguaje, lista.slice(inicio, inicio + LOTE), inicio);
      for (const [k, v] of parcial) resultados.set(k, v);
    }
  }
  return casos.map((_, indice) => {
    const valor = resultados.get(indice);
    if (valor === undefined) throw new Error(`Falta la medida del caso ${indice} en ${compilador.nombre}`);
    return valor;
  });
}

function comprobarPahole(dir: string): { readonly version: string; readonly ejemplosComprobados: number } {
  const fuente = join(dir, 'pahole_check.c');
  const objeto = join(dir, 'pahole_check.o');
  writeFileSync(
    fuente,
    [
      'struct Huecos { char a; double b; char c; };',
      'struct Ordenada { double b; char a; char c; };',
      'struct Bits { unsigned a : 30; unsigned b : 4; unsigned char c : 2; };',
      'struct Huecos g1; struct Ordenada g2; struct Bits g3;',
    ].join('\n'),
    'utf8',
  );
  execFileSync('gcc', ['-std=c23', '-g', '-c', fuente, '-o', objeto]);
  const salida = execFileSync('pahole', [objeto], { encoding: 'utf8' });
  const esperados = [
    /struct Huecos[\s\S]*?\/\* size: 24, cachelines: 1/u,
    /struct Ordenada[\s\S]*?\/\* size: 16, cachelines: 1/u,
    /struct Bits[\s\S]*?\/\* size: 8, cachelines: 1/u,
  ];
  for (const patron of esperados) {
    if (!patron.test(salida)) throw new Error(`pahole no coincide con lo esperado:\n${salida}`);
  }
  return { version: primeraLinea('pahole', ['--version']), ejemplosComprobados: esperados.length };
}

const dir = mkdtempSync(join(tmpdir(), 'lab04-struct-'));
try {
  const casos = SEMILLAS.flatMap((semilla) => generarCasos(semilla, CASOS));
  const modelo = casos.map((caso) => huellaDelModelo(caso));
  const medidasPorCompilador: Record<string, readonly string[]> = {};
  const diferencias: Record<string, number> = {};

  for (const compilador of COMPILADORES) {
    const medidas = medirCompilador(dir, compilador, casos);
    medidasPorCompilador[compilador.nombre] = medidas;
    let dif = 0;
    for (const [i, caso] of casos.entries()) {
      if (medidas[i] !== modelo[i]) {
        dif += 1;
        if (dif <= 5) {
          process.stderr.write(
            `Diferencia ${compilador.nombre} caso ${i}: modelo=${modelo[i]} real=${medidas[i]}\n${escribirDeclaraciones(caso.tipos, caso.agregado, caso.lenguaje)}\n`,
          );
        }
      }
    }
    diferencias[compilador.nombre] = dif;
  }

  const gccMedidas = medidasPorCompilador['gcc'] ?? [];
  const clangMedidas = medidasPorCompilador['clang'] ?? [];
  let difEntreCompiladores = 0;
  for (let i = 0; i < casos.length; i += 1) {
    if (gccMedidas[i] !== clangMedidas[i]) difEntreCompiladores += 1;
  }
  const pahole = comprobarPahole(dir);

  const resumen = {
    semillas: SEMILLAS,
    casos: casos.length,
    herramientas: {
      gcc: primeraLinea('gcc', ['--version']),
      clang: primeraLinea('clang', ['--version']),
      pahole: pahole.version,
    },
    paholeComprobados: pahole.ejemplosComprobados,
    diferencias,
    diferenciasEntreCompiladores: difEntreCompiladores,
    codigo: huellaDelCodigo(casos.slice(0, GUARDADOS)),
    medidas: gccMedidas.slice(0, GUARDADOS),
  };

  const destino = new URL('contraste.json', import.meta.url);
  writeFileSync(destino, `${JSON.stringify(resumen, null, 2)}\n`, 'utf8');
  execFileSync('pnpm', ['exec', 'prettier', '--write', fileURLToPath(destino)]);
  process.stdout.write(
    `Contraste struct: ${casos.length} casos · GCC dif=${diferencias['gcc']} · Clang dif=${diferencias['clang']} · GCC vs Clang=${difEntreCompiladores} · pahole=${pahole.ejemplosComprobados}/3\n`,
  );
  if (diferencias['gcc'] !== 0 || diferencias['clang'] !== 0 || difEntreCompiladores !== 0) {
    process.exitCode = 1;
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
