/**
 * Rayos X de verdad, con los compiladores dentro del aislamiento. En la integración continua no hay bwrap y se
 * saltan: allí se comprueba lo generado, no se genera.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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
      expect(await generarRayosX(entorno, raiz, 'rx-gcc', true)).toEqual({
        clase: 'guardado',
        cambios: false,
      });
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
        expect(propias.map(({ direccion }) => direccion)).toEqual(
          segunObjdump.map(([direccion]) => direccion),
        );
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
    'lo que no se sabe de dónde sale se queda sin origen',
    async () => {
      const codigo = `enum { N = 64 };
int puts(const char *);
static int libre = 1;
int cuenta;
int suma(const int *v) {
    int s = 0;
    for (int i = 0; i < N; i++) s += v[i];
    return s;
}
void entrar(int v) {
    cuenta = v * 3;
    __asm__ volatile("1: lock decl %0\\n\\tjne 1b" : "+m"(libre));
}
void esperar(int v) {
    cuenta = v * 5;
    __asm__ volatile(".byte 0xf3, 0x90");
}
__asm__(".globl suelta\\nsuelta:\\n\\thlt\\n\\t.byte 0x90");
void saluda(void) { puts("hola"); }
`;
      const desenlace = await generar('rx-callado', 'callado.c', codigo, {
        capas: [
          { id: 'texto', genera: 'ensamblador', opciones: '-O1' },
          { id: 'bytes', genera: 'codigo-maquina', opciones: '-O1' },
          { id: 'texto-o0', genera: 'ensamblador', opciones: '-O0' },
          { id: 'bytes-o0', genera: 'codigo-maquina', opciones: '-O0' },
        ],
      });
      expect(desenlace).toEqual({ clase: 'guardado', cambios: true });
      const suyas = await capas('rx-callado');
      const de = (capa: string, busca: string | RegExp): readonly string[][] =>
        conTexto(codigo, suyas.get(capa), busca);
      expect(de('texto', /^\.L\w+:|\.string/u).flat()).toEqual([]);
      const cerrojo = String.raw`__asm__ volatile("1: lock decl %0\n\tjne 1b" : "+m"(libre))`;
      expect(de('texto', 'lock decl')).toEqual([[cerrojo]]);
      expect(de('bytes', /lock decl|\bjne .*<entrar/u)).toEqual([[cerrojo], [cerrojo]]);
      const espera = '__asm__ volatile(".byte 0xf3, 0x90")';
      expect(de('texto', '.byte 0xf3')).toEqual([[espera]]);
      expect(de('bytes', 'pause')).toEqual([[espera]]);
      // Con «-O0», el ensamblador no apunta la línea de unos bytes sueltos.
      expect(de('texto-o0', '.byte 0xf3')).toEqual([[]]);
      expect(de('bytes-o0', 'pause')).toEqual([[]]);
      // Ni lo que está fuera de toda función: el objeto le deja la línea de la anterior.
      expect(de('texto-o0', /^\s+hlt|0x90$/u).slice(-2)).toEqual([[], []]);
      expect(de('bytes-o0', 'hlt')).toEqual([[]]);
    },
    PACIENCIA,
  );

  it(
    'de las llamadas que se calculan, lo que se sabe',
    async () => {
      const codigo = `struct figura;
struct tabla { long lados; double (*area)(const struct figura *, int); };
struct figura { const struct tabla *t; };
int g(const struct figura *);
double una(const struct figura *p) { return p->t->area(p, g(p)); }
int iguales(int *p) { if (*p == 3) return 1; return 0; }
`;
      await generar('rx-calculada', 'calculada.c', codigo, {
        capas: [
          { id: 'ir', genera: 'llvm-ir', opciones: '-O2' },
          { id: 'clang', genera: 'ensamblador', compilador: 'clang', opciones: '-O2' },
          { id: 'gcc', genera: 'ensamblador', opciones: '-O0' },
        ],
      });
      const suyas = await capas('rx-calculada');
      const de = (capa: string, busca: string | RegExp): readonly string[][] =>
        conTexto(codigo, suyas.get(capa), busca);
      expect(de('ir', 'load ptr, ptr %area')).toEqual([['p->t->area']]);
      expect(de('ir', 'call double')).toEqual([['p->t->area(p, g(p))']]);
      expect(de('clang', 'movq 8(%rax)')).toEqual([['p->t->area']]);
      // Pasar los argumentos es parte de llamar, y no de «p».
      expect(de('clang', 'movl %eax, %esi')).toEqual([['p->t->area(p, g(p))']]);
      expect(de('gcc', 'cmpl $3')).toEqual([['*p == 3']]);
    },
    PACIENCIA,
  );

  it(
    'cada compilador sitúa las expresiones a su manera, y el origen es el mismo',
    async () => {
      const codigo = `int g(int);
struct Reloj { int hora; Reloj(int h) : hora(h) {} ~Reloj(); };
Reloj reloj(g(7));
int suma(int a, int b) { return a + b; }
long doble(int a) { return a * 2; }
int usa(const Reloj &r);
int temporal(int a) { return usa(Reloj(a)) + 1; }
int local(int a, int b) { int r = a + b; return r; }
int ultima(int a) { return a; } // Aquí acaba.
`;
      const pedida = { genera: 'ensamblador', opciones: '-std=c++23 -O2' } as const;
      const desenlace = await generar('rx-compiladores', 'suma.cpp', codigo, {
        capas: [
          { id: 'gcc', ...pedida },
          { id: 'clang', ...pedida, compilador: 'clang' },
          { id: 'gcc-o0', ...pedida, opciones: '-std=c++23 -O0' },
          { id: 'ir', genera: 'llvm-ir', opciones: '-std=c++23 -O0' },
        ],
      });
      expect(desenlace).toEqual({ clase: 'guardado', cambios: true });
      const suyas = await capas('rx-compiladores');
      const de = (capa: string, busca: string | RegExp): readonly string[][] =>
        conTexto(codigo, suyas.get(capa), busca);
      // La segunda es la de «local», y GCC ha perdido su sitio.
      expect(de('gcc', 'leal (%rdi,%rsi), %eax')).toEqual([['a + b'], []]);
      expect(de('clang', 'leal (%rdi,%rsi), %eax')).toEqual([['a + b'], ['a + b']]);
      expect(de('gcc-o0', 'addl %eax, %eax')).toEqual([['a * 2']]);
      expect(de('ir', 'sext i32 %mul')).toEqual([['a * 2']]);
      expect(de('ir', 'call void @_ZN5RelojD1Ev').at(0)).toEqual(['return usa(Reloj(a)) + 1']);
      // g++ sitúa lo que prepara las variables globales en la última llave del archivo.
      const preparan = ['gcc', 'gcc-o0'].flatMap((capa) => {
        const lineas = suyas.get(capa)?.lineas ?? [];
        const desde = lineas.findIndex(({ texto }) => /^_(?:GLOBAL__sub_I|Z41__static_init)/u.test(texto));
        return lineas.slice(desde).flatMap(({ origenes }) => origenes);
      });
      expect(preparan.length).toBeGreaterThan(0);
      expect(preparan.filter(({ linea }) => linea > 3)).toEqual([]);
    },
    PACIENCIA,
  );

  it(
    'la dirección de lo que se ejecuta antes de main no sale de la última variable',
    async () => {
      const codigo = 'int pide();\nint reloj = pide();\nint otra = 3;\n';
      const pedida = { genera: 'ensamblador', compilador: 'clang' } as const;
      const desenlace = await generar('rx-arranque', 'arranque.cpp', codigo, {
        capas: [
          { id: 'o0', ...pedida, opciones: '-O0' },
          { id: 'o2', ...pedida, opciones: '-O2' },
        ],
      });
      expect(desenlace).toEqual({ clase: 'guardado', cambios: true });
      const suyas = await capas('rx-arranque');
      for (const capa of ['o0', 'o2']) {
        expect(conTexto(codigo, suyas.get(capa), '.quad _GLOBAL__sub_I_')).toEqual([[]]);
        expect(conTexto(codigo, suyas.get(capa), '.long 3')).toEqual([['int otra = 3']]);
      }
    },
    PACIENCIA,
  );

  it(
    'lo que el compilador no sabe de dónde sale no se queda con el sitio de la instrucción anterior',
    async () => {
      const codigo = `int f(int *p, int n) {
    if (*p == 3) return 1;
    while (*p > 9) --*p;
    return n;
}
`;
      const pedida = { genera: 'ensamblador', opciones: '-O2' } as const;
      await generar('rx-heredado', 'heredado.c', codigo, {
        capas: [
          { id: 'gcc', ...pedida },
          { id: 'clang', ...pedida, compilador: 'clang' },
        ],
      });
      const suyas = await capas('rx-heredado');
      expect(conTexto(codigo, suyas.get('gcc'), 'cmpl $9')).toEqual([['*p > 9']]);
      // Es el valor que deja el bucle, y GCC no sabe de qué línea sale.
      expect(conTexto(codigo, suyas.get('gcc'), 'movl $9, (%rdi)')).toEqual([[]]);
      expect(conTexto(codigo, suyas.get('clang'), 'movl $1, %eax')).toEqual([[]]);
    },
    PACIENCIA,
  );

  it(
    'las fichas que pide una capa se enseñan, y si no hay ninguna lo dice',
    async () => {
      const codigo = 'int f(int *a, float *b) {\n    *a = 1;\n    *b = 0;\n    return *a;\n}\n';
      const con = (opciones: string) =>
        ({ capas: [{ id: 'ir', genera: 'llvm-ir', opciones, fichas: ['tbaa'] }] }) as const;
      expect(await generar('rx-fichas', 'f.c', codigo, con('-O2'))).toEqual({
        clase: 'guardado',
        cambios: true,
      });
      const lineas = (await capas('rx-fichas')).get('ir')?.lineas.map(({ texto }) => texto) ?? [];
      const etiqueta = /store i32 .*!tbaa (!\d+)$/u.exec(
        lineas.find((una) => una.includes('store i32')) ?? '',
      )?.[1];
      const ficha = lineas.find((una) => una.startsWith(`${String(etiqueta)} = !{`));
      const tipo = /!\{(!\d+)/u.exec(ficha ?? '')?.[1];
      expect(lineas.find((una) => una.startsWith(`${String(tipo)} = `))).toContain('"int"');
      expect(await generar('rx-fichas', 'f.c', codigo, con('-O0'))).toMatchObject({
        clase: 'fallo',
        errores: [
          expect.stringMatching(
            /^la capa «ir»: pide las fichas «tbaa», y ninguna línea lleva la etiqueta «!tbaa»/u,
          ),
        ],
      });
      // La ficha de un bucle lleva además su línea cuando se pide información de depuración.
      const bucle = 'int g(void);\nvoid f(void) {\n    while (g()) {}\n}\n';
      const deBucle = {
        capas: [{ id: 'ir', genera: 'llvm-ir', opciones: '-O2', fichas: ['llvm.loop'] }],
      } as const;
      expect(await generar('rx-ficha-de-bucle', 'g.c', bucle, deBucle)).toMatchObject({
        clase: 'fallo',
        errores: [expect.stringContaining('las fichas «llvm.loop» no son las mismas')],
      });
    },
    PACIENCIA,
  );

  it(
    'una capa vacía no se guarda, y dice qué ha desaparecido',
    async () => {
      const codigo =
        'int f(int x) {\n    // region: nada\n    int y = x * 3;\n    // endregion\n    return x;\n}\n';
      const pedido = { capas: [{ id: 'o2', genera: 'ensamblador', opciones: '-O2' }] } as const;
      expect(await generar('rx-vacia', 'f.c', codigo, { ...pedido, region: 'nada' })).toEqual({
        clase: 'fallo',
        errores: ['la capa «o2» sale vacía: de la región «nada» no queda nada con «gcc -O2 -S -o - f.c»'],
      });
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
      const sinCabeceras = await generar(
        'rx-cabecera',
        'f.c',
        '#include <stdio.h>\nint f(void) { return 1; }\n',
        {
          capas: [{ id: 'arm', genera: 'ensamblador', arquitectura: 'aarch64' }],
        },
      );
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

  it.skipIf(!hay('python3', '--version'))(
    'el bytecode de CPython, con la línea y la columna que guarda él',
    async () => {
      const codigo = `def mayor(año, b):
    print("ñ", año)
    if año is b:
        return
    for x in b: año += x

class Caja:
    lado = 3
`;
      await generar('rx-python', 'mayor.py', codigo, {
        capas: [{ id: 'bytecode', genera: 'bytecode-cpython' }],
        notas: [{ capa: 'bytecode', de: 'año is b', contiene: 'IS_OP', texto: 'Si es el mismo.' }],
      });
      const bytecode = (await capas('rx-python')).get('bytecode');
      expect(bytecode?.procedencia).toEqual({ clase: 'generada', orden: 'python3 -m dis mayor.py' });
      expect(bytecode?.variante).toMatch(/^CPython \d+\.\d+$/u);
      expect(conTexto(codigo, bytecode, 'IS_OP')).toEqual([['año is b']]);
      expect(conTexto(codigo, bytecode, "('ñ')")).toEqual([['"ñ"']]);
      expect(conTexto(codigo, bytecode, 'BINARY_OP')).toEqual([['año += x']]);
      expect(conTexto(codigo, bytecode, 'FOR_ITER')).toEqual([['b']]);
      // El «return» escrito dice de dónde sale; el que pone CPython al final, no.
      expect(conTexto(codigo, bytecode, 'RETURN_VALUE')).toContainEqual(['return']);
      expect(conTexto(codigo, bytecode, 'RETURN_VALUE').at(-1)).toEqual([]);
      expect(conTexto(codigo, bytecode, 'JUMP_BACKWARD')).toEqual([[]]);
      expect(conTexto(codigo, bytecode, 'Disassembly of')).toEqual([['def mayor(año, b)'], ['class Caja']]);
      // Dónde ha caído cada objeto cambia cada vez, así que no se guarda.
      expect(conTexto(codigo, bytecode, ' at 0x')).toEqual([]);
      const roto = await generar('rx-python-roto', 'roto.py', 'def f(:\n', {
        capas: [{ id: 'bytecode', genera: 'bytecode-cpython' }],
      });
      expect(JSON.stringify(roto)).toContain('SyntaxError');
    },
    PACIENCIA,
  );

  it.skipIf(!hay('python3', '-c', 'import sys; assert sys.version_info >= (3, 13)'))(
    'de una instrucción de CPython que junta dos nombres, cuál es el segundo',
    async () => {
      const codigo = `def f(v, a, b):
    c = any(x > 3 for x in v) and all(x < 9 for x in v)
    a += b; b += a
    a, b = b, a
    v.z = a; v.w = 3
    if a is None: return c
    return b
`;
      await generar('rx-dobles', 'dobles.py', codigo, {
        capas: [{ id: 'bytecode', genera: 'bytecode-cpython' }],
      });
      const bytecode = (await capas('rx-dobles')).get('bytecode');
      const donde = (contiene: RegExp): readonly (readonly string[])[] =>
        (bytecode?.lineas ?? [])
          .filter(({ texto }) => contiene.test(texto))
          .map(({ origenes }) => origenes.map(({ linea, columna }) => `${String(linea)}:${String(columna)}`));
      // La «x» que se carga es la de su comparación, que está escrita antes, y no la del generador de al lado.
      expect(donde(/STORE_FAST_LOAD_FAST.*\(x, x\)/u)).toEqual([
        ['2:23', '2:13'],
        ['2:49', '2:39'],
      ]);
      expect(donde(/STORE_FAST_LOAD_FAST.*\(a, b\)/u)).toEqual([['3:5', '3:13']]);
      expect(donde(/STORE_FAST_STORE_FAST.*\(b, a\)/u)).toEqual([['4:8', '4:5']]);
      expect(donde(/LOAD_FAST\w* .*\(a, v\)/u)).toEqual([['5:11', '5:5']]);
      // La que mira si es None compara; el «return» de la misma línea es suyo.
      expect(conTexto(codigo, bytecode, 'POP_JUMP_IF_NOT_NONE')).toEqual([['a is None']]);
      expect(conTexto(codigo, bytecode, 'RETURN_VALUE')).toContainEqual(['return c']);
    },
    PACIENCIA,
  );

  it.skipIf(!hay('javac', '-version'))(
    'el bytecode de Java, con los rangos que apunta javac',
    async () => {
      const codigo = `class Suma {
    static long total;
    static int suma(int[] v) {
        int s = 0;
        for (int x : v) s += x;
        total += s;
        return s;
    }
}
`;
      await generar('rx-java', 'Suma.java', codigo, { capas: [{ id: 'jvm', genera: 'bytecode-jvm' }] });
      const jvm = (await capas('rx-java')).get('jvm');
      expect(jvm?.procedencia).toEqual({
        clase: 'generada',
        orden: 'javac Suma.java && javap -c -p *.class',
      });
      expect(jvm?.variante).toMatch(/^javac \d+$/u);
      expect(conTexto(codigo, jvm, 'arraylength')).toEqual([['for (int x : v)']]);
      expect(conTexto(codigo, jvm, 'iadd')).toEqual([['s += x']]);
      expect(conTexto(codigo, jvm, 'i2l')).toEqual([['s']]);
      expect(conTexto(codigo, jvm, 'ireturn')).toEqual([['return s;']]);
      expect(conTexto(codigo, jvm, 'static int suma(')).toEqual([['static int suma(int[] v)']]);
      expect(conTexto(codigo, jvm, 'Suma();')).toEqual([[]]);
      const roto = await generar('rx-java-roto', 'Roto.java', 'class Roto { int f() { } }\n', {
        capas: [{ id: 'jvm', genera: 'bytecode-jvm' }],
      });
      expect(JSON.stringify(roto)).toContain('missing return statement');
    },
    PACIENCIA,
  );

  it.skipIf(!hay('rustc', '--version'))(
    'las cuatro capas de Rust salen de las mismas expresiones',
    async () => {
      const codigo = `#[unsafe(no_mangle)]
pub fn suma(v: &[i32]) -> i32 {
    v.iter().map(|x| x * 3).sum()
}

fn main() {
    println!("{}", suma(&[1, 2]));
}
`;
      const desenlace = await generar('rx-rust', 'suma.rs', codigo, {
        capas: [
          { id: 'mir', genera: 'mir' },
          { id: 'llvm', genera: 'llvm-ir', opciones: '-C opt-level=0' },
          { id: 'asm', genera: 'ensamblador', opciones: '-C opt-level=0' },
          { id: 'bytes', genera: 'codigo-maquina', opciones: '-C opt-level=2' },
        ],
      });
      expect(desenlace).toEqual({ clase: 'guardado', cambios: true });
      const suyas = await capas('rx-rust');
      expect(
        [...suyas.values()].slice(1).map(({ variante, procedencia }) => [variante, procedencia]),
      ).toEqual([
        [
          expect.stringMatching(/^rustc \d+\.\d+$/u),
          { clase: 'generada', orden: 'rustc --emit=mir -o - suma.rs' },
        ],
        [expect.stringMatching(/^rustc .* · -C opt-level=0$/u), expect.anything()],
        [
          expect.stringMatching(/^x86-64 · rustc .* · -C opt-level=0$/u),
          { clase: 'generada', orden: 'rustc -C opt-level=0 --emit=asm -o - suma.rs' },
        ],
        [
          expect.anything(),
          {
            clase: 'generada',
            orden: 'rustc -C opt-level=2 --emit=obj -o suma.o suma.rs && objdump -drw suma.o',
          },
        ],
      ]);
      const cabecera = 'pub fn suma(v: &[i32]) -> i32';
      expect(conTexto(codigo, suyas.get('mir'), /^fn suma\(/u)).toEqual([[cabecera]]);
      expect(conTexto(codigo, suyas.get('mir'), /^fn suma::\{closure#0\}/u)).toEqual([['|x|']]);
      expect(conTexto(codigo, suyas.get('llvm'), /^define .*@suma\(/u)).toEqual([[cabecera]]);
      expect(conTexto(codigo, suyas.get('asm'), /^suma:$/u)).toEqual([[cabecera]]);
      expect(conTexto(codigo, suyas.get('bytes'), '<suma>:')).toEqual([[cabecera]]);
      expect(conTexto(codigo, suyas.get('asm'), /call.*4iter/u)).toContainEqual(['v.iter()']);
      expect(conTexto(codigo, suyas.get('bytes'), /./u).flat()).toContain('v.iter().map(|x| x * 3).sum()');
    },
    PACIENCIA,
  );

  describe.skipIf(!hay('nvcc', '--version') || !hay('nvdisasm', '--version'))('un kernel', () => {
    const KERNEL = `__global__ void suma(const float *a, const float *b, float *c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) c[i] = a[i] + b[i];
}
`;

    it(
      'el PTX y el SASS salen de las mismas sentencias, y no guardan nada de esta máquina',
      async () => {
        const desenlace = await generar('rx-kernel', 'suma.cu', KERNEL, {
          capas: [
            { id: 'ptx', genera: 'ptx', arquitectura: 'sm_89', opciones: '-std=c++20' },
            { id: 'sass', genera: 'sass', arquitectura: 'sm_89', opciones: '-std=c++20' },
          ],
          notas: [{ capa: 'sass', contiene: 'FADD', texto: 'La suma.' }],
        });
        expect(desenlace).toEqual({ clase: 'guardado', cambios: true });
        const suyas = await capas('rx-kernel');
        expect(conTexto(KERNEL, suyas.get('ptx'), 'add.f32')).toEqual([['if (i < n) c[i] = a[i] + b[i]']]);
        expect(conTexto(KERNEL, suyas.get('sass'), 'FADD')).toEqual([['if (i < n) c[i] = a[i] + b[i]']]);
        expect(suyas.get('sass')?.variante).toMatch(/^sm_89 · nvcc \d+\.\d+$/u);
        const escrito = await readFile(join(raiz, 'rayosx', 'rx-kernel', 'capas.json'), 'utf8');
        expect(escrito).toMatch(/"nvcc":"[^"]+","nvdisasm":"[^"]+"/u);
        expect(escrito).not.toMatch(/\/(?:tmp|home|var|run)\//u);
      },
      PACIENCIA,
    );

    it(
      'si no compila, o la GPU no existe, se dice lo que dice nvcc',
      async () => {
        const capa = { id: 'sass', genera: 'sass', arquitectura: 'sm_89' } as const;
        const roto = await generar('rx-roto', 'suma.cu', KERNEL.replace('+ b[i]', '+ d[i]'), {
          capas: [capa],
        });
        expect(roto.clase === 'fallo' ? roto.errores.join('\n') : '').toMatch(
          /la capa «sass»: «nvcc -arch=sm_89 -cubin .*» ha fallado:\nsuma\.cu\(3\): error: identifier "d" is undefined/u,
        );
        const inventada = await generar('rx-inventada', 'suma.cu', KERNEL, {
          capas: [{ ...capa, arquitectura: 'sm_12' }],
        });
        expect(inventada.clase === 'fallo' ? inventada.errores.join('\n') : '').toMatch(
          /ha fallado:\nnvcc fatal\s*: Unsupported gpu architecture 'sm_12'/u,
        );
      },
      PACIENCIA,
    );
  });
});
