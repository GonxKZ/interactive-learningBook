/**
 * Contrasta con Clang y con GCC lo que hacen las otras actividades de la mesa.
 *
 *   nice -n 10 node pruebas/lab05/declaraciones/contrastar-actividades.ts [casos] [semilla]
 *
 * 1. **Escribir.** Cadenas de capas al azar. Lo que escribe la mesa tiene que ser del tipo pedido, y ese
 *    tipo se construye en el compilador con plantillas de alias (`P<A<int, 3>>`), sin declaradores: es otra
 *    manera de llegar al mismo sitio. Lo que la mesa dice que no existe, los compiladores lo rechazan.
 * 2. **Asignar.** En cada objeto al que se llega desde un nombre, `e = e;` compila o no. En C y en C++.
 * 3. **Quitar.** Quitar una pieza cambia el tipo o no, según `std::is_same_v`.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crearAzar, tirarEntero, tirarReal } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { trozosDe } from '#dominio/laboratorios/lab05/comun/escritura.ts';
import type { CapaElegida } from '#dominio/laboratorios/lab05/comun/escritura.ts';
import type { Lenguaje } from '#dominio/laboratorios/lab05/comun/lexico.ts';
import { entender } from '#dominio/laboratorios/lab05/comun/significado.ts';
import { objetosDesde } from '#dominio/laboratorios/lab05/declaraciones/asignar.ts';
import { textoEscrito } from '#dominio/laboratorios/lab05/declaraciones/escribir.ts';
import { estudiar } from '#dominio/laboratorios/lab05/declaraciones/estudio.ts';
import { BASES } from '#dominio/laboratorios/lab05/declaraciones/modelo.ts';
import { motorDeDeclaraciones } from '#dominio/laboratorios/lab05/declaraciones/motor.ts';
import { piezasQuitables } from '#dominio/laboratorios/lab05/declaraciones/quitar.ts';
import { compilar, COMPILADORES, porLotes, version } from './compiladores.ts';
import { CABECERA, generar } from './generador.ts';

const POR_ARCHIVO = 400;
const LOTES_A_LA_VEZ = 2;

/** Una línea que se compila y lo que la mesa dice que va a pasar con ella. */
interface Prueba {
  readonly linea: string;
  readonly compila: boolean;
  readonly deQue: string;
}

class Dado {
  private azar: Azar;
  constructor(semilla: number) {
    this.azar = crearAzar(semilla);
  }
  entero(desde: number, hasta: number): number {
    const tirada = tirarEntero(this.azar, desde, hasta);
    this.azar = tirada.azar;
    return tirada.valor;
  }
  veces(probabilidad: number): boolean {
    const tirada = tirarReal(this.azar);
    this.azar = tirada.azar;
    return tirada.valor < probabilidad;
  }
  uno<Cosa>(cosas: readonly [Cosa, ...Cosa[]]): Cosa {
    return cosas[this.entero(0, cosas.length - 1)] ?? cosas[0];
  }
}

// ─── Escribir ───────────────────────────────────────────────────────────────────────────────────

const PLANTILLAS = [
  'template<class T> using P = T*;',
  'template<class T> using PC = T* const;',
  'template<class T> using L = T&;',
  'template<class T> using R = T&&;',
  'template<class T> using M = T S::*;',
  'template<class T, int N> using A = T[N];',
  'template<class T, class... U> using F = T(U...);',
].join('\n');

const SENCILLOS = ['int', 'double', 'char'] as const;

function capaAlAzar(dado: Dado): CapaElegida {
  const cual = dado.entero(0, 11);
  if (cual < 4) return { clase: 'puntero', cv: dado.veces(0.3) ? ['const'] : [] };
  if (cual < 7) return { clase: 'array', limite: dado.entero(1, 9) };
  if (cual < 9) {
    return { clase: 'funcion', parametros: SENCILLOS.slice(0, dado.entero(0, 2)) };
  }
  if (cual < 11) return { clase: 'referencia', valor: dado.veces(0.5) ? 'lvalue' : 'rvalue' };
  return { clase: 'miembro', de: 'S' };
}

/** El tipo pedido, dicho con plantillas y sin un solo declarador. */
function conPlantillas(capas: readonly CapaElegida[], base: string): string {
  const [capa, ...resto] = capas;
  if (capa === undefined) return base;
  const dentro = conPlantillas(resto, base);
  switch (capa.clase) {
    case 'puntero':
      return `${capa.cv.length === 0 ? 'P' : 'PC'}<${dentro}>`;
    case 'referencia':
      return `${capa.valor === 'lvalue' ? 'L' : 'R'}<${dentro}>`;
    case 'miembro':
      return `M<${dentro}>`;
    case 'array':
      return `A<${dentro}, ${capa.limite}>`;
    case 'funcion':
      return `F<${[dentro, ...capa.parametros].join(', ')}>`;
  }
}

function pruebaDeEscribir(dado: Dado, numero: number): Prueba {
  const capas = Array.from({ length: dado.entero(0, 5) }, () => capaAlAzar(dado));
  const base = dado.uno(BASES);
  const nombre = `d${numero}`;
  // Se le piden a la mesa las capas una a una, como haría el lector: basta que rechace una.
  let estado = motorDeDeclaraciones.iniciar({ actividad: 'escribir', nombre, pedido: { capas, base } });
  let compila = true;
  for (let accion = motorDeDeclaraciones.siguiente(estado); accion !== null;) {
    const paso = motorDeDeclaraciones.reducir(estado, accion);
    if (paso.sucesos.some(({ clase }) => clase === 'rechazo')) {
      compila = false;
      break;
    }
    ({ estado } = paso);
    accion = motorDeDeclaraciones.siguiente(estado);
  }
  // Con los trozos sueltos: dos `&` seguidos, sin espacio, serían un `&&`, que sí existe.
  const texto = compila
    ? textoEscrito({ actividad: 'escribir', nombre, pedido: null, capas, base })
    : trozosDe(nombre, capas, base)
        .map((trozo) => trozo.texto)
        .join(' ');
  const linea = compila
    ? `extern ${texto} static_assert(__is_same(decltype(${nombre}), ${conPlantillas(capas, base)}));`
    : `extern ${texto}`;
  return { linea, compila, deQue: 'escribir' };
}

// ─── Asignar ────────────────────────────────────────────────────────────────────────────────────

function pruebasDeAsignar(semilla: number, cuantas: number, lenguaje: Lenguaje): Prueba[] {
  return generar(semilla, cuantas, lenguaje).flatMap(({ texto, nombre, forma }): Prueba[] => {
    if (forma !== 'variable') return [];
    const { declarados, errores, ...clases } = entender(
      analizar(`${CABECERA[lenguaje]}\n${texto}`, lenguaje),
    );
    const declarado = declarados.find((uno) => uno.nombre === nombre);
    const tipo = declarado?.lectura.tipo ?? null;
    if (errores.length > 0 || tipo === null || declarado?.que !== 'variable') return [];
    return objetosDesde(nombre, tipo, lenguaje, clases).map(({ expresion, cerrado }, numero) => ({
      // El nombre se declara en un espacio de bloque: así las líneas no dependen unas de otras.
      linea: `void a_${nombre}_${numero}(void) { ${/^(?:extern|static)\b/u.test(texto) ? texto : `extern ${texto}`} ${expresion} = ${expresion}; }`,
      compila: cerrado === null,
      deQue: 'asignar',
    }));
  });
}

// ─── Quitar ─────────────────────────────────────────────────────────────────────────────────────

/** Una declaración con muchas piezas de las que hablan del nombre y de las que hablan del tipo. */
function funcionAlAzar(dado: Dado, numero: number): string {
  const parametro = (posicion: number, ultimo: boolean): string => {
    const cv = dado.veces(0.4) ? 'const ' : '';
    const base = dado.uno(['int', 'char', 'double', 'S'] as const);
    const nombre = dado.veces(0.7) ? `p${posicion}` : '';
    const forma = dado.entero(0, 6);
    const declarador =
      forma === 0
        ? `*${nombre}`
        : forma === 1
          ? `*const ${nombre}`
          : forma === 2
            ? `&${nombre}`
            : forma === 3
              ? `${nombre}[${dado.entero(1, 8)}]`
              : forma === 4
                ? `(*${nombre})(int ${dado.veces(0.5) ? 'q' : ''})`
                : nombre;
    const omision = ultimo && forma >= 5 && base !== 'S' && dado.veces(0.5) ? ' = 1' : '';
    return `${cv}${base} ${declarador}${omision}`.trim();
  };
  const cuantos = dado.entero(0, 4);
  const parametros = Array.from({ length: cuantos }, (_, posicion) =>
    parametro(posicion, posicion === cuantos - 1),
  );
  const delante = dado.uno([
    '',
    '',
    'static ',
    'extern ',
    'inline ',
    '[[nodiscard]] ',
    'constexpr ',
  ] as const);
  const devuelve = dado.uno(['int ', 'const int ', 'void ', 'const char *', 'int *const *', 'S '] as const);
  const lanza = dado.uno(['', '', ' noexcept', ' noexcept(true)', ' noexcept(false)'] as const);
  return `${delante}${devuelve}d${numero}(${parametros.join(', ')})${lanza};`;
}

function pruebasDeQuitar(texto: string, nombre: string, numero: number): Prueba[] {
  const cabecera = `${CABECERA.cpp}\n`;
  const estudio = estudiar(`${cabecera}${texto}`, 'cpp');
  if (estudio.errores.length > 0) return [];
  return piezasQuitables(estudio).map(({ sin, cambia }, cual) => {
    const otro = `q${numero}_${cual}`;
    const suelta = sin.slice(cabecera.length).replace(new RegExp(`\\b${nombre}\\b`, 'gu'), otro);
    return {
      linea: `${suelta} static_assert(__is_same(decltype(${nombre}), decltype(${otro})) == ${!cambia});`,
      compila: true,
      deQue: 'quitar',
    };
  });
}

// ─── Los jueces ─────────────────────────────────────────────────────────────────────────────────

interface Archivo {
  readonly lenguaje: Lenguaje;
  readonly cabecera: string;
  readonly pruebas: readonly Prueba[];
}

const enTrozos = (lenguaje: Lenguaje, cabecera: string, pruebas: readonly Prueba[]): Archivo[] =>
  Array.from({ length: Math.ceil(pruebas.length / POR_ARCHIVO) }, (_, i) => ({
    lenguaje,
    cabecera,
    pruebas: pruebas.slice(i * POR_ARCHIVO, (i + 1) * POR_ARCHIVO),
  }));

async function juzgar({ lenguaje, cabecera, pruebas }: Archivo, carpeta: string, numero: number) {
  const ruta = join(carpeta, `actividad-${numero}.${lenguaje === 'cpp' ? 'cpp' : 'c'}`);
  await writeFile(ruta, `${cabecera}\n${pruebas.map(({ linea }) => linea).join('\n')}\n`);
  const primera = cabecera.split('\n').length + 1;
  const { clang, gcc } = COMPILADORES[lenguaje];
  const jueces = [
    ['Clang', await compilar(clang, ['-ferror-limit=0'], ruta)],
    ['GCC', await compilar(gcc, [], ruta)],
  ] as const;
  return pruebas.flatMap(({ linea, compila, deQue }, posicion) =>
    jueces.flatMap(([juez, { errores }]) => {
      const nombre = /\bd\d+\b/u.exec(linea)?.[0] ?? '';
      const error = errores.get(primera + posicion) ?? errores.get(nombre);
      return compila === (error === undefined)
        ? []
        : [
            `${deQue} · ${juez}\n  ${linea}\n  la mesa: ${compila ? 'compila' : 'no compila'}; ${juez}: ${error ?? 'compila'}`,
          ];
    }),
  );
}

const [, , pedidos = '1000', escrita = '20261222'] = process.argv;
const cuantos = Number(pedidos);
const semilla = Number(escrita);
const dado = new Dado(semilla);
const escribir = Array.from({ length: cuantos }, (_, numero) => pruebaDeEscribir(dado, numero));
const asignar = {
  cpp: pruebasDeAsignar(semilla + 1, cuantos, 'cpp'),
  c: pruebasDeAsignar(semilla + 2, cuantos, 'c'),
};
const funciones = Array.from({ length: Math.ceil(cuantos / 4) }, (_, numero) => {
  const texto = funcionAlAzar(dado, numero);
  return [{ linea: texto, compila: true, deQue: 'quitar' }, ...pruebasDeQuitar(texto, `d${numero}`, numero)];
}).flat();
const archivos = [
  ...enTrozos('cpp', `${CABECERA.cpp}\n${PLANTILLAS}`, escribir),
  ...enTrozos('cpp', CABECERA.cpp, asignar.cpp),
  ...enTrozos('c', CABECERA.c, asignar.c),
  // Todas en un archivo por lote grande: cada comparación necesita la declaración original delante.
  { lenguaje: 'cpp', cabecera: CABECERA.cpp, pruebas: funciones } as const,
];
const carpeta = await mkdtemp(join(tmpdir(), 'lab05-actividades-'));
try {
  const diferencias = (
    await porLotes(archivos.length, LOTES_A_LA_VEZ, async (numero) => {
      const archivo = archivos[numero];
      return archivo === undefined ? [] : juzgar(archivo, carpeta, numero);
    })
  ).flat();
  const cuenta = (pruebas: readonly Prueba[]) => ({
    casos: pruebas.length,
    compilan: pruebas.filter(({ compila }) => compila).length,
  });
  const cifras = {
    escribir: cuenta(escribir),
    asignarEnCpp: cuenta(asignar.cpp),
    asignarEnC: cuenta(asignar.c),
    quitar: {
      casos: funciones.length,
      cambian: funciones.filter(({ linea }) => linea.includes('== false')).length,
    },
    diferencias: diferencias.length,
  };
  process.stdout.write(`${JSON.stringify(cifras, null, 1)}\n${diferencias.slice(0, 30).join('\n')}\n`);
  if (diferencias.length > 0) process.exitCode = 1;
  else {
    const salida = {
      orden: `node pruebas/lab05/declaraciones/contrastar-actividades.ts ${cuantos} ${semilla}`,
      semilla,
      versiones: { clang: await version('clang++'), gcc: await version('g++') },
      ...cifras,
    };
    await writeFile(
      new URL('./contraste-actividades.json', import.meta.url),
      `${JSON.stringify(salida, null, 1)}\n`,
    );
  }
} finally {
  await rm(carpeta, { recursive: true });
}
