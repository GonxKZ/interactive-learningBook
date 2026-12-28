/**
 * El PTX que escribe nvcc y el SASS que lleva dentro el cubin, cada línea con el código del que sale.
 *
 * Con «-lineinfo», el PTX trae directivas «.loc» con la línea y la columna de cada sentencia, y desde dónde se integró
 * la función si venía de otra. En el SASS se pierde la columna, pero el cubin guarda el PTX del que ha salido, y
 * `nvdisasm -gp` dice de qué línea de ese PTX viene cada instrucción. Así las dos capas llegan al mismo sitio.
 *
 * Como en las demás, se compila dos veces. Lo que se enseña es lo que sale sin pedir líneas, y si al pedirlas sale otro
 * código, la correspondencia no vale.
 */
import { readFile } from 'node:fs/promises';
import type { LineaDeCapa, Tramo } from '#dominio/evidencia/evidencia.ts';
import { sentenciasDe } from '#dominio/evidencia/sentencias.ts';
import { CARPETA_DENTRO } from '../aislamiento.ts';
import { enElTaller, NoSePuedeRadiografiar } from './compilar.ts';
import type { Taller } from './compilar.ts';
import type { PuntoDeUnArchivo } from './intermedia.ts';

type LineaDeCapaGenerada = Pick<LineaDeCapa, 'texto' | 'origenes'>;

/** Del más interior al más exterior: si la función se integró en otra, detrás va desde dónde. */
type Puntos = readonly PuntoDeUnArchivo[];

/** De dónde sale una línea: de unos puntos, de la función en la que está, de lo que declara o de nada. */
type Procede =
  | { readonly clase: 'puntos'; readonly puntos: Puntos }
  | { readonly clase: 'funcion'; readonly funcion: string }
  | { readonly clase: 'simbolo'; readonly simbolo: string; readonly funcion: string | null }
  | { readonly clase: 'nada' };

export interface LineaDePtx {
  /** Tal cual la escribe nvcc. */
  readonly texto: string;
  /** Su sitio en el archivo, desde 1: con ese número la nombra nvdisasm. */
  readonly numero: number;
  /** La primera de una función: delante va un hueco. */
  readonly empieza: boolean;
  readonly procede: Procede;
}

export interface Ptx {
  readonly lineas: readonly LineaDePtx[];
  /** Dónde está cada función en el código, por su nombre. */
  readonly funciones: ReadonlyMap<string, PuntoDeUnArchivo>;
}

/* — El PTX ——————————————————————————————————————————————————————————————————— */

const DEPURACION = /^\s*\.section\s+\.debug/mu;
const COMENTARIO = /^\s*\/\//u;
/** Entre estos dos comentarios va lo que el autor ha escrito dentro de «asm». */
const INCRUSTADO = /^\s*\/\/ (?:begin|end) inline asm$/u;
const ARCHIVO = /^\s*\.file\s+(\d+)\s+"((?:[^"\\]|\\.)*)"/gmu;
const LOC =
  /^\s*\.loc\s+(\d+)\s+(\d+)\s+(\d+)(?:,\s*function_name\s+[^,]+,\s*inlined_at\s+(\d+)\s+(\d+)\s+(\d+))?/u;
const ALCANCE = String.raw`(?:\.(?:visible|weak|extern|common)\s+)*`;
const FUNCION = new RegExp(String.raw`^${ALCANCE}\.(?:entry|func)\b`, 'u');
const NOMBRE_DE_FUNCION = /\.(?:entry|func)\s*(?:\([^)]*\)\s*)?([\w$.]+)/u;
const VARIABLE = new RegExp(
  String.raw`^\s*${ALCANCE}\.(?:global|const|shared|local)\s[^;=]*?([\w$]+)(?:\[[^\]]*\])*\s*(?:=|;)`,
  'u',
);
const ETIQUETA = /^[\w$.]+:$/u;

interface Cruda {
  readonly texto: string;
  readonly numero: number;
}

/** Las líneas que son código o que lo sitúan. Fuera quedan las vacías, los comentarios y las tablas del depurador. */
const queCuentan = (texto: string): readonly Cruda[] =>
  texto
    .slice(0, DEPURACION.exec(texto)?.index)
    .split('\n')
    .map((linea, indice) => ({ texto: linea.trimEnd(), numero: indice + 1 }))
    .filter(
      ({ texto: linea }) =>
        linea !== '' && !/^\s*\.file\s/u.test(linea) && (!COMENTARIO.test(linea) || INCRUSTADO.test(linea)),
    );

/** Cuántas llaves abre una línea, menos las que cierra. */
const llavesDe = (linea: string): number => {
  const codigo = linea.replace(/\/\/.*$/u, '');
  return codigo.split('{').length - codigo.split('}').length;
};

interface Bloque {
  /** `null` si es una línea suelta, fuera de toda función. */
  readonly funcion: string | null;
  readonly cabecera: readonly Cruda[];
  readonly cuerpo: readonly Cruda[];
}

/** El PTX en trozos: las líneas sueltas y las funciones. Las que solo se anuncian, sin cuerpo, no cuentan. */
function* bloquesDe(crudas: readonly Cruda[]): Generator<Bloque> {
  for (let lugar = 0; lugar < crudas.length;) {
    const primera = crudas[lugar];
    if (primera === undefined) return;
    if (!FUNCION.test(primera.texto)) {
      yield { funcion: null, cabecera: [primera], cuerpo: [] };
      lugar += 1;
      continue;
    }
    const abre = crudas.findIndex(({ texto }, cual) => cual >= lugar && /^[{;]$/u.test(texto));
    if (abre === -1) return;
    if (crudas[abre]?.texto === ';') {
      lugar = abre + 1;
      continue;
    }
    let abiertas = 0;
    let cierra = abre;
    for (; cierra < crudas.length; cierra += 1) {
      abiertas += llavesDe(crudas[cierra]?.texto ?? '');
      if (abiertas === 0) break;
    }
    const cabecera = crudas.slice(lugar, abre + 1);
    const nombre = NOMBRE_DE_FUNCION.exec(cabecera.map(({ texto }) => texto).join(' '))?.[1] ?? '';
    yield { funcion: nombre, cabecera, cuerpo: crudas.slice(abre + 1, cierra + 1) };
    lugar = cierra + 1;
  }
}

/** Los puntos de cada «.loc». Uno integrado nombra a otro que ya ha salido, y ese puede venir a su vez de otro. */
function lectorDePuntos(archivos: ReadonlyMap<string, string>): (loc: RegExpExecArray) => Puntos {
  const vistos = new Map<string, Puntos>();
  const clave = ({ archivo, linea, columna }: PuntoDeUnArchivo): string =>
    `${archivo}:${String(linea)}:${String(columna)}`;
  const punto = (archivo = '', linea = '', columna = ''): PuntoDeUnArchivo => ({
    archivo: archivos.get(archivo) ?? archivo,
    linea: Number(linea),
    columna: Number(columna),
  });
  return ([, archivo, linea, columna, ...desdeDonde]) => {
    const suyo = punto(archivo, linea, columna);
    const quienLlama = desdeDonde[0] === undefined ? null : punto(...desdeDonde);
    const cadena = quienLlama === null ? [suyo] : [suyo, ...(vistos.get(clave(quienLlama)) ?? [quienLlama])];
    vistos.set(clave(suyo), cadena);
    return cadena;
  };
}

export function leerPtx(texto: string): Ptx {
  const archivos = new Map(
    Array.from(texto.matchAll(ARCHIVO), ([, numero = '', ruta = '']) => [
      numero,
      ruta.replace(`${CARPETA_DENTRO}/`, ''),
    ]),
  );
  const leerPuntos = lectorDePuntos(archivos);
  const lineas: LineaDePtx[] = [];
  const funciones = new Map<string, PuntoDeUnArchivo>();
  for (const { funcion, cabecera, cuerpo } of bloquesDe(queCuentan(texto))) {
    const deLaFuncion: Procede = funcion === null ? { clase: 'nada' } : { clase: 'funcion', funcion };
    const deLaVariable = (linea: string): Procede | null => {
      const simbolo = VARIABLE.exec(linea)?.[1];
      return simbolo === undefined ? null : { clase: 'simbolo', simbolo, funcion };
    };
    lineas.push(
      ...cabecera.map((una, lugar) => ({
        ...una,
        empieza: funcion !== null && lugar === 0,
        procede: (funcion === null ? deLaVariable(una.texto) : null) ?? deLaFuncion,
      })),
    );
    let ahora: Procede = deLaFuncion;
    const suyas: LineaDePtx[] = [];
    for (const [lugar, una] of cuerpo.entries()) {
      const loc = LOC.exec(una.texto);
      if (loc === null) {
        const procede = lugar === cuerpo.length - 1 ? deLaFuncion : (deLaVariable(una.texto) ?? ahora);
        suyas.push({ ...una, empieza: false, procede });
        continue;
      }
      const puntos = leerPuntos(loc);
      ahora = { clase: 'puntos', puntos };
      // La entrada de la función va con la columna 0.
      const [primero] = puntos;
      if (funcion !== null && primero?.columna === 0 && !funciones.has(funcion))
        funciones.set(funcion, primero);
    }
    lineas.push(...conLaQueSigue(suyas, ({ texto: una }) => ETIQUETA.test(una)));
  }
  return { lineas, funciones };
}

/** Una etiqueta es de lo que marca: sale de donde la instrucción que tiene detrás. */
function conLaQueSigue<Linea extends { readonly procede: Procede }>(
  lineas: readonly Linea[],
  esEtiqueta: (linea: Linea) => boolean,
): readonly Linea[] {
  return lineas.map((una, lugar) => {
    if (!esEtiqueta(una)) return una;
    const marcada = lineas.slice(lugar + 1).find((otra) => !esEtiqueta(otra));
    return marcada === undefined ? una : { ...una, procede: marcada.procede };
  });
}

/* — El SASS ——————————————————————————————————————————————————————————————————— */

export interface LineaDeSass {
  readonly clase: 'funcion' | 'etiqueta' | 'instruccion';
  readonly texto: string;
  /** El nombre de la función o de la etiqueta. */
  readonly nombre: string | null;
  /** La línea del PTX del que sale. `null` si nvdisasm no lo dice. */
  readonly deLaLinea: number | null;
}

const DEL_PTX = /^\s*\/\/## File "\.nv_debug_ptx_txt", line (\d+)/u;
const SECCION = /^\s*\.section\s/u;
const NOMBRE = /^([\w$.]+):$/u;
const INSTRUCCION = /^\s+(\/\*[0-9a-f]+\*\/)(\s+)(\S.*)$/u;
/** Lo que deja nvdisasm entre la dirección y la instrucción. Ahí escribe el predicado, si lo hay. */
const HUECO = 19;
const PARA_EL_PREDICADO = 6;
const SALTA_A_SI_MISMA = /^BRA `\((\.L_x_\d+)\);$/u;
const NOMBRADAS = /\.L_x_\d+/gu;

/**
 * nvdisasm pone la instrucción en la columna 36, y en un teléfono no se vería ninguna. Se acerca a su dirección lo mismo
 * en todas, así que los predicados siguen en su columna.
 */
function acercar([, direccion = '', hueco = '', instruccion = '']: RegExpExecArray): string {
  const queda = Math.max(1, hueco.length - (HUECO - PARA_EL_PREDICADO));
  return `${direccion}${' '.repeat(queda)}${instruccion}`;
}

/** Detrás de la última instrucción de una sección, nvcc rellena con saltos en el sitio y NOP que no ejecuta nadie. */
function sinElRelleno(seccion: readonly LineaDeSass[]): readonly LineaDeSass[] {
  const lineas = [...seccion];
  const orden = (una: LineaDeSass | undefined): string => una?.texto.replace(/^\/\*\w+\*\/\s+/u, '') ?? '';
  while (lineas.at(-1)?.clase === 'etiqueta' || orden(lineas.at(-1)) === 'NOP;') lineas.pop();
  const salto = SALTA_A_SI_MISMA.exec(orden(lineas.at(-1)))?.[1];
  if (salto !== undefined && lineas.at(-2)?.nombre === salto) lineas.pop();
  return lineas;
}

export function leerSass(texto: string): readonly LineaDeSass[] {
  const secciones: LineaDeSass[][] = [];
  let deLaLinea: number | null = null;
  for (const cruda of texto.split('\n')) {
    const linea = cruda.trimEnd();
    if (SECCION.test(linea)) {
      secciones.push([]);
      deLaLinea = null;
      continue;
    }
    const suya = DEL_PTX.exec(linea)?.[1];
    if (suya !== undefined) {
      deLaLinea = Number(suya);
      continue;
    }
    const nombre = NOMBRE.exec(linea)?.[1];
    if (nombre?.startsWith('.text.') === true) continue;
    if (nombre !== undefined) {
      const clase = nombre.startsWith('.') ? 'etiqueta' : 'funcion';
      // De una función de la biblioteca, como la división, no dice nada: la línea que hubiera es de la anterior.
      if (clase === 'funcion') deLaLinea = null;
      secciones.at(-1)?.push({ clase, texto: linea, nombre, deLaLinea: null });
      continue;
    }
    const instruccion = INSTRUCCION.exec(linea);
    if (instruccion !== null)
      secciones.at(-1)?.push({ clase: 'instruccion', texto: acercar(instruccion), nombre: null, deLaLinea });
  }
  const lineas = secciones.flatMap(sinElRelleno);
  // Una etiqueta solo se enseña si alguien salta a ella.
  const usadas = new Set(
    lineas.flatMap(({ clase, texto: una }) => (clase === 'instruccion' ? (una.match(NOMBRADAS) ?? []) : [])),
  );
  return lineas.filter(({ clase, nombre }) => clase !== 'etiqueta' || usadas.has(nombre ?? ''));
}

/** Lo que espera a que las escrituras de antes estén a la vista, o tira las copias que se hayan quedado viejas. */
const BARRERA = /^\/\*\w+\*\/\s+(?:@!?\w+\s+)?(?:MEMBAR|ERRBAR|CCTL)\b/u;
/** No hace nada. La mete ptxas, y no sale de ningún sitio del código. */
const NADA = /^\/\*\w+\*\/\s+NOP\b/u;
/** Lo que en PTX pide un orden. Una escritura corriente no lo pide, y no pone barreras. */
const PIDE_ORDEN = /^\s*(?:fence|membar)\b|\.(?:release|acquire|acq_rel)\b/u;

/**
 * ptxas pone una barrera delante de un «release» y tira la L1 detrás de un «acquire», y no apunta de qué línea sale
 * ninguna de las dos cosas: nvdisasm les deja la de la instrucción anterior. Si esa línea no pide ningún orden, son de
 * la más cercana que lo pida, hacia delante o hacia atrás.
 */
function conSuLinea(sass: readonly LineaDeSass[], ptx: readonly string[]): readonly LineaDeSass[] {
  const pideOrden = ({ deLaLinea }: LineaDeSass): boolean =>
    deLaLinea !== null && PIDE_ORDEN.test(ptx[deLaLinea - 1] ?? '');
  return sass.map((una, lugar) => {
    if (NADA.test(una.texto)) return { ...una, deLaLinea: null };
    if (!BARRERA.test(una.texto) || pideOrden(una)) return una;
    const vecinas = una.texto.includes('CCTL') ? sass.slice(0, lugar).toReversed() : sass.slice(lugar + 1);
    const suya = vecinas.find((otra) => otra.clase === 'funcion' || pideOrden(otra));
    return { ...una, deLaLinea: suya?.deLaLinea ?? null };
  });
}

/* — Las dos capas ————————————————————————————————————————————————————————————— */

/** De dónde sale, en el código, lo que procede de algún sitio del PTX. */
function situador(
  codigo: string,
  archivo: string,
  { lineas, funciones }: Ptx,
): (de: Procede) => readonly Tramo[] {
  const { delPunto, delSimbolo } = sentenciasDe(codigo);
  const propios = lineas
    .flatMap(({ procede }) => (procede.clase === 'puntos' ? procede.puntos : []))
    .filter((punto) => punto.archivo === archivo);
  const dePuntos = (puntos: Puntos): readonly Tramo[] => {
    const tramos = puntos.flatMap((punto) => {
      const tramo = punto.archivo === archivo ? delPunto(punto, propios) : null;
      return tramo === null ? [] : [tramo];
    });
    return tramos.filter(
      (uno, lugar) => tramos.findIndex((otro) => JSON.stringify(otro) === JSON.stringify(uno)) === lugar,
    );
  };
  const deLaFuncion = (nombre: string): readonly Tramo[] => {
    const entrada = funciones.get(nombre);
    return entrada === undefined ? [] : dePuntos([entrada]);
  };
  return (de) => {
    switch (de.clase) {
      case 'puntos':
        return dePuntos(de.puntos);
      case 'funcion':
        return deLaFuncion(de.funcion);
      case 'simbolo': {
        const tramo = delSimbolo(de.simbolo);
        if (tramo !== null) return [tramo];
        return de.funcion === null ? [] : deLaFuncion(de.funcion);
      }
      case 'nada':
        return [];
    }
  };
}

const VACIA: LineaDeCapaGenerada = { texto: '', origenes: [] };
/** Con un hueco delante de cada función, menos si es lo primero que hay. */
const conHuecos = (
  lineas: readonly (LineaDeCapaGenerada & { readonly empieza: boolean })[],
): readonly LineaDeCapaGenerada[] =>
  lineas.flatMap(({ empieza, texto, origenes }, lugar) => [
    ...(empieza && lugar > 0 ? [VACIA] : []),
    { texto, origenes },
  ]);

/** Dónde difieren dos listados que tenían que ser iguales; `null` si lo son. */
function diferencia(unas: readonly string[], otras: readonly string[]): string | null {
  const largo = Math.max(unas.length, otras.length);
  for (let lugar = 0; lugar < largo; lugar += 1) {
    if (unas[lugar] !== otras[lugar])
      return `«${unas[lugar]?.trim() ?? 'nada'}» y «${otras[lugar]?.trim() ?? 'nada'}»`;
  }
  return null;
}

export interface SalidasDePtx {
  /** Lo que escribe nvcc con la orden del autor. */
  readonly limpio: string;
  /** Lo mismo, pidiendo además las líneas. */
  readonly situado: string;
}

export function capaDePtx(
  { limpio, situado }: SalidasDePtx,
  archivo: string,
  codigo: string,
): readonly LineaDeCapaGenerada[] {
  const ptx = leerPtx(situado);
  const cambia = diferencia(
    leerPtx(limpio).lineas.map(({ texto }) => texto),
    ptx.lineas.map(({ texto }) => texto),
  );
  if (cambia !== null) {
    throw new NoSePuedeRadiografiar(
      `nvcc genera otro PTX al pedirle de dónde sale cada línea (${cambia}), así que no se sabe`,
    );
  }
  const situar = situador(codigo, archivo, ptx);
  return conHuecos(
    ptx.lineas.map(({ texto, empieza, procede }) => ({ texto, empieza, origenes: situar(procede) })),
  );
}

export interface SalidasDeSass {
  readonly limpio: string;
  readonly situado: string;
  /** El PTX que lleva dentro el cubin, con sus líneas en su sitio: vacías las que no son instrucciones. */
  readonly dentro: string;
  /** El que escribe nvcc con las líneas pedidas, que tiene que ser el mismo. */
  readonly ptx: string;
}

export function capaDeSass(
  { limpio, situado, dentro, ptx: escrito }: SalidasDeSass,
  archivo: string,
  codigo: string,
): readonly LineaDeCapaGenerada[] {
  const sass = leerSass(situado);
  const cambia = diferencia(
    leerSass(limpio).map(({ texto }) => texto),
    sass.map(({ texto }) => texto),
  );
  if (cambia !== null) {
    throw new NoSePuedeRadiografiar(
      `nvcc genera otro SASS al pedirle de dónde sale cada línea (${cambia}), así que no se sabe`,
    );
  }
  const delPtx = escrito.split('\n');
  const otro = dentro
    .split('\n')
    .findIndex((linea, lugar) => linea.trim() !== '' && linea.trim() !== delPtx[lugar]?.trim());
  if (otro !== -1) {
    throw new NoSePuedeRadiografiar(
      `el PTX que lleva dentro el cubin no es el que escribe nvcc (línea ${String(otro + 1)}), así que no se sabe de dónde sale cada instrucción`,
    );
  }
  const ptx = leerPtx(escrito);
  const situar = situador(codigo, archivo, ptx);
  const porNumero = new Map(ptx.lineas.map(({ numero, procede }) => [numero, procede]));
  const procedeDe = ({ clase, nombre, deLaLinea }: LineaDeSass): Procede => {
    if (clase === 'funcion') return { clase: 'funcion', funcion: nombre?.split('$').at(-1) ?? '' };
    return (deLaLinea === null ? undefined : porNumero.get(deLaLinea)) ?? { clase: 'nada' };
  };
  const conSuSitio = conLaQueSigue(
    conSuLinea(sass, delPtx).map((una) => ({ ...una, procede: procedeDe(una) })),
    ({ clase }) => clase === 'etiqueta',
  );
  return conHuecos(
    conSuSitio.map(({ clase, texto, procede }) => ({
      texto,
      empieza: clase === 'funcion',
      origenes: situar(procede),
    })),
  );
}

export interface PeticionDeCuda {
  readonly genera: 'ptx' | 'sass';
  /** nvcc con sus opciones y la arquitectura, sin decirle qué escribir. */
  readonly nvcc: string;
  readonly desensamblador: string;
  readonly completa: string;
}

/** Las capas de un kernel, con los programas de verdad dentro del aislamiento. No hace falta tener una GPU. */
export function capaDeCuda(
  taller: Taller,
  { genera, nvcc, desensamblador, completa }: PeticionDeCuda,
  archivo: string,
  codigo: string,
): Promise<readonly LineaDeCapaGenerada[]> {
  return enElTaller(taller, async (ejecutar, ruta) => {
    const leer = (nombre: string): Promise<string> => readFile(ruta(nombre), 'utf8');
    const conLineas = `${nvcc} -lineinfo`;
    if (genera === 'ptx') {
      await ejecutar(
        [
          `${nvcc} -ptx -o $T/limpio.ptx ${archivo}`,
          `${conLineas} -ptx -o $T/situado.ptx ${archivo} 2>/dev/null`,
        ].join('\n'),
        `«${completa}»`,
      );
      return capaDePtx(
        { limpio: await leer('limpio.ptx'), situado: await leer('situado.ptx') },
        archivo,
        codigo,
      );
    }
    await ejecutar(
      [
        `${nvcc} -cubin -o $T/limpio.cubin ${archivo}`,
        `${conLineas} -cubin -o $T/situado.cubin ${archivo} 2>/dev/null`,
        `${conLineas} -ptx -o $T/situado.ptx ${archivo} 2>/dev/null`,
        `${desensamblador} $T/limpio.cubin > $T/limpio.sass`,
        `${desensamblador} -gp $T/situado.cubin > $T/situado.sass`,
        `llvm-objcopy --dump-section .nv_debug_ptx_txt=$T/dentro.bin $T/situado.cubin $T/otro.cubin`,
        // Lleva un cero detrás de cada línea, en lugar de un salto.
        `tr '\\0' '\\n' < $T/dentro.bin > $T/dentro.ptx`,
      ].join('\n'),
      `«${completa}»`,
    );
    return capaDeSass(
      {
        limpio: await leer('limpio.sass'),
        situado: await leer('situado.sass'),
        dentro: await leer('dentro.ptx'),
        ptx: await leer('situado.ptx'),
      },
      archivo,
      codigo,
    );
  });
}
