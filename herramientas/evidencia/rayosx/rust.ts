/**
 * De qué código sale lo que genera rustc.
 *
 * El MIR es la forma en la que rustc piensa el programa, y de cada una de sus líneas sabe dónde empieza y dónde acaba
 * el código del que sale: lo escribe si se le pide con «-Zmir-include-spans». Más abajo, en el LLVM IR y en el
 * ensamblador, la información de depuración solo guarda dónde empieza, así que se busca en el MIR qué hay escrito a
 * partir de ahí. Si hay varias expresiones que empiezan en el mismo sitio, como «s» y «s > 9», vale la mayor: de ella
 * sale seguro.
 */
import type { LineaDeCapa, Tramo } from '#dominio/evidencia/evidencia.ts';
import type { Origenes, PuntoDeDepuracion } from '#dominio/evidencia/origenes.ts';
import type { PuntoDeUnArchivo } from './intermedia.ts';
import { leerCodigoDeRust } from './rust-codigo.ts';
import type { CodigoDeRust, FuncionDeRust, Trozo } from './rust-codigo.ts';

type Linea = Pick<LineaDeCapa, 'texto' | 'origenes'>;

/** Un aviso de rustc sobre el propio formato, que no es del programa. */
const AVISO = /^\/\/ (?:WARNING: This output format|and is subject to change|HINT: See also)/u;
/** Con los sitios, rustc añade además líneas enteras de comentario. */
const SOLO_COMENTARIO = /^\s{20,}\/\/ (.*)$/u;
const SITIO = /\s*\/\/ (?:return place )?(?:in )?scope \d+ at (.+?):(\d+):(\d+): (\d+):(\d+)(?: \(#\d+\))?$/u;
/** Al juntar dos bloques, rustc no dice de dónde sale lo que queda. */
const SIN_SITIO = /\s*\/\/ (?:in )?scope \d+ at no-location$/u;
const DE_UNA_CONSTANTE = /^\+ span: (.+?):(\d+):(\d+): (\d+):(\d+)/u;
const DECLARA = /^(?:const )?fn (.+?)\(_1|^fn (.+?)\(\)/u;
const DE_UN_IMPL = /^<impl at (.+?):(\d+):(\d+): (\d+):(\d+)>/u;
const DE_UNA_LAMBDA = /\{closure@(.+?):(\d+):(\d+): (\d+):(\d+)\}/u;

export interface LineaDeMir {
  readonly texto: string;
  readonly trozo: Trozo | null;
  /** Lo que se nombra dentro de la línea, como el método al que llama, y dónde está escrito. */
  readonly nombra: readonly Trozo[];
}

/** El MIR sin nada que no sea del programa. */
export const sinAvisos = (mir: string): readonly string[] =>
  mir
    .trimEnd()
    .split('\n')
    .filter((linea) => !AVISO.test(linea));

const sinComentario = (linea: string): string => linea.replace(/\s*\/\/ return place$/u, '').trimEnd();

/** Las líneas del MIR con sitios, sin los comentarios y con lo que dicen. */
export function leerMir(situado: string, archivo: string, codigo: CodigoDeRust): readonly LineaDeMir[] {
  const leerTrozo = (partes: readonly (string | undefined)[]): Trozo | null => {
    const [suyo, ...sitio] = partes;
    const [linea = 0, columna = 0, lineaFinal = 0, columnaFinal = 0] = sitio.map(Number);
    if (suyo !== archivo) return null;
    const desde = codigo.posicion(linea, columna, 'letras');
    const hasta = codigo.posicion(lineaFinal, columnaFinal, 'letras');
    // El «return» que nadie escribe está detrás de la llave, y no ocupa nada.
    return desde === null || hasta === null || hasta <= desde ? null : { desde, hasta };
  };
  const lineas: { texto: string; trozo: Trozo | null; nombra: Trozo[] }[] = [];
  for (const cruda of sinAvisos(situado)) {
    const comentario = SOLO_COMENTARIO.exec(cruda)?.[1];
    if (comentario !== undefined) {
      const nombrado = leerTrozo(DE_UNA_CONSTANTE.exec(comentario)?.slice(1) ?? []);
      if (nombrado !== null) lineas.at(-1)?.nombra.push(nombrado);
      continue;
    }
    lineas.push({
      texto: sinComentario(cruda.replace(SITIO, '').replace(SIN_SITIO, '')),
      trozo: leerTrozo(SITIO.exec(cruda)?.slice(1) ?? []),
      nombra: [],
    });
  }
  return lineas;
}

/** De la línea que empieza una función en el MIR, su cabecera en el código. */
function declaracionDe(
  linea: string,
  siguientes: readonly LineaDeMir[],
  archivo: string,
  codigo: CodigoDeRust,
): Trozo | null {
  const [, conValores, sinValores] = DECLARA.exec(linea) ?? [];
  const entera = conValores ?? sinValores;
  if (entera === undefined) return null;
  const deUnSitio = (patron: RegExp, donde: string): Trozo | null => {
    const [, suyo, ...sitio] = patron.exec(donde) ?? [];
    const [una = 0, columna = 0, otra = 0, final = 0] = sitio.map(Number);
    const desde = suyo === archivo ? codigo.posicion(una, columna, 'letras') : null;
    const hasta = codigo.posicion(otra, final, 'letras');
    return desde === null || hasta === null ? null : { desde, hasta };
  };
  if (/\{closure#\d+\}$/u.test(entera)) return deUnSitio(DE_UNA_LAMBDA, linea);
  const nombre = /([\p{ID_Start}_][\p{ID_Continue}]*)$/u.exec(entera)?.[1] ?? '';
  const suyo = deUnSitio(DE_UN_IMPL, entera);
  // Dónde está lo que devuelve, que va en la cabecera o en su final, dice cuál es si hay varias con el mismo nombre.
  const devuelve = siguientes.find(({ texto }) => /^ {4}let mut _0: /u.test(texto))?.trozo ?? null;
  const candidatas = codigo.funciones.filter((una) => una.nombre === nombre);
  const buscada = candidatas.filter(({ desde, hasta }) => {
    if (devuelve !== null) return desde <= devuelve.desde && devuelve.desde < hasta;
    return suyo !== null && desde >= suyo.desde;
  });
  const [primera] = devuelve === null && suyo === null && candidatas.length === 1 ? candidatas : buscada;
  if (primera !== undefined) return { desde: primera.desde, hasta: primera.cabecera };
  // Lo que escribe «#[derive(Clone)]» sale de esa palabra.
  return suyo;
}

/** El MIR que se enseña, con el código del que sale cada línea; `null` si con los sitios sale otro. */
export function capaDeMir(
  limpio: string,
  situado: string,
  archivo: string,
  fuente: string,
): readonly Linea[] | null {
  const codigo = leerCodigoDeRust(fuente);
  const lineas = sinAvisos(limpio);
  const situadas = leerMir(situado, archivo, codigo);
  if (lineas.length !== situadas.length) return null;
  if (lineas.some((linea, indice) => sinComentario(linea) !== situadas[indice]?.texto)) return null;
  return lineas.map((texto, indice) => {
    const suyo = situadas[indice]?.trozo ?? null;
    const trozo =
      suyo === null
        ? declaracionDe(texto, situadas.slice(indice + 1, indice + 40), archivo, codigo)
        : codigo.sinBloque(suyo);
    return { texto: texto.trimEnd(), origenes: trozo === null ? [] : [codigo.tramo(trozo)] };
  });
}

/** Lo que hace falta para situar una capa que solo sabe dónde empieza cada cosa. */
export function origenesDeRust(
  situado: string,
  archivo: string,
  fuente: string,
  {
    simbolos,
    optimiza,
  }: {
    /** De cada función, los puntos de su primera instrucción situada. */
    readonly simbolos: ReadonlyMap<string, readonly PuntoDeUnArchivo[]>;
    readonly optimiza: boolean;
  },
): Origenes {
  const codigo = leerCodigoDeRust(fuente);
  const mayores = new Map<number, Trozo>();
  const anotar = (posicion: number, trozo: Trozo): void => {
    const otro = mayores.get(posicion);
    if (otro === undefined || otro.hasta < trozo.hasta) mayores.set(posicion, trozo);
  };
  for (const { trozo, nombra } of leerMir(situado, archivo, codigo)) {
    if (trozo === null) continue;
    anotar(trozo.desde, trozo);
    // Una llamada a un método se sitúa en su nombre: en «v.iter().sum()», en «sum».
    for (const nombrado of nombra) {
      if (nombrado.desde > trozo.desde && nombrado.hasta <= trozo.hasta) anotar(nombrado.desde, trozo);
    }
  }
  const deSuCabecera = (funcion: FuncionDeRust | null): Tramo | null =>
    funcion === null ? null : codigo.tramo({ desde: funcion.desde, hasta: funcion.cabecera });
  const delPunto = ({ linea, columna }: PuntoDeDepuracion): Tramo | null => {
    // Lo que prepara una función antes de su primera sentencia solo tiene línea: la de la función.
    if (columna === 0) return deSuCabecera(codigo.deLaLinea(linea));
    const posicion = codigo.posicion(linea, columna, 'bytes');
    if (posicion === null) return null;
    const mayor = mayores.get(posicion) ?? codigo.macroEn(posicion);
    if (mayor === null) return null;
    // Al optimizar, los saltos de «a && b» se funden en uno, que se queda con el sitio de «a».
    const trozo = codigo.sinBloque(optimiza ? codigo.conSuCondicion(mayor) : mayor);
    return trozo === null ? null : codigo.tramo(trozo);
  };
  return {
    delPunto,
    delNodo: () => null,
    delSimbolo: (simbolo) => {
      // Si es de otra función que se ha integrado en ella, la suya es la de más afuera.
      const suyo = simbolos.get(simbolo)?.at(-1);
      if (suyo?.archivo !== archivo) return null;
      if (suyo.columna === 0) return deSuCabecera(codigo.deLaLinea(suyo.linea));
      const posicion = codigo.posicion(suyo.linea, suyo.columna, 'bytes');
      return deSuCabecera(posicion === null ? null : codigo.dentroDe(posicion));
    },
  };
}

/** Con más información, rustc guarda copias de las variables para el depurador, y el código es otro. */
export const SITUAR_EN_RUST = '-C debuginfo=line-tables-only';

/**
 * Lo que escribe rustc con información de depuración, como si no la llevara.
 *
 * Con ella hace dos cosas de más. Al empezar un programa lee un dato que solo sirve para que GDB cargue sus ayudas. Y
 * los datos sin nombre se llaman con un número que depende de las opciones.
 */
export function comoSinInformacion(situado: string, limpio: string): string {
  const deLasOpciones = /anon\.([0-9a-f]{32})\./u;
  const [suyo, elDelLimpio] = [deLasOpciones.exec(situado)?.[1], deLasOpciones.exec(limpio)?.[1]];
  const mismoNumero = suyo === undefined ? situado : situado.replaceAll(suyo, elDelLimpio ?? suyo);
  return (
    mismoNumero
      // En el ensamblador: dónde se guarda, y la instrucción o las dos que buscan su dirección y la que lo lee.
      .replace(/^\t\.type\t__rustc_debug_gdb_scripts_section__[\s\S]*?^\t\.size\t.*\n/mu, '')
      .replace(/(?:^\t[a-z].*\b__rustc_debug_gdb_scripts_section__.*\n)+(?:\t\..*\n)*\t[a-z].*\n/mu, '')
      // En el LLVM IR: lo mismo, y los valores que van detrás tienen un número más.
      .replace(/^@__rustc_debug_gdb_scripts_section__ = .*\n/mu, '')
      .replace(
        /^ {2}%(\d+) = load volatile i8, ptr @__rustc_debug_gdb_scripts_section__.*\n([\s\S]*?^\})/mu,
        (_, sobra: string, resto: string) =>
          resto.replaceAll(/%(\d+)\b/gu, (valor, numero: string) =>
            Number(numero) > Number(sobra) ? `%${String(Number(numero) - 1)}` : valor,
          ),
      )
  );
}
