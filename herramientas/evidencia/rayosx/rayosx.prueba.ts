/**
 * Rayos X de verdad, con GCC y Clang dentro del aislamiento. En la integración continua no hay bwrap y se
 * saltan: allí se comprueba lo generado, no se genera.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CapaDeRayosX, LineaDeCapa, ManifiestoDeRayosX } from '#dominio/evidencia/evidencia.ts';
import { radiografia } from '#dominio/evidencia/radiografia.ts';
import { textoDeTramo } from '#dominio/evidencia/trozo.ts';
import { leerRayosX } from '#infra/evidencia/rayosx.ts';
import { ejecutarAislado, prepararEntorno } from '../aislamiento.ts';
import type { Entorno } from '../aislamiento.ts';
import type { Desenlace } from '../reparto.ts';
import { generarRayosX } from './generar.ts';

const hay = (programa: string, ...argumentos: string[]): boolean =>
  spawnSync(programa, argumentos, { stdio: 'ignore' }).status === 0;
const disponible =
  hay('bwrap', '--version') &&
  hay('systemd-run', '--user', '--scope', '--quiet', 'true') &&
  ['gcc', 'clang', 'ld.lld', 'llvm-symbolizer', 'llvm-nm', 'objdump'].every((uno) => hay(uno, '--version'));

const PACIENCIA = 120_000;

const EN_C = `#include <stdio.h>
#define DOBLE(x) ((x) * 2)

static int mitad(int x) {
    return x / 2;
}

int suma(const int *v, int n) {
    int s = 0; /* año */ static int veces;
    for (int i = 0; i < n; i++) {
        s += v[i];
    }
    veces++;
    if (s > 10) s = DOBLE(s);
    return mitad(s);
}

int main(void) {
    int v[] = {1, 2, 3};
    printf("%d\\n", suma(v, 3));
}
`;
const EN_CPP = `struct Base { virtual int area() const = 0; int lado; };
struct Cuadrado final : Base {
    int area() const override { return lado * lado; }
};
template <class T> T mayor(T a, T b) { return a > b ? a : b; }
int dos(const Base &a, const Base &b) {
    return mayor(a.area(), b.area());
}
int uno(const Cuadrado &c) { return c.area(); }
`;

describe.skipIf(!disponible)('generar unos rayos X', () => {
  let entorno: Entorno;
  let raiz = '';

  const generar = async (
    id: `rx-${string}`,
    archivo: string,
    codigo: string,
    resto: Pick<ManifiestoDeRayosX, 'capas'> & Partial<ManifiestoDeRayosX>,
  ): Promise<Desenlace> => {
    const carpeta = join(raiz, 'rayosx', id);
    await mkdir(carpeta, { recursive: true });
    await writeFile(join(carpeta, archivo), codigo);
    await writeFile(join(carpeta, 'manifiesto.json'), JSON.stringify({ id, titulo: id, archivo, ...resto }));
    return generarRayosX(entorno, raiz, id, false);
  };
  const capas = async (id: string): Promise<ReadonlyMap<string, CapaDeRayosX>> => {
    const lectura = await leerRayosX(raiz, id);
    if (!lectura.bien) throw new Error(lectura.defectos.join('\n'));
    return new Map(radiografia(lectura.carpeta)?.capas.map((capa) => [capa.id, capa]));
  };
  /** De qué trozos salen las líneas que dicen algo, con los tabuladores leídos como espacios. */
  const conTexto = (
    codigo: string,
    capa: CapaDeRayosX | undefined,
    busca: string | RegExp,
  ): readonly string[][] =>
    (capa?.lineas ?? [])
      .filter(({ texto }) => {
        const legible = texto.replaceAll('\t', ' ');
        return typeof busca === 'string' ? legible.includes(busca) : busca.test(legible);
      })
      .map(({ origenes }) => origenes.map((origen) => textoDeTramo(codigo, origen)));

  beforeAll(async () => {
    entorno = await prepararEntorno();
    raiz = await mkdtemp(join(tmpdir(), 'estratos-rx-prueba-'));
  });
  afterAll(async () => {
    await rm(raiz, { recursive: true, force: true });
    await rm(entorno.etc, { recursive: true, force: true });
  });

  it(
    'une cada instrucción de GCC con la expresión de la que sale',
    async () => {
      const desenlace = await generar('rx-gcc', 'suma.c', EN_C, {
        capas: [
          { id: 'o0', genera: 'ensamblador', opciones: '-std=c23 -O0' },
          { id: 'o2', genera: 'ensamblador', opciones: '-std=c23 -O2' },
          { id: 'bytes', genera: 'codigo-maquina', opciones: '-std=c23 -O2' },
        ],
        notas: [{ capa: 'o2', contiene: 'addl (%rdi)', de: 's += v[i]', texto: 'Lee y suma.' }],
      });
      expect(desenlace).toEqual({ clase: 'guardado', cambios: true });
      const suyas = await capas('rx-gcc');
      expect(suyas.get('o2')).toMatchObject({
        profundidad: 'ensamblador',
        procedencia: { orden: 'gcc -std=c23 -O2 -S -o - suma.c' },
      });
      expect(suyas.get('o2')?.variante).toMatch(/^x86-64 · GCC \d+\.\d+ · -O2$/u);
      expect(conTexto(EN_C, suyas.get('o2'), 'addl (%rdi)')).toEqual([['s += v[i]']]);
      expect(conTexto(EN_C, suyas.get('o2'), 'suma:')).toEqual([['int suma(const int *v, int n)']]);
            // «mitad» se ha integrado en «suma»: la instrucción sale de su división y de quien la llama.
      expect(conTexto(EN_C, suyas.get('o2'), 'sarl')).toContainEqual(['x / 2', 'mitad(s)']);
      expect(conTexto(EN_C, suyas.get('o0'), /./u).flat()).toContain('s = DOBLE(s)');
      expect(conTexto(EN_C, suyas.get('o0'), '.comm veces')).toEqual([['static int veces']]);
      expect(conTexto(EN_C, suyas.get('bytes'), '<suma>:')).toEqual([['int suma(const int *v, int n)']]);
      expect(await generarRayosX(entorno, raiz, 'rx-gcc', false)).toEqual({ clase: 'al-dia' });
      expect(await generarRayosX(entorno, raiz, 'rx-gcc', true)).toEqual({ clase: 'guardado', cambios: false });
    },
    PACIENCIA,
  );

  it(
    'cada línea coincide con la que dice objdump, que lee la depuración por su cuenta',
    async () => {
      const opciones = '-std=c23 -O2 -fcf-protection=none';
      await generar('rx-contraste', 'suma.c', EN_C, {
        capas: [
          { id: 'gcc', genera: 'codigo-maquina', opciones },
          { id: 'clang', genera: 'codigo-maquina', compilador: 'clang', opciones },
        ],
      });
      const suyas = await capas('rx-contraste');
      const carpeta = join(raiz, 'rayosx/rx-contraste');
      for (const compilador of ['gcc', 'clang']) {
        const { salida } = await ejecutarAislado(entorno, {
          carpeta,
          orden: `${compilador} ${opciones} -g -c -o /tmp/x.o suma.c && objdump -dlw /tmp/x.o`,
          segundos: 60,
          memoriaMiB: 2048,
          gpu: false,
        });
        let linea = 0;
        const segunObjdump: [string, number][] = [];
        for (const texto of salida.split('\n')) {
          const nueva = /^\S*suma\.c:(\d+)/u.exec(texto)?.[1];
          if (nueva !== undefined) linea = Number(nueva);
          const direccion = /^\s+([0-9a-f]+):\t/u.exec(texto)?.[1];
          if (direccion !== undefined) segunObjdump.push([direccion, linea]);
        }
        const propias = (suyas.get(compilador)?.lineas ?? []).flatMap(({ texto, origenes: [origen] }) => {
          const direccion = /^\s+([0-9a-f]+):\t/u.exec(texto)?.[1];
          return direccion === undefined ? [] : [{ direccion, origen, texto }];
        });
        expect(propias.map(({ direccion }) => direccion)).toEqual(segunObjdump.map(([direccion]) => direccion));
        const discrepan = propias.filter(({ origen }, indice) => {
          const esperada = segunObjdump[indice]?.[1] ?? 0;
          return origen !== undefined && (esperada < origen.linea || esperada > origen.lineaFinal);
        });
        expect(discrepan).toEqual([]);
        expect(propias.filter(({ origen }) => origen !== undefined).length).toBeGreaterThan(30);
      }
    },
    PACIENCIA,
  );

  it(
    'Clang da el árbol, el LLVM IR y otras arquitecturas',
    async () => {
      const codigo = EN_C.replace('#include <stdio.h>', 'int printf(const char *, ...);');
      const desenlace = await generar('rx-clang', 'suma.c', codigo, {
        capas: [
          { id: 'arbol', genera: 'arbol-clang', opciones: '-std=c23' },
          { id: 'ir', genera: 'llvm-ir', opciones: '-std=c23 -O1' },
          { id: 'arm', genera: 'ensamblador', arquitectura: 'aarch64', opciones: '-std=c23 -O1' },
          { id: 'arm-bytes', genera: 'codigo-maquina', arquitectura: 'aarch64', opciones: '-std=c23 -O1' },
          { id: 'riscv', genera: 'ensamblador', arquitectura: 'riscv64', opciones: '-std=c23 -O1' },
          { id: 'riscv-bytes', genera: 'codigo-maquina', arquitectura: 'riscv64', opciones: '-std=c23 -O1' },
        ],
      });
      expect(desenlace).toEqual({ clase: 'guardado', cambios: true });
      const suyas = await capas('rx-clang');
      const de = (capa: string, busca: string | RegExp): readonly string[][] =>
        conTexto(codigo, suyas.get(capa), busca);
      expect(de('arbol', 'CompoundAssignOperator')).toEqual([['s += v[i]']]);
      expect(de('arbol', 'FunctionDecl used mitad')).toHaveLength(1);
      expect(suyas.get('arbol')?.lineas.every(({ texto }) => !/0x[0-9a-f]{6}/u.test(texto))).toBe(true);
      expect(de('ir', 'sdiv i32')).toEqual([['x / 2', 'mitad(s)']]);
      expect(de('ir', /^define .*@suma\(/u)).toEqual([['int suma(const int *v, int n)']]);
      expect(suyas.get('ir')?.lineas.some(({ texto }) => texto.includes('!dbg'))).toBe(false);
      expect(de('arm', 'bl printf')).toEqual([['printf("%d\\n", suma(v, 3))']]);
      expect(de('arm-bytes', 'bl 0x')).toEqual([['printf("%d\\n", suma(v, 3))']]);
      // En RISC-V, «call» son dos instrucciones y las dos salen de la misma llamada.
      expect(de('riscv', 'call printf')).toEqual([['printf("%d\\n", suma(v, 3))']]);
      expect(de('riscv-bytes', 'jalr')).toEqual([['printf("%d\\n", suma(v, 3))']]);
      expect(suyas.get('riscv')?.gramatica).toBe('riscv');
    },
    PACIENCIA,
  );

  it(
    'entiende C++: métodos, plantillas y dónde cae cada campo',
    async () => {
      const desenlace = await generar('rx-cpp', 'figura.cpp', EN_CPP, {
        capas: [
          { id: 'tipos', genera: 'disposicion', opciones: '-std=c++23' },
          { id: 'o2', genera: 'ensamblador', opciones: '-std=c++23 -O2' },
          { id: 'clang', genera: 'ensamblador', compilador: 'clang', opciones: '-std=c++23 -O2' },
          { id: 'arbol', genera: 'arbol-clang', opciones: '-std=c++23' },
        ],
      });
      expect(desenlace).toEqual({ clase: 'guardado', cambios: true });
      const suyas = await capas('rx-cpp');
      const de = (capa: string, busca: string | RegExp): readonly string[][] =>
        conTexto(EN_CPP, suyas.get(capa), busca);
      expect(de('tipos', 'int lado')).toContainEqual(['int lado']);
      expect(de('o2', '_Z3dosRK4BaseS1_:')).toEqual([['int dos(const Base &a, const Base &b)']]);
      expect(de('clang', 'callq *')).toEqual([['a.area()'], ['b.area()']]);
      expect(de('o2', 'cmovge').flat()).toContain('mayor(a.area(), b.area())');
    },
    PACIENCIA,
  );

  it(
    'enseña lo que dice el compilador cuando el código no compila',
    async () => {
      const desenlace = await generar('rx-roto', 'roto.c', 'int f(void) { return x; }\n', {
        capas: [{ id: 'o2', genera: 'ensamblador', opciones: '-O2' }],
      });
      expect(desenlace).toMatchObject({ clase: 'fallo' });
      expect(JSON.stringify(desenlace)).toContain('roto.c:1:22: error');
      const sinCabeceras = await generar('rx-cabecera', 'f.c', '#include <stdio.h>\nint f(void) { return 1; }\n', {
        capas: [{ id: 'arm', genera: 'ensamblador', arquitectura: 'aarch64' }],
      });
      expect(JSON.stringify(sinCabeceras)).toContain('Para aarch64 no hay biblioteca de C');
    },
    PACIENCIA,
  );

  it(
    'guarda las capas aunque una nota no encuentre su línea, para que el autor vea qué hay',
    async () => {
      const pedido = {
        capas: [{ id: 'o2', genera: 'ensamblador', opciones: '-O2' }],
        notas: [{ capa: 'o2', contiene: 'idiv', texto: 'Divide.' }],
      } as const;
      const codigo = 'int f(int x) { return x / 2; }\n';
      const primero = await generar('rx-nota', 'f.c', codigo, { capas: pedido.capas, notas: pedido.notas });
      expect(JSON.stringify(primero)).toContain('la nota de «idiv» no encuentra su línea en la capa «o2»');
      const lineas: readonly LineaDeCapa[] = (await capas('rx-nota')).get('o2')?.lineas ?? [];
      expect(lineas.some(({ texto }) => texto.includes('sarl'))).toBe(true);
      const segundo = await generar('rx-nota', 'f.c', codigo, {
        capas: pedido.capas,
        notas: [{ capa: 'o2', contiene: 'sarl', texto: 'Divide desplazando.' }],
      });
      expect(segundo).toEqual({ clase: 'al-dia' });
    },
    PACIENCIA,
  );
});
