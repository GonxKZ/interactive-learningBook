/** De lo que pide el manifiesto a las capas, cada línea con el código del que sale. */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ARQUITECTURAS, PROFUNDIDAD_DE_CAPA } from '#dominio/evidencia/evidencia.ts';
import type {
  Arquitectura,
  CapaDeRayosX,
  CapaGenerable,
  CapaGeneradaPedida,
  LineaDeCapa,
  ManifiestoDeRayosX,
  Tramo,
} from '#dominio/evidencia/evidencia.ts';
import { DESTRUCTOR, origenesDe } from '#dominio/evidencia/origenes.ts';
import type { NodoDelCodigo, Operacion, Origenes } from '#dominio/evidencia/origenes.ts';
import { compiladorDe, lenguajeDeRayosX } from '#dominio/evidencia/rayosx.ts';
import { analizarRegiones } from '#dominio/evidencia/region.ts';
import { seTocan } from '#dominio/evidencia/radiografia.ts';
import { elUnico, tiposDe } from '#dominio/evidencia/tipos.ts';
import type { Entorno } from '../aislamiento.ts';
import { leerArbol, lineasDelArbol } from './arbol.ts';
import type { Declaracion } from './arbol.ts';
import { capaDeCPython } from './bytecode.ts';
import { compilar, enElTaller, NoSePuedeRadiografiar } from './compilar.ts';
import type { Compilado, LineaCompilada, Taller } from './compilar.ts';
import { capaDeCuda } from './cuda.ts';
import { leerDisposicion } from './disposicion.ts';
import { leerIntermedia, sinNumerarFichas } from './intermedia.ts';
import type { PuntoDeUnArchivo } from './intermedia.ts';
import { capaDeJava } from './java.ts';
import { capaDeMir, comoSinInformacion, origenesDeRust, SITUAR_EN_RUST } from './rust.ts';

/** Para qué procesador se compila. La de una GPU solo la llevan las capas de CUDA, que van por su lado. */
const procesadorDe = ({ arquitectura }: CapaGeneradaPedida): Arquitectura =>
  ARQUITECTURAS.find((una) => una === arquitectura) ?? 'x86-64';

const TRIPLES: Readonly<Record<Arquitectura, string>> = {
  'x86-64': 'x86_64-linux-gnu',
  aarch64: 'aarch64-linux-gnu',
  riscv64: 'riscv64-linux-gnu',
};
function gramaticaDe({ genera, arquitectura }: CapaGeneradaPedida): string {
  if (genera === 'llvm-ir') return 'llvm';
  if (genera !== 'ensamblador' && genera !== 'codigo-maquina') return 'texto';
  return arquitectura === 'riscv64' ? 'riscv' : 'asm';
}
/** Una instrucción que llama a otra función o que salta a ella para no volver. */
const LLAMA = /^\s*(?:(?:notrack|bnd)\s+)?(?:(?:callq?|bl|blr|jalr?|tail)\b|(?:jmpq?|b|br|jr)\s+(?!\.L))/u;
/** Una instrucción que trae algo de la memoria: en la sintaxis de AT&T, en la de Intel, en AArch64 y en RISC-V. */
const LEE = /^\s*(?:v?mov\w*\s+(?:\S*\([^)]*\),\s*%|[^,[(]+,[^[]*\[)|ld\w+\s|f?l[bhwdq]u?\s)/u;

export const queHace = (instruccion: string): Operacion => {
  if (LLAMA.test(instruccion)) return DESTRUCTOR.test(instruccion) ? 'destruye' : 'llama';
  return LEE.test(instruccion) ? 'lee' : 'otra';
};

/** Lo que cambia el significado del código, y no solo cómo se compila. */
const DEL_LENGUAJE = /^(?:-std=.*|-[DUI].*|-ffreestanding|-fopenmp.*|-pthread|-m(?!tune).*)$/u;

type LineaDeCapaGenerada = Pick<LineaDeCapa, 'texto' | 'origenes'>;

const palabras = (opciones: string | undefined): readonly string[] =>
  (opciones ?? '').split(/\s+/u).filter((opcion) => opcion !== '');

export interface Orden {
  /** El programa y sus opciones, sin decirle qué escribir. */
  readonly compilador: string;
  /** La orden completa que escribe lo que se enseña. */
  readonly completa: string;
  readonly programa: string;
  readonly arquitectura: Arquitectura;
  readonly desensamblador: string;
}

/** Con «-o -», nvcc escribe el PTX donde se vea. El SASS va dentro de un cubin, y hay que abrirlo. */
function ordenDeCuda(
  { genera, opciones, arquitectura = 'sm_89' }: CapaGeneradaPedida,
  archivo: string,
): Orden {
  const compilador = ['nvcc', ...palabras(opciones), `-arch=${arquitectura}`].join(' ');
  const cubin = archivo.replace(/\.cu$/u, '.cubin');
  const desensamblador = genera === 'sass' ? 'nvdisasm -c' : '';
  const completa =
    genera === 'sass'
      ? `${compilador} -cubin -o ${cubin} ${archivo} && ${desensamblador} ${cubin}`
      : `${compilador} -ptx -o - ${archivo}`;
  // La de quien compila, que es la del anfitrión. La de la GPU ya va en la orden.
  return { compilador, completa, programa: 'nvcc', arquitectura: 'x86-64', desensamblador };
}

const TRIPLES_DE_RUST: Readonly<Record<Arquitectura, string>> = {
  'x86-64': 'x86_64-unknown-linux-gnu',
  aarch64: 'aarch64-unknown-linux-gnu',
  riscv64: 'riscv64gc-unknown-linux-gnu',
};
/** Cómo llama rustc a cada cosa que sabe escribir. */
const DE_RUSTC: Partial<Record<CapaGenerable, string>> = {
  mir: 'mir',
  'llvm-ir': 'llvm-ir',
  ensamblador: 'asm',
};

function ordenDeRust(capa: CapaGeneradaPedida, archivo: string): Orden {
  const arquitectura = procesadorDe(capa);
  const compilador = [
    'rustc',
    ...(arquitectura === 'x86-64' ? [] : [`--target=${TRIPLES_DE_RUST[arquitectura]}`]),
    ...palabras(capa.opciones),
  ].join(' ');
  const objeto = archivo.replace(/\.rs$/u, '.o');
  const intel = capa.opciones?.includes('x86-asm-syntax=intel') === true ? ' -M intel' : '';
  const desensamblador = arquitectura === 'x86-64' ? `objdump -drw${intel}` : 'llvm-objdump -dr';
  const pide = DE_RUSTC[capa.genera];
  const completa =
    pide === undefined
      ? `${compilador} --emit=obj -o ${objeto} ${archivo} && ${desensamblador} ${objeto}`
      : `${compilador} --emit=${pide} -o - ${archivo}`;
  return { compilador, completa, programa: 'rustc', arquitectura, desensamblador };
}

export function ordenDe(capa: CapaGeneradaPedida, archivo: string): Orden {
  if (capa.genera === 'bytecode-cpython') {
    const compilador = ['python3', ...palabras(capa.opciones)].join(' ');
    const completa = `${compilador} -m dis ${archivo}`;
    return { compilador, completa, programa: 'python3', arquitectura: 'x86-64', desensamblador: '' };
  }
  if (capa.genera === 'bytecode-jvm') {
    const compilador = ['javac', ...palabras(capa.opciones)].join(' ');
    const completa = `${compilador} ${archivo} && javap -c -p *.class`;
    return { compilador, completa, programa: 'javac', arquitectura: 'x86-64', desensamblador: 'javap' };
  }
  if (lenguajeDeRayosX(archivo)?.nombre === 'CUDA') return ordenDeCuda(capa, archivo);
  if (lenguajeDeRayosX(archivo)?.nombre === 'Rust') return ordenDeRust(capa, archivo);
  const enCMasMas = lenguajeDeRayosX(archivo)?.nombre === 'C++';
  const quien = compiladorDe(capa);
  const programa = quien === 'gcc' ? (enCMasMas ? 'g++' : 'gcc') : enCMasMas ? 'clang++' : 'clang';
  const arquitectura = procesadorDe(capa);
  const compilador = [
    programa,
    ...(arquitectura === 'x86-64' ? [] : [`--target=${TRIPLES[arquitectura]}`]),
    ...palabras(capa.opciones),
  ].join(' ');
  const objeto = archivo.replace(/\.\w+$/u, '.o');
  const intel = palabras(capa.opciones).includes('-masm=intel') ? ' -M intel' : '';
  const desensamblador = arquitectura === 'x86-64' ? `objdump -drw${intel}` : 'llvm-objdump -dr';
  const completa = ((): string => {
    switch (capa.genera) {
      case 'arbol-clang':
        return `${compilador} -fsyntax-only -Xclang -ast-dump ${archivo}`;
      case 'llvm-ir':
        return `${compilador} -fno-discard-value-names -S -emit-llvm -o - ${archivo}`;
      case 'ensamblador':
        return `${compilador}${quien === 'clang' ? ' -fno-verbose-asm' : ''} -S -o - ${archivo}`;
      case 'codigo-maquina':
        return `${compilador} -c -o ${objeto} ${archivo} && ${desensamblador} ${objeto}`;
      case 'disposicion':
        return `${compilador} -fsyntax-only -Xclang -fdump-record-layouts-complete ${archivo}`;
      case 'mir':
      case 'ptx':
      case 'sass':
        throw new NoSePuedeRadiografiar(
          `la capa «${capa.id}» pide «${capa.genera}», que todavía no se sabe generar`,
        );
    }
  })();
  return { compilador, completa, programa, arquitectura, desensamblador };
}

/** «GCC 15.2», de la línea en la que el compilador dice su versión. */
export function nombreDelCompilador(programa: string, version: string | undefined): string {
  const numero = /(\d+\.\d+)(?:\.\d+)?(?!.*\d+\.\d+\.\d+)/u.exec(version ?? '')?.[1] ?? '';
  // De Java solo se dice la versión mayor: las demás cifras son arreglos de seguridad.
  if (programa === 'javac') return `javac ${/\d+/u.exec(version ?? '')?.[0] ?? ''}`.trim();
  if (programa === 'rustc' || programa === 'nvcc') return `${programa} ${numero}`.trim();
  const nombre = programa === 'python3' ? 'CPython' : programa.startsWith('clang') ? 'Clang' : 'GCC';
  return `${nombre} ${numero}`.trim();
}

/** Lo que distingue a una capa de las demás: la norma del lenguaje solo se dice si no es la misma en todas. */
export function varianteDe(
  capa: CapaGeneradaPedida,
  todas: readonly CapaGeneradaPedida[],
  compilador: string,
): string {
  const norma = ({ opciones }: CapaGeneradaPedida): string =>
    palabras(opciones).find((opcion) => opcion.startsWith('-std=')) ?? '';
  const laMisma = todas.every((una) => norma(una) === norma(capa));
  const opciones = palabras(capa.opciones).filter((opcion) => !(laMisma && opcion.startsWith('-std=')));
  const arquitectura = capa.arquitectura ?? 'x86-64';
  const cuenta =
    !['arbol-clang', 'llvm-ir', 'mir', 'bytecode-cpython', 'bytecode-jvm'].includes(capa.genera) ||
    arquitectura !== 'x86-64';
  return [
    ...(cuenta ? [arquitectura] : []),
    compilador,
    ...(opciones.length > 0 ? [opciones.join(' ')] : []),
  ].join(' · ');
}

/** Une los orígenes de una línea: el de la propia instrucción y, si venía de otra función, los de quien la llama. */
function origenesDeLosPuntos(
  { delPunto }: Origenes,
  puntos: readonly PuntoDeUnArchivo[],
  archivo: string,
  hace: Operacion,
): readonly Tramo[] {
  const tramos = puntos.flatMap((punto, indice) => {
    if (punto.archivo !== archivo) return [];
    const tramo = delPunto(punto, indice > 0 ? 'llama' : hace);
    return tramo === null ? [] : [tramo];
  });
  return tramos.filter(
    (uno, indice) => tramos.findIndex((otro) => JSON.stringify(otro) === JSON.stringify(uno)) === indice,
  );
}

const deUnSimbolo = ({ delSimbolo }: Origenes, simbolo: string | null): readonly Tramo[] => {
  const tramo = simbolo === null ? null : delSimbolo(simbolo);
  return tramo === null ? [] : [tramo];
};

const VACIA: LineaDeCapaGenerada = { texto: '', origenes: [] };

/** Lo que hace g++ para dar valor a las variables globales antes de «main». */
const PREPARA_LAS_GLOBALES = /^(?:_GLOBAL__|_Z\d+__static_initialization_and_destruction)/u;

/**
 * g++ escribe esas funciones al acabar de leer el archivo, y las sitúa en su última pieza, que suele ser la llave de
 * una función que no tiene nada que ver.
 */
function sinElFinalDelArchivo(
  listado: readonly LineaCompilada[],
  codigo: string,
  arbol: readonly NodoDelCodigo[],
): readonly LineaCompilada[] {
  const acaba = arbol.at(-1)?.tramo?.hasta ?? codigo.trimEnd().length;
  const puntoYComa = /^\s*;/u.exec(codigo.slice(acaba))?.[0].length ?? 0;
  const lineas = codigo.slice(0, acaba + puntoYComa).split('\n');
  const columna = Buffer.byteLength(lineas.at(-1) ?? '');
  let prepara = false;
  return listado.map((una) => {
    const { clase, simbolo } = una.linea;
    if (clase === 'etiqueta' && simbolo?.startsWith('.L') === false)
      prepara = PREPARA_LAS_GLOBALES.test(simbolo);
    if (!prepara) return una;
    const puntos = una.puntos.filter((punto) => punto.linea !== lineas.length || punto.columna !== columna);
    return { ...una, puntos };
  });
}

function capaDeEnsamblador(
  { listado }: Compilado,
  origenes: Origenes,
  archivo: string,
): readonly LineaDeCapaGenerada[] {
  // Los datos de una etiqueta salen de donde salga ella, y su etiqueta está en su misma sección. Clang no le pone
  // ninguna a la dirección de lo que se ejecuta antes de «main», que escribe detrás de los datos.
  let deLaEtiqueta: readonly Tramo[] = [];
  let suSeccion: string | null = null;
  return listado.flatMap(({ linea: { clase, texto, simbolo, seccion, enCodigo }, puntos }, indice) => {
    if (enCodigo) {
      return [{ texto, origenes: origenesDeLosPuntos(origenes, puntos, archivo, queHace(texto)) }];
    }
    if (simbolo !== null) deLaEtiqueta = deUnSimbolo(origenes, simbolo);
    else if (seccion !== suSeccion) deLaEtiqueta = [];
    suSeccion = seccion;
    // Las que son un número las pone el autor dentro de «__asm__».
    const propia = clase === 'etiqueta' && !/^(?:\.L|\d+$)/u.test(simbolo ?? '');
    return [...(propia && indice > 0 ? [VACIA] : []), { texto, origenes: deLaEtiqueta }];
  });
}

function capaDeCodigoMaquina(
  { listado, objeto, bases }: Compilado,
  origenes: Origenes,
  archivo: string,
  arquitectura: Arquitectura,
): readonly LineaDeCapaGenerada[] {
  const situadas = listado
    .filter((una): una is LineaCompilada & { direccion: number } => una.direccion !== null)
    .sort((una, otra) => una.direccion - otra.direccion);
  /** Una línea del listado da varias instrucciones si lleva varias, o si es una de las que RISC-V parte, como «call». */
  const seExpande = ({ linea: { clase, texto } }: LineaCompilada): boolean =>
    clase === 'instruccion' && (arquitectura === 'riscv64' || texto.includes(';'));
  const deLaDireccion = (direccion: number, base: number): readonly Tramo[] => {
    const suya = situadas.findLast((una) => una.direccion <= direccion && una.direccion >= base);
    // Una dirección que no es de ninguna línea no se sabe de dónde sale.
    if (suya === undefined || (suya.direccion !== direccion && !seExpande(suya))) return [];
    return origenesDeLosPuntos(origenes, suya.puntos, archivo, queHace(suya.linea.texto));
  };
  const marcadas = new Set(situadas.map(({ direccion }) => direccion));
  let instruccion = 0;
  return objeto.flatMap(({ clase, texto, seccion, direccion, simbolo, relleno }, indice) => {
    if (clase === 'funcion') {
      return [...(indice > 0 ? [VACIA] : []), { texto, origenes: deUnSimbolo(origenes, simbolo) }];
    }
    const base = bases.get(seccion) ?? 0;
    const absoluta = base + direccion;
    if (clase === 'instruccion') instruccion = absoluta;
    const esRelleno = relleno && !marcadas.has(absoluta);
    // Una reubicación cae dentro de los bytes de su instrucción.
    return [{ texto, origenes: esRelleno ? [] : deLaDireccion(instruccion, base) }];
  });
}

const ARBOL = fileURLToPath(new URL('arbol.py', import.meta.url));

/** El árbol del archivo, para saber qué expresión hay en cada punto. */
async function pedirArbol(
  taller: Taller,
  { compilador, archivo, codigo, conTexto }: PeticionDeArbol,
): Promise<readonly Declaracion[]> {
  return enElTaller(taller, async (ejecutar, ruta) => {
    await writeFile(ruta('arbol.py'), await readFile(ARBOL));
    await ejecutar(
      `python3 -I $T/arbol.py ${archivo} $T/arbol.json ${conTexto ? '--con-texto ' : ''}-- ${compilador} ${archivo}`,
      `leer el árbol de «${compilador} ${archivo}»`,
    );
    return leerArbol(await readFile(ruta('arbol.json'), 'utf8'), codigo);
  });
}

interface PeticionDeArbol {
  readonly compilador: string;
  readonly archivo: string;
  readonly codigo: string;
  readonly conTexto: boolean;
}

export interface Radiografiable {
  readonly manifiesto: ManifiestoDeRayosX;
  readonly codigo: string;
  /** La versión de cada programa, tal como la dice él. */
  readonly herramientas: Readonly<Record<string, string>>;
}

/** Los programas que hacen falta para unas capas: sus versiones se guardan con el resultado. */
export function programasDe({ capas, archivo }: ManifiestoDeRayosX): readonly string[] {
  const deLasCapas = capas.flatMap((capa) => {
    const { programa, desensamblador } = ordenDe(capa, archivo);
    const [desensambla = ''] = desensamblador.split(' ');
    return ['codigo-maquina', 'bytecode-jvm', 'sass'].includes(capa.genera)
      ? [programa, desensambla]
      : [programa];
  });
  return [...new Set(deLasCapas)];
}

const DE_CUDA: ReadonlySet<string> = new Set(['nvcc', 'nvdisasm']);

/** Los programas que hacen falta y no están en esta máquina, dicho para el autor; `null` si están todos. */
export function queFalta(
  manifiesto: ManifiestoDeRayosX,
  herramientas: Readonly<Record<string, string>>,
): string | null {
  const faltan = programasDe(manifiesto).filter((programa) => !Object.hasOwn(herramientas, programa));
  if (faltan.length === 0) return null;
  const cuales = `no encuentro ${faltan.map((programa) => `«${programa}»`).join(' ni ')}`;
  return faltan.some((programa) => DE_CUDA.has(programa))
    ? `${cuales}. Vienen con el CUDA Toolkit, y no hace falta tener una GPU`
    : cuales;
}

/** Los puntos de la primera instrucción situada de cada función. */
function dondeEmpiezan(
  lineas: readonly {
    readonly simbolo: string | null;
    readonly puntos: readonly PuntoDeUnArchivo[];
  }[],
): ReadonlyMap<string, readonly PuntoDeUnArchivo[]> {
  const empiezan = new Map<string, readonly PuntoDeUnArchivo[]>();
  let ultimo = '';
  for (const { simbolo, puntos } of lineas) {
    if (simbolo?.startsWith('.L') === false) ultimo = simbolo;
    // La línea 0 es la forma que tiene el compilador de decir que no lo sabe.
    if (!empiezan.has(ultimo) && puntos.some(({ linea }) => linea > 0)) empiezan.set(ultimo, puntos);
  }
  return empiezan;
}

async function lineasDeRust(
  taller: Taller,
  capa: CapaGeneradaPedida,
  orden: Orden,
  archivo: string,
  codigo: string,
): Promise<readonly LineaDeCapaGenerada[]> {
  const { compilador, completa, desensamblador, arquitectura } = orden;
  const distinto = (que: string): NoSePuedeRadiografiar =>
    new NoSePuedeRadiografiar(
      `«${compilador}» genera otro ${que} al pedirle de dónde sale cada línea, así que no se sabe`,
    );
  // Escribir los sitios es una opción de prueba, y rustc solo la admite con «RUSTC_BOOTSTRAP=1».
  const situar = (opciones: string): string =>
    `RUSTC_BOOTSTRAP=1 ${compilador} ${opciones} --emit=mir -o $T/situado.mir ${archivo}`;
  if (capa.genera === 'mir') {
    return enElTaller(taller, async (ejecutar, ruta) => {
      await ejecutar(
        [
          `${compilador} --emit=mir -o $T/limpio.mir ${archivo}`,
          `${situar('-Z mir-include-spans=on')} 2>/dev/null`,
        ].join('\n'),
        `«${completa}»`,
      );
      const limpio = await readFile(ruta('limpio.mir'), 'utf8');
      const lineas = capaDeMir(limpio, await readFile(ruta('situado.mir'), 'utf8'), archivo, codigo);
      if (lineas === null) throw distinto('MIR');
      return lineas;
    });
  }
  const optimiza = /(?:^|\s)-O(?:\s|$)|opt-level=[^0]/u.test(capa.opciones ?? '');
  // Sin optimizar, el MIR nombra todas las expresiones, también las que luego desaparecen.
  const situado = await enElTaller(taller, async (ejecutar, ruta) => {
    await ejecutar(situar('-Z mir-opt-level=0 -Z mir-include-spans=on'), `«${completa}»`);
    return readFile(ruta('situado.mir'), 'utf8');
  });
  if (capa.genera === 'llvm-ir') {
    return enElTaller(taller, async (ejecutar, ruta) => {
      await ejecutar(
        [
          `${compilador} --emit=llvm-ir -o $T/limpio.ll ${archivo}`,
          `${compilador} ${SITUAR_EN_RUST} --emit=llvm-ir -o $T/depurado.ll ${archivo} 2>/dev/null`,
        ].join('\n'),
        `«${completa}»`,
      );
      const textoLimpio = await readFile(ruta('limpio.ll'), 'utf8');
      const limpio = leerIntermedia(textoLimpio);
      const depurado = leerIntermedia(
        comoSinInformacion(await readFile(ruta('depurado.ll'), 'utf8'), textoLimpio),
      );
      if (limpio.map(({ texto }) => texto).join('\n') !== depurado.map(({ texto }) => texto).join('\n')) {
        throw distinto('LLVM IR');
      }
      const origenes = origenesDeRust(situado, archivo, codigo, {
        simbolos: dondeEmpiezan(depurado),
        optimiza,
      });
      return depurado.map(({ texto, simbolo, puntos, hace }) => ({
        texto,
        origenes:
          simbolo === null
            ? origenesDeLosPuntos(origenes, puntos, archivo, hace)
            : deUnSimbolo(origenes, simbolo),
      }));
    });
  }
  const compilado = await compilar(taller, { compilador, archivo, desensamblador });
  const simbolos = dondeEmpiezan(
    compilado.listado.map(({ linea: { clase, simbolo }, puntos }) => ({
      simbolo: clase === 'etiqueta' ? simbolo : null,
      puntos,
    })),
  );
  const origenes = origenesDeRust(situado, archivo, codigo, { simbolos, optimiza });
  return capa.genera === 'ensamblador'
    ? capaDeEnsamblador(compilado, origenes, archivo)
    : capaDeCodigoMaquina(compilado, origenes, archivo, arquitectura);
}

async function lineasDe(
  taller: Taller,
  capa: CapaGeneradaPedida,
  { manifiesto: { archivo }, codigo }: Radiografiable,
): Promise<readonly LineaDeCapaGenerada[]> {
  const orden = ordenDe(capa, archivo);
  if (capa.genera === 'bytecode-cpython') {
    return capaDeCPython(taller, { python: orden.compilador, completa: orden.completa }, archivo, codigo);
  }
  if (capa.genera === 'bytecode-jvm') {
    return capaDeJava(taller, { javac: orden.compilador, completa: orden.completa }, archivo, codigo);
  }
  if (capa.genera === 'ptx' || capa.genera === 'sass') {
    const { compilador: nvcc, completa, desensamblador } = orden;
    return capaDeCuda(taller, { genera: capa.genera, nvcc, desensamblador, completa }, archivo, codigo);
  }
  if (lenguajeDeRayosX(archivo)?.nombre === 'Rust') return lineasDeRust(taller, capa, orden, archivo, codigo);
  const triple = `--target=${TRIPLES[orden.arquitectura]}`;
  const clang = lenguajeDeRayosX(archivo)?.nombre === 'C++' ? 'clang++' : 'clang';
  // El árbol lo lee siempre Clang, aunque compile GCC, con las opciones que cambian lo que dice el código.
  const paraElArbol = [clang, triple, ...palabras(capa.opciones).filter((una) => DEL_LENGUAJE.test(una))];
  const conTexto = capa.genera === 'arbol-clang';
  const declaraciones = await pedirArbol(taller, {
    compilador: conTexto ? orden.compilador : paraElArbol.join(' '),
    archivo,
    codigo,
    conTexto,
  }).catch((error: unknown) => {
    // Hay extensiones de GCC que Clang no entiende: sin árbol, el origen es el símbolo que señala el compilador.
    if (orden.programa.startsWith('g') && error instanceof NoSePuedeRadiografiar) return [];
    throw error;
  });
  const arbol = declaraciones.map(({ nodo }) => nodo);
  const compilador = orden.programa.startsWith('clang') ? 'clang' : orden.programa === 'g++' ? 'g++' : 'gcc';
  const origenes = origenesDe(codigo, arbol, compilador);
  const tipos = tiposDe(codigo, archivo, arbol);
  const delNodo = (nodo: (typeof arbol)[number] | null): readonly Tramo[] => {
    const tramo = nodo === null ? null : origenes.delNodo(nodo);
    return tramo === null ? [] : [tramo];
  };

  switch (capa.genera) {
    case 'arbol-clang':
      return lineasDelArbol(declaraciones).map(({ texto, nodo }) => ({ texto, origenes: delNodo(nodo) }));
    case 'disposicion':
      return enElTaller(taller, async (ejecutar, ruta) => {
        await ejecutar(`${orden.completa} > $T/disposicion.txt`, `«${orden.completa}»`);
        return leerDisposicion(await readFile(ruta('disposicion.txt'), 'utf8'), tipos).map(
          ({ texto, nodo }) => ({ texto, origenes: delNodo(nodo) }),
        );
      });
    case 'llvm-ir':
      return enElTaller(taller, async (ejecutar, ruta) => {
        const comun = `${orden.compilador} -fno-discard-value-names -S -emit-llvm`;
        await ejecutar(
          `${comun} -o $T/limpio.ll ${archivo}\n${comun} -g -o $T/depurado.ll ${archivo} 2>/dev/null`,
          `«${orden.completa}»`,
        );
        const { fichas = [] } = capa;
        const [sinDepuracion, conDepuracion] = [
          await readFile(ruta('limpio.ll'), 'utf8'),
          await readFile(ruta('depurado.ll'), 'utf8'),
        ];
        const limpio = leerIntermedia(sinDepuracion, fichas);
        const depurado = leerIntermedia(conDepuracion, fichas);
        const falta = fichas.find((ficha) => !limpio.some(({ texto }) => texto.includes(` !${ficha} !`)));
        if (falta !== undefined) {
          throw new NoSePuedeRadiografiar(
            `pide las fichas «${falta}», y ninguna línea lleva la etiqueta «!${falta}»: quítala de «fichas», o cambia las opciones para que salga`,
          );
        }
        const cambiaCon = (unas: readonly string[]): boolean =>
          sinNumerarFichas(leerIntermedia(sinDepuracion, unas)).join('\n') !==
          sinNumerarFichas(leerIntermedia(conDepuracion, unas)).join('\n');
        const cambiante = cambiaCon([]) ? undefined : fichas.find((ficha) => cambiaCon([ficha]));
        if (cambiante !== undefined) {
          throw new NoSePuedeRadiografiar(
            `las fichas «${cambiante}» no son las mismas al pedirle a «${orden.compilador}» información de depuración, que es la que dice de dónde sale cada línea: quítalas de «fichas»`,
          );
        }
        const [suyos, losOtros] = [sinNumerarFichas(limpio), sinNumerarFichas(depurado)];
        const distinta = suyos.findIndex((texto, indice) => texto !== losOtros[indice]);
        if (distinta !== -1 || limpio.length !== depurado.length) {
          throw new NoSePuedeRadiografiar(
            `«${orden.compilador}» genera otro código al pedirle información de depuración («${limpio[distinta]?.texto ?? 'nada'}» y «${depurado[distinta]?.texto ?? 'nada'}»), así que no se sabe de dónde sale cada línea`,
          );
        }
        const nombresDeTipo = depurado.map(({ simbolo }) => TIPO_DE_LLVM.exec(simbolo ?? '') ?? []);
        const numerados = new Set(nombresDeTipo.flatMap(([, tipo, numero]) => (numero ? [tipo] : [])));
        return depurado.map(({ simbolo, puntos, hace }, indice) => {
          const texto = limpio[indice]?.texto ?? '';
          const tipo = nombresDeTipo[indice]?.[1];
          if (tipo !== undefined) {
            const suyos = tipos(tipo);
            // Si hay dos y el archivo solo declara uno, el otro es de una cabecera, y no se sabe cuál es cada uno.
            const seSabe = tipo !== 'anon' && !(numerados.has(tipo) && suyos.length < 2);
            return { texto, origenes: delNodo(seSabe ? elUnico(suyos) : null) };
          }
          return {
            texto,
            origenes:
              simbolo === null
                ? origenesDeLosPuntos(origenes, puntos, archivo, hace)
                : deUnSimbolo(origenes, simbolo),
          };
        });
      });
    case 'ensamblador':
    case 'codigo-maquina': {
      const compilado = await compilar(taller, {
        compilador: `${orden.compilador}${orden.programa.startsWith('clang') ? ' -fno-verbose-asm' : ''}`,
        archivo,
        desensamblador: orden.desensamblador,
      });
      const suyo = { ...compilado, listado: sinElFinalDelArchivo(compilado.listado, codigo, arbol) };
      return capa.genera === 'ensamblador'
        ? capaDeEnsamblador(suyo, origenes, archivo)
        : capaDeCodigoMaquina(suyo, origenes, archivo, orden.arquitectura);
    }
    case 'mir':
      // No llega aquí: `ordenDe` ya ha dicho que no se sabe generar.
      return [];
  }
}

/** La biblioteca de C instalada es la de x86-64, y con sus cabeceras los tipos de otra arquitectura saldrían mal. */
const pistaDeCabeceras = (mensaje: string, arquitectura: Arquitectura): string =>
  arquitectura !== 'x86-64' && mensaje.includes('file not found')
    ? `\nPara ${arquitectura} no hay biblioteca de C: declara tú la función que uses, o pon «-ffreestanding» si te bastan las cabeceras del compilador, como <stdint.h>`
    : '';

/** Clang numera los tipos que se llaman igual, «struct.P» y «struct.P.0», y a los que no tienen nombre los llama «anon». */
const TIPO_DE_LLVM = /^(?:struct|class|union)\.(.+?)(\.\d+)?$/u;

/** De una capa, las líneas que salen de la región. */
function soloDeLaRegion(
  lineas: readonly LineaDeCapaGenerada[],
  codigo: string,
  nombre: string | undefined,
): readonly LineaDeCapaGenerada[] {
  const region = nombre === undefined ? undefined : analizarRegiones(codigo).regiones.get(nombre)?.lineas;
  if (region === undefined) return lineas;
  const suyo: Tramo = {
    linea: region[0].numero,
    columna: 1,
    lineaFinal: (region.at(-1) ?? region[0]).numero + 1,
    columnaFinal: 1,
  };
  return lineas.filter(({ origenes }) => origenes.some((origen) => seTocan(origen, suyo)));
}

export async function generarCapas(
  entorno: Entorno,
  carpeta: string,
  pedido: Radiografiable,
): Promise<readonly CapaDeRayosX[]> {
  const { manifiesto, codigo, herramientas } = pedido;
  const falta = queFalta(manifiesto, herramientas);
  if (falta !== null) throw new NoSePuedeRadiografiar(falta);
  const capas: CapaDeRayosX[] = [];
  for (const capa of manifiesto.capas) {
    const { completa, programa, arquitectura } = ordenDe(capa, manifiesto.archivo);
    const lineas = soloDeLaRegion(
      await lineasDe({ entorno, carpeta }, capa, pedido).catch((error: unknown) => {
        if (error instanceof NoSePuedeRadiografiar)
          throw new NoSePuedeRadiografiar(
            `la capa «${capa.id}»: ${error.message}${pistaDeCabeceras(error.message, arquitectura)}`,
          );
        throw error;
      }),
      codigo,
      manifiesto.region,
    );
    if (lineas.every(({ texto }) => texto === '')) {
      const deDonde =
        manifiesto.region === undefined ? manifiesto.archivo : `la región «${manifiesto.region}»`;
      throw new NoSePuedeRadiografiar(
        `la capa «${capa.id}» sale vacía: de ${deDonde} no queda nada con «${completa}»`,
      );
    }
    capas.push({
      id: capa.id,
      profundidad: PROFUNDIDAD_DE_CAPA[capa.genera],
      variante: varianteDe(capa, manifiesto.capas, nombreDelCompilador(programa, herramientas[programa])),
      gramatica: gramaticaDe(capa),
      procedencia: { clase: 'generada', orden: completa },
      lineas: lineas.map(({ texto, origenes }) => ({ texto, origenes })),
    });
  }
  return capas;
}
