/**
 * Compila los bucles de la mesa con las optimizaciones puestas y guarda en `instrucciones.json` el código
 * que sale. La CI busca ahí, en el mismo orden, las instrucciones que ejecuta el motor.
 *
 *     node pruebas/lab06/llamar-sin-saber-a-quien/desensamblar.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { programaDeBucles } from './bucles-java.ts';
import { MONTON_DE_JAVA, VARIANTES } from './casos.ts';
import type { Variante } from './casos.ts';
import { faltan } from './instrucciones.ts';
import type { Codigo } from './instrucciones.ts';
import { nombreDeVariante, programaDeRust } from './programas.ts';

const carpeta = mkdtempSync(join(tmpdir(), 'lab06-codigo-'));
const correr = (orden: string, ...argumentos: readonly string[]): string =>
  execFileSync('nice', ['-n', '10', orden, ...argumentos], {
    cwd: carpeta,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
const fuente = (archivo: string): string =>
  readFileSync(new URL(`programas/${archivo}`, import.meta.url), 'utf8');

/** `40: mov    rdi,QWORD PTR [rbx]  # …` → `mov rdi,QWORD PTR [rbx]`. */
const limpiar = (linea: string): string | null => {
  const texto = /^\s*[0-9a-f]+:\s+(.*)$/u
    .exec(linea)?.[1]
    ?.replace(/\s*#.*$/u, '')
    .replace(/\s+/gu, ' ')
    .trim();
  return texto === undefined || /^(?:nop|endbr64|data16|cs nop|xchg ax,ax|int3|hlt|$)/u.test(texto)
    ? null
    : texto.replace(/^jmp [0-9a-f]+ <(\w+::\w+)\(.*$/u, 'jmp $1');
};

const instruccionesDe = (texto: string): readonly string[] =>
  texto.split('\n').flatMap((linea) => limpiar(linea) ?? []);

/** El nombre corto con que la mesa llama a cada función, o nulo si no es de las que se comparan. */
function nombreCorto(simbolo: string): string | null {
  // La parte `.cold` es la que lanza la excepción si una `std::function` está vacía.
  if (simbolo.includes('[clone')) return null;
  const figura = /circulo|rectangulo|triangulo/iu.exec(simbolo)?.[0].toLowerCase();
  if (/^(?:double )?sumar/u.test(simbolo)) return figura === undefined ? 'sumar' : `sumar-${figura}`;
  if (figura !== undefined && simbolo.includes('_M_invoke')) return `funcion-${figura}-llamar`;
  if (figura === undefined || !simbolo.includes('area')) return null;
  return `${simbolo.startsWith('non-virtual thunk') ? 'ajuste' : 'funcion'}-${figura}-area`;
}

function leerObjeto(archivo: string): Codigo {
  const volcado = correr('objdump', '-d', '-C', '-M', 'intel', '--no-show-raw-insn', archivo);
  return Object.fromEntries(
    volcado.split(/\n(?=[0-9a-f]+ <)/u).flatMap((parte) => {
      const nombre = nombreCorto(/^[0-9a-f]+ <(.*)>:/u.exec(parte)?.[1] ?? '');
      return nombre === null ? [] : [[nombre, instruccionesDe(parte)] as const];
    }),
  );
}

const FAMILIA = { forma: 0, 'forma-y-nombrado': 1, 'nombrado-y-forma': 2 } as const;
const MODO: Readonly<Record<string, number>> = {
  tabla: 0,
  'funcion-en-el-objeto': 1,
  directa: 2,
  virtual: 0,
  final: 1,
  plantilla: 2,
  function: 3,
};

function compilar(variante: Variante): Codigo {
  const { modo, familia } = variante;
  const marcas = [`-DFAMILIA=${FAMILIA[familia]}`, '-DOPERACIONES=1', `-DMODO=${MODO[modo.llamada] ?? 0}`];
  if (modo.lenguaje === 'rust') {
    writeFileSync(join(carpeta, 'figuras.rs'), programaDeRust(fuente('figuras.rs'), variante));
    correr(
      'rustc',
      '--edition=2024',
      '-O',
      '-Ccodegen-units=1',
      '--emit=obj',
      'figuras.rs',
      '-o',
      'figuras.o',
    );
  } else if (modo.lenguaje === 'c') {
    writeFileSync(join(carpeta, 'figuras.c'), fuente('figuras.c'));
    correr('gcc', '-std=c23', '-O2', '-w', '-c', ...marcas, 'figuras.c', '-o', 'figuras.o');
  } else {
    writeFileSync(join(carpeta, 'figuras.cpp'), fuente('figuras.cpp'));
    correr('g++', '-std=c++23', '-O2', '-w', '-c', ...marcas, 'figuras.cpp', '-o', 'figuras.o');
  }
  return leerObjeto('figuras.o');
}

function desensamblarBytes(octetos: string): readonly string[] {
  writeFileSync(join(carpeta, 'octetos.bin'), Buffer.from(octetos, 'hex'));
  return instruccionesDe(
    correr(
      'objdump',
      '-D',
      '-b',
      'binary',
      '-mi386:x86-64',
      '-M',
      'intel',
      '--no-show-raw-insn',
      'octetos.bin',
    ),
  );
}

/**
 * Entre un repartidor y el siguiente hay datos de la JVM. Los de método empiezan por `mov eax,[rsi+0x8]` y
 * los de interfaz, por `mov r14,[rax+0x8]`: se corta por ahí para que `objdump` no pierda el paso.
 */
const partirRepartidores = (octetos: string): readonly string[] =>
  octetos
    .split(/(?=(?:^|(?<=^(?:..)*))(?:8b4608|4c8b7008))/u)
    .filter((parte) => /^(?:8b4608|4c8b7008)/u.test(parte));

/** El último código de C2 de cada bucle, sin contar el que se instala a mitad de una vuelta. */
function correrJava(variantes: readonly Variante[]): Readonly<Record<string, Codigo>> {
  writeFileSync(join(carpeta, 'Bucles.java'), programaDeBucles(variantes));
  correr('javac', '-nowarn', '-XDignore.symbol.file', '-d', 'clases', 'Bucles.java');
  const salida = correr(
    'java',
    MONTON_DE_JAVA,
    '-XX:CompileCommand=quiet',
    '-XX:CompileCommand=dontinline,B_*::sumar*',
    '-XX:CompileCommand=print,B_*::sumar*',
    '-XX:CompileCommand=print,java_*::area',
    '-cp',
    'clases',
    'Bucles',
  );
  const codigos = new Map<string, readonly string[]>();
  for (const parte of salida.split(/^=+ C2-compiled nmethod =+$/mu).slice(1)) {
    const [, osr, bucle] =
      /Compiled method \(c2\)\s+\d+\s+\d+\s+(%?).*?(B_\w+::sumar\w*|java_\w+\$\w+::area)/u.exec(parte) ?? [];
    const maquina = /\[MachCode\]([\s\S]*?)\[\/MachCode\]/u.exec(parte)?.[1];
    if (bucle === undefined || maquina === undefined || osr === '%') continue;
    const octetos = [...maquina.matchAll(/^\s*0x[0-9a-f]+: ([0-9a-f |]+)$/gmu)]
      .map(([, linea = '']) => linea.replace(/[ |]/gu, ''))
      .join('');
    codigos.set(bucle, desensamblarBytes(octetos));
  }
  const repartidores = [...salida.matchAll(/^REPARTIDORES 0x[0-9a-f]+: ([0-9a-f]+)$/gmu)].flatMap(
    ([, octetos = '']) => partirRepartidores(octetos).flatMap(desensamblarBytes),
  );
  return Object.fromEntries(
    variantes.map((variante) => {
      const clase = nombreDeVariante(variante);
      const bucles = [...codigos].flatMap(([nombre, codigo]) => {
        const [, bucle] = new RegExp(`^B_${clase}::(.*)$`, 'u').exec(nombre) ?? [];
        const [, figura] = new RegExp(`^${clase}\\$(\\w+)::area$`, 'u').exec(nombre) ?? [];
        if (figura !== undefined) return [[`funcion-${figura.toLowerCase()}-area`, codigo] as const];
        if (bucle === undefined) return [];
        const conReparto = variante.modo.llamada === 'virtual' ? [...codigo, ...repartidores] : codigo;
        return [[bucle.replace('_', '-'), conReparto] as const];
      });
      return [claveDe(variante), Object.fromEntries(bucles)];
    }),
  );
}

const claveDe = ({ modo, familia }: Variante): string => `${modo.lenguaje}/${modo.llamada}/${familia}`;

const una = VARIANTES.filter(({ operaciones }) => operaciones === 1);
const codigos: Record<string, Codigo> = {
  ...Object.fromEntries(
    una
      .filter(({ modo }) => modo.lenguaje !== 'java')
      .map((variante) => [claveDe(variante), compilar(variante)]),
  ),
  ...correrJava(una.filter(({ modo }) => modo.lenguaje === 'java')),
};
rmSync(carpeta, { recursive: true });
for (const variante of una) {
  const suyo = codigos[claveDe(variante)] ?? {};
  const ausentes = faltan(variante, suyo);
  process.stdout.write(
    `${claveDe(variante)}: ${Object.keys(suyo).length} funciones, faltan ${ausentes.length}\n`,
  );
  for (const ausente of ausentes) process.stdout.write(`  ${ausente}\n`);
}
writeFileSync(new URL('instrucciones.json', import.meta.url), JSON.stringify(codigos, null, 1));
