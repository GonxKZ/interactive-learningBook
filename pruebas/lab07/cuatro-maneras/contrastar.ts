/**
 * Compila y ejecuta programas al azar con las herramientas de cada lenguaje y guarda lo que hacen.
 *
 *   node pruebas/lab07/cuatro-maneras/contrastar.ts [carpeta de trabajo] [programas por familia]
 *
 * Las líneas de cada programa son las mismas que la mesa enseña al lector: salen de `codigo.ts`. El resultado
 * queda en `realidad.json`, y `contraste.prueba.ts` comprueba el motor contra él sin necesitar ningún
 * compilador. Hacen falta g++ y gcc con AddressSanitizer, javac, python3 y rustc.
 */
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod';
import { ambitoDe } from '#dominio/laboratorios/lab07/cuatro-maneras/ambito.ts';
import { escribirPrograma } from '#dominio/laboratorios/lab07/cuatro-maneras/codigo.ts';
import type { CampoDeClase, Lenguaje } from '#dominio/laboratorios/lab07/cuatro-maneras/tipos.ts';
import { CLASES, crearHistoria, SEMILLA } from './historias.ts';
import type { Familia, Historia } from './historias.ts';
import { compartidasTras, resumir } from './registro.ts';
import type { Falla } from './registro.ts';

const correr = promisify(execFile);
const carpeta = process.argv[2] ?? join(tmpdir(), 'estratos-cuatro-maneras');
const cuantos = Number(process.argv[3] ?? 2000);
mkdirSync(carpeta, { recursive: true });

const armazon = (extension: string): string =>
  readFileSync(new URL(`armazon.${extension}`, import.meta.url), 'utf8');

interface Numerada {
  readonly numero: number;
  readonly historia: Historia;
}
const familia = (cual: Familia, total: number): readonly Numerada[] =>
  Array.from({ length: total }, (_, numero) => ({ numero, historia: crearHistoria(cual, numero) }));
const deClase = (historias: readonly Numerada[], clase: number): readonly Numerada[] =>
  historias.filter(({ historia }) => historia.clase === clase);

/** Escribe un programa: cada línea, y detrás lo que registra el paso. */
function cuerpo(
  { clase, juntos, programa }: Historia,
  lenguaje: Lenguaje,
  tras: (linea: number) => string,
): readonly string[] {
  const lineas = escribirPrograma(lenguaje, { clase: CLASES[clase] ?? CLASES[0], juntos }, programa);
  return lineas.flatMap((linea, numero) => [linea ?? '', tras(numero)]);
}

/** El tipo de un campo en cada lenguaje. */
const TIPOS: Readonly<Record<'cpp' | 'java' | 'rust', Readonly<Record<CampoDeClase['vinculo'], string>>>> = {
  cpp: { unico: 'std::unique_ptr<Nodo>', compartido: 'std::shared_ptr<Nodo>', debil: 'std::weak_ptr<Nodo>' },
  java: { unico: 'Nodo', compartido: 'Nodo', debil: 'WeakReference<Nodo>' },
  rust: { unico: 'Option<Box<Nodo>>', compartido: 'Option<Rc<Nodo>>', debil: 'Weak<Nodo>' },
};
const tiposDe = (lenguaje: 'cpp' | 'java' | 'rust', clase: number): readonly [string, string] => {
  const [izq, der] = (CLASES[clase] ?? CLASES[0]).map(({ vinculo }) => TIPOS[lenguaje][vinculo]);
  return [izq ?? '', der ?? ''];
};

function queFalla(trozo: string): Falla {
  if (trozo.includes('attempting double-free')) return 'd';
  if (/heap-use-after-free|use-after-poison/u.test(trozo)) return 'u';
  if (/SEGV on unknown address|\n!n/u.test(trozo)) return 'n';
  throw new Error(`Un fallo que no se esperaba:\n${trozo}`);
}

/** Parte la salida de un armazón en programas y la resume. */
function leerSalida(salida: string, historias: readonly Numerada[]): ReadonlyMap<number, string> {
  const trozos = salida.split('\n@').slice(1);
  if (trozos.length !== historias.length) {
    throw new Error(`Se esperaban ${historias.length} programas y han salido ${trozos.length}`);
  }
  return new Map(
    trozos.map((trozo, lugar) => {
      const { numero = -1 } = historias[lugar] ?? {};
      const [primera = ''] = trozo.split('\n');
      // Si el programa se estrella, detrás del registro viene el informe de AddressSanitizer.
      const [registro = ''] = primera.split(/AddressSanitizer|=====/u);
      const falla = trozo.includes('\n!') ? queFalla(trozo) : null;
      const queda = /^\$(?<fuga>F?)(?<nombres>.*)$/mu.exec(trozo)?.groups;
      const avisa = /leaked in (?<cuantas>\d+) allocation/u.exec(trozo)?.groups?.['cuantas'] ?? '0';
      return [
        numero,
        resumir({ registro, falla, queda: queda?.['nombres']?.trim() ?? '', fugas: Number(avisa) }),
      ];
    }),
  );
}

const EN_C = ['-O0', '-g0', '-w', '-fsanitize=address'];
const ENTORNO = { ...process.env, ASAN_OPTIONS: 'detect_leaks=1:symbolize=0', LC_ALL: 'C' };
const MUCHO = { maxBuffer: 1 << 28, env: ENTORNO };

async function enCpp(historias: readonly Numerada[]): Promise<ReadonlyMap<number, string>> {
  const partes: (readonly [number, string])[] = [];
  for (const clase of CLASES.keys()) {
    const suyas = deClase(historias, clase);
    const [izq, der] = tiposDe('cpp', clase);
    const programas = suyas.map(({ numero, historia }) => {
      const lineas = cuerpo(historia, 'cpp', (linea) => {
        const cuentas = compartidasTras(historia, 'cpp', linea).map((nombre) => `cuenta(${nombre});`);
        return [...cuentas, 'paso();'].join(' ');
      });
      return `static void programa_${numero}() {\n${lineas.join('\n')}\n}`;
    });
    const tabla = `static void (*const programas[])() = {${suyas.map(({ numero }) => `programa_${numero}`).join(',')}};\nenum { TOTAL = ${suyas.length} };`;
    const fuente = join(carpeta, `clase${clase}.cpp`);
    const ejecutable = join(carpeta, `clase${clase}`);
    const texto = armazon('cpp')
      .replace('IZQ izq;', `${izq} izq;`)
      .replace('DER der;', `${der} der;`)
      .replace(/^PROGRAMAS$/mu, () => `${programas.join('\n')}\n${tabla}`);
    writeFileSync(fuente, texto);
    await correr('nice', ['-n', '10', 'g++', '-std=c++23', ...EN_C, fuente, '-o', ejecutable], MUCHO);
    const { stdout } = await correr('nice', ['-n', '10', ejecutable], MUCHO);
    partes.push(...leerSalida(stdout, suyas));
  }
  return new Map(partes);
}

async function enC(historias: readonly Numerada[]): Promise<ReadonlyMap<number, string>> {
  const programas = historias.map(
    ({ numero, historia }) =>
      `static void programa_${numero}(void) {\n${cuerpo(historia, 'c', () => 'paso();').join('\n')}\n}`,
  );
  const tabla = `static void (*const programas[])(void) = {${historias.map(({ numero }) => `programa_${numero}`).join(',')}};\nenum { TOTAL = ${historias.length} };`;
  const fuente = join(carpeta, 'programas.c');
  writeFileSync(
    fuente,
    armazon('c').replace(/^PROGRAMAS$/mu, () => `${programas.join('\n')}\n${tabla}`),
  );
  const ejecutable = join(carpeta, 'programas-c');
  await correr('nice', ['-n', '10', 'gcc', '-std=c23', ...EN_C, fuente, '-o', ejecutable], MUCHO);
  const { stdout } = await correr('nice', ['-n', '10', ejecutable], MUCHO);
  return leerSalida(stdout, historias);
}

async function enJava(historias: readonly Numerada[]): Promise<ReadonlyMap<number, string>> {
  const partes: (readonly [number, string])[] = [];
  for (const clase of CLASES.keys()) {
    const suyas = deClase(historias, clase);
    const nombre = `Clase${clase}`;
    const [izq, der] = tiposDe('java', clase);
    const programas = suyas.map(({ numero, historia }) => {
      const lineas = escribirPrograma('java', { clase: CLASES[clase] ?? CLASES[0] }, historia.programa);
      const escritas = lineas.map((linea, lugar) => {
        // El intérprete no borra las variables de un bloque al salir: se hace aquí lo que hace el lenguaje.
        const acaban =
          historia.programa[lugar]?.tipo === 'cerrar'
            ? (ambitoDe(historia.programa.slice(0, lugar)).at(-1) ?? []).map((una) => `${una.nombre} = null;`)
            : [];
        return `${acaban.join(' ')}${linea ?? ''} paso();`;
      });
      return `static void programa${numero}() {\n${escritas.join('\n')}\n}`;
    });
    const fuente = join(carpeta, `${nombre}.java`);
    writeFileSync(
      fuente,
      armazon('java')
        .replace('class CLASE', `class ${nombre}`)
        .replace('IZQ izq;', `${izq} izq;`)
        .replace('DER der;', `${der} der;`)
        .replace(/^\s*PROGRAMAS$/mu, () => programas.join('\n'))
        .replace(/^\s*TODOS$/mu, () =>
          suyas.map(({ numero }) => `ejecutar(${nombre}::programa${numero});`).join('\n'),
        ),
    );
    await correr('nice', ['-n', '10', 'javac', '-nowarn', '-d', carpeta, fuente], MUCHO);
    const opciones = ['-Xint', '-XX:+UseSerialGC', '-Xmx32m', '-cp', carpeta, nombre];
    const { stdout } = await correr('nice', ['-n', '10', 'java', ...opciones], MUCHO);
    partes.push(...leerSalida(stdout, suyas));
  }
  return new Map(partes);
}

async function enPython(historias: readonly Numerada[]): Promise<ReadonlyMap<number, string>> {
  const programas = historias.map(({ numero, historia }) => {
    const lineas = cuerpo(historia, 'python', () => 'paso()').filter((linea) => linea !== '');
    return `def programa_${numero}():\n${lineas.map((linea) => `    ${linea}`).join('\n')}\n`;
  });
  const fuente = join(carpeta, 'programas.py');
  const llamadas = historias.map(({ numero }) => `ejecutar(programa_${numero})`);
  writeFileSync(
    fuente,
    `${armazon('py')}${programas.join('\n')}\n${llamadas.join('\n')}\nsys.stdout.write("".join(salida))\n`,
  );
  const { stdout } = await correr('nice', ['-n', '10', 'python3', '-I', fuente], MUCHO);
  return leerSalida(stdout, historias);
}

// ----------------------------------------------------------------------------------------- Rust

const moduloDeRust = (clase: number, programas: readonly string[]): string => {
  const [izq, der] = tiposDe('rust', clase);
  return `mod clase${clase} {
use super::*;
#[repr(C)]
pub struct Nodo { magia: u64, numero: u64, izq: RefCell<${izq}>, der: RefCell<${der}> }
impl Nodo {
    fn nuevo(nombre: &str) -> Nodo {
        let numero = nombre[1..].parse().unwrap();
        Nodo { magia: MAGIA, numero, izq: Default::default(), der: Default::default() }
    }
}
impl Drop for Nodo { fn drop(&mut self) { print!("~n{}", self.numero); } }
fn usar(nodo: &Nodo) { print!("=n{}", nodo.numero); }
fn cuenta(puntero: &Rc<Nodo>) { print!("#{},{}", Rc::strong_count(puntero), Rc::weak_count(puntero)); }
${programas.join('\n')}
}`;
};

/** Escribe un módulo por clase; `lineas[n]` dice de qué programa e instrucción es la línea n del archivo. */
function escribirRust(
  historias: readonly Numerada[],
  tras: (historia: Historia, linea: number) => string,
  main: string,
): { readonly texto: string; readonly lineas: ReadonlyMap<number, readonly [number, number]> } {
  const modulos = [...CLASES.keys()].map((clase) =>
    moduloDeRust(
      clase,
      deClase(historias, clase).map(({ numero, historia }) => {
        const lineas = escribirPrograma('rust', { clase: CLASES[clase] ?? CLASES[0] }, historia.programa);
        const escritas = lineas.map(
          (linea, lugar) => `${linea ?? ''} ${tras(historia, lugar)} // @${numero},${lugar}`,
        );
        return `pub fn programa_${numero}() {\n${escritas.join('\n')}\n}`;
      }),
    ),
  );
  const texto = `${armazon('rs')}${modulos.join('\n')}\n${main}\n`;
  const lineas = new Map(
    texto.split('\n').flatMap((linea, lugar): (readonly [number, readonly [number, number]])[] => {
      const marca = /\/\/ @(?<programa>\d+),(?<linea>\d+)$/u.exec(linea)?.groups;
      return marca === undefined ? [] : [[lugar + 1, [Number(marca['programa']), Number(marca['linea'])]]];
    }),
  );
  return { texto, lineas };
}

const MENSAJE = z.object({
  level: z.string(),
  code: z.object({ code: z.string() }).nullable(),
  spans: z.array(z.object({ is_primary: z.boolean(), line_start: z.number() })),
});
const CON_ERRORES = z.object({ stderr: z.string() });

/** Lo que `rustc` dice de cada programa, comprobados todos de una vez: «E0382@7 E0505@9», o nada si compila. */
async function erroresDeRust(
  historias: readonly Numerada[],
  nombre: string,
): Promise<ReadonlyMap<number, string>> {
  const { texto, lineas } = escribirRust(historias, () => '', 'fn main() {}');
  const fuente = join(carpeta, `${nombre}.rs`);
  writeFileSync(fuente, texto);
  const orden = [
    '-n',
    '10',
    'rustc',
    '--edition=2024',
    '--emit=metadata',
    '--error-format=json',
    '--out-dir',
    carpeta,
    fuente,
  ];
  const stderr = await correr('nice', orden, MUCHO).then(
    (bien) => bien.stderr,
    (mal: unknown) => CON_ERRORES.parse(mal).stderr,
  );
  const errores = new Map<number, Set<string>>(historias.map(({ numero }) => [numero, new Set()]));
  for (const linea of stderr.split('\n').filter((una) => una.startsWith('{'))) {
    const mensaje = MENSAJE.parse(JSON.parse(linea));
    if (mensaje.level !== 'error' || mensaje.code === null) continue;
    const [programa, instruccion] =
      lineas.get(mensaje.spans.find((uno) => uno.is_primary)?.line_start ?? 0) ?? [];
    if (programa === undefined)
      throw new Error(`Error de Rust fuera de los programas: ${linea.slice(0, 400)}`);
    errores.get(programa)?.add(`${mensaje.code.code}@${instruccion}`);
  }
  return new Map([...errores].map(([numero, suyos]) => [numero, [...suyos].sort().join(' ')]));
}

async function enRust(historias: readonly Numerada[]): Promise<ReadonlyMap<number, string>> {
  const errores = await erroresDeRust(historias, 'comprobar');
  const buenas = historias.filter(({ numero }) => errores.get(numero) === '');
  const porClase = [...CLASES.keys()].flatMap((clase) => deClase(buenas, clase));
  const llamadas = porClase.map(
    ({ numero, historia }) => `print!("\\n@"); clase${historia.clase}::programa_${numero}(); paso();`,
  );
  const { texto } = escribirRust(
    buenas,
    (historia, linea) =>
      [...compartidasTras(historia, 'rust', linea).map((nombre) => `cuenta(&${nombre});`), 'paso();'].join(
        ' ',
      ),
    `fn main() {\n${llamadas.join('\n')}\n}`,
  );
  const fuente = join(carpeta, 'ejecutar.rs');
  writeFileSync(fuente, texto);
  const ejecutable = join(carpeta, 'ejecutar-rust');
  await correr('nice', ['-n', '10', 'rustc', '--edition=2024', '-o', ejecutable, fuente], MUCHO);
  const { stdout } = await correr('nice', ['-n', '10', ejecutable], MUCHO);
  const registros = leerSalida(stdout, porClase);
  return new Map(
    [...errores].map(([numero, error]) => [numero, error === '' ? (registros.get(numero) ?? '') : error]),
  );
}

// ---------------------------------------------------------------------------------------- Todo

const comunes = familia('comun', cuantos);
const paraC = familia('c', Math.ceil(cuantos / 2));
const paraRust = familia('rust', cuantos);
const conBloques = familia('bloques', cuantos);
const version = (orden: string, ...argumentos: string[]): string =>
  (execFileSync(orden, argumentos, { encoding: 'utf8' }).split('\n')[0] ?? '').trim();

// Cuatro cosas a la vez como mucho.
const [[cpp, c], java, python, [rust, rechazos, bloques]] = await Promise.all([
  enCpp(comunes).then(async (suyo) => [suyo, await enC(paraC)] as const),
  enJava(comunes),
  enPython(comunes),
  enRust(comunes).then(
    async (suyo) =>
      [suyo, await erroresDeRust(paraRust, 'rechazar'), await erroresDeRust(conBloques, 'bloques')] as const,
  ),
]);
const enOrden = (mapa: ReadonlyMap<number, string>): readonly string[] =>
  [...mapa].sort(([uno], [otro]) => uno - otro).map(([, valor]) => valor);

const resultado = {
  semilla: SEMILLA,
  versiones: {
    cpp: version('g++', '--version'),
    c: version('gcc', '--version'),
    java: version('java', '--version'),
    python: version('python3', '--version'),
    rust: version('rustc', '--version'),
  },
  cpp: enOrden(cpp),
  java: enOrden(java),
  python: enOrden(python),
  rust: enOrden(rust),
  c: enOrden(c),
  rechazos: enOrden(rechazos),
  bloques: enOrden(bloques),
};
writeFileSync(new URL('realidad.json', import.meta.url), `${JSON.stringify(resultado, null, 2)}\n`);
process.stdout.write(`${JSON.stringify(resultado.versiones, null, 1)}\n${cuantos} programas por familia\n`);
