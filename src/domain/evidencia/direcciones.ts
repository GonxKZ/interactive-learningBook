/**
 * Direcciones de memoria: cambian en cada ejecución, así que no se guardan; se guarda un nombre.
 *
 * Linux coloca la pila, el montículo y el propio programa en un sitio distinto cada vez, así que
 * dos ejecuciones idénticas escriben direcciones distintas. Cada dirección se cambia por una letra
 * entre ‹ y ›, en el orden en que aparece: ‹A›, ‹B›… Si está cerca de una que ya tiene letra y la
 * distancia es la misma en las dos ejecuciones, se escribe como esa letra más la distancia: ‹A+0x10›.
 * Así se conserva lo que sí se repite (dos bloques seguidos, los bordes de una región) y se pierde
 * solo lo que es azar.
 *
 * Qué número es una dirección:
 * - en hexadecimal con 0x, si está entre 2³² y 2⁴⁷, donde Linux pone la memoria de un programa;
 * - en hexadecimal con 0x y en una línea de Valgrind o de AddressSanitizer («==‹pid›==»), si pasa
 *   de 0x10000, porque esas herramientas solo escriben así direcciones;
 * - cualquiera, también en decimal o sin 0x, si cambia de una ejecución a otra y está en esos márgenes.
 *   Así se reconoce el id() de Python o una línea de /proc/self/maps.
 * Un número precedido de + o -, como «c+0x2c364», es una distancia y no se toca.
 */
import type { Escrito } from './limpieza.ts';

const DOS_A_LA_32 = 0x1_0000_0000n;
const DOS_A_LA_47 = 0x8000_0000_0000n;
/** Por debajo, Linux no deja colocar memoria: un número menor no es una dirección de un programa. */
const PRIMERA_DIRECCION = 0x1_0000n;
/** Hasta dónde una dirección se escribe como la distancia a otra con letra. */
const VENTANA = 0x1_0000n;

type Clase = 'hex' | 'decimal' | 'desnudo';

interface Numero {
  readonly crudo: string;
  readonly valor: bigint;
  readonly clase: Clase;
  readonly distancia: boolean;
}

interface Linea {
  readonly piezas: readonly (string | Numero)[];
  /** La línea sin sus números: dos líneas con el mismo esqueleto dicen lo mismo. */
  readonly esqueleto: string;
  readonly deHerramienta: boolean;
}

const NUMERO = /(?<![\p{L}\p{N}_])(?:0[xX][0-9a-fA-F]+|[0-9a-fA-F]+)(?![\p{L}\p{N}_])/gu;
const LINEA_DE_HERRAMIENTA = /^==(?:‹pid›|\d+)==/u;

function leerNumero(crudo: string, anterior: string | undefined): Numero | null {
  if (/^0[xX]/u.test(crudo)) {
    const distancia = anterior === '+' || anterior === '-';
    return { crudo, valor: BigInt(`0x${crudo.slice(2)}`), clase: 'hex', distancia };
  }
  if (/^\d+$/u.test(crudo)) return { crudo, valor: BigInt(crudo), clase: 'decimal', distancia: false };
  if (crudo.length >= 9 && /\d/u.test(crudo)) {
    return { crudo, valor: BigInt(`0x${crudo}`), clase: 'desnudo', distancia: false };
  }
  return null;
}

function leerLinea(texto: string): Linea {
  const piezas: (string | Numero)[] = [];
  let esqueleto = '';
  let desde = 0;
  for (const encontrado of texto.matchAll(NUMERO)) {
    const numero = leerNumero(encontrado[0], texto[encontrado.index - 1]);
    if (numero === null) continue;
    const antes = texto.slice(desde, encontrado.index);
    piezas.push(antes, numero);
    esqueleto += `${antes}\u0000${numero.clase}\u0000`;
    desde = encontrado.index + encontrado[0].length;
  }
  const resto = texto.slice(desde);
  piezas.push(resto);
  return { piezas, esqueleto: esqueleto + resto, deHerramienta: LINEA_DE_HERRAMIENTA.test(texto) };
}

/** Para cada línea de la primera ejecución, la de la segunda que dice lo mismo, sin volver atrás. */
function emparejar(primera: readonly Linea[], segunda: readonly Linea[]): readonly (number | null)[] {
  const donde = new Map<string, { readonly lineas: number[]; siguiente: number }>();
  segunda.forEach(({ esqueleto }, indice) => {
    const sitio = donde.get(esqueleto);
    if (sitio === undefined) donde.set(esqueleto, { lineas: [indice], siguiente: 0 });
    else sitio.lineas.push(indice);
  });
  let desde = 0;
  return primera.map(({ esqueleto }) => {
    const sitio = donde.get(esqueleto);
    if (sitio === undefined) return null;
    while ((sitio.lineas[sitio.siguiente] ?? Infinity) < desde) sitio.siguiente += 1;
    const indice = sitio.lineas[sitio.siguiente];
    if (indice === undefined) return null;
    sitio.siguiente += 1;
    desde = indice + 1;
    return indice;
  });
}

const enMargen = (valor: bigint): boolean => valor >= DOS_A_LA_32 && valor < DOS_A_LA_47;

function esDireccion(una: Numero, otra: Numero, deHerramienta: boolean): boolean {
  if (una.distancia || otra.distancia) return false;
  if (una.clase === 'hex' && (enMargen(una.valor) || enMargen(otra.valor))) return true;
  if (una.clase === 'hex' && una.valor >= PRIMERA_DIRECCION && otra.valor >= PRIMERA_DIRECCION) {
    return deHerramienta || una.valor !== otra.valor;
  }
  return una.valor !== otra.valor && enMargen(una.valor) && enMargen(otra.valor);
}

/** Las direcciones en hexadecimal que se reconocen sin comparar ejecuciones. Lo limpio no tiene ninguna. */
export function direccionesAbsolutas(texto: string): readonly string[] {
  return texto
    .split('\n')
    .flatMap((linea) => leerLinea(linea).piezas)
    .filter((pieza): pieza is Numero => typeof pieza !== 'string' && pieza.clase === 'hex')
    .filter((numero) => !numero.distancia && enMargen(numero.valor))
    .map(({ crudo }) => crudo);
}

/** A, B… Z, AA, AB…: como las columnas de una hoja de cálculo. */
export function letra(indice: number): string {
  let resto = indice + 1;
  let nombre = '';
  while (resto > 0) {
    const cifra = (resto - 1) % 26;
    nombre = String.fromCharCode(65 + cifra) + nombre;
    resto = (resto - 1 - cifra) / 26;
  }
  return nombre;
}

const absoluto = (valor: bigint): bigint => (valor < 0n ? -valor : valor);
const conDistancia = (base: string, distancia: bigint): string =>
  `${base}${distancia < 0n ? '-' : '+'}0x${absoluto(distancia).toString(16)}`;

type Ronda = 0 | 1;
type Par<T> = readonly [T, T];

/** Los nombres que se van dando en las dos ejecuciones a la vez. */
function crearNombres(): {
  readonly juntos: (valores: Par<bigint>) => Par<string>;
  readonly suelto: (ronda: Ronda, valor: bigint) => string;
} {
  const conocidos: Par<Map<bigint, string>> = [new Map(), new Map()];
  /** Cada letra y la dirección que nombra en cada ejecución; `null` si en esa no apareció. */
  const letras: { readonly nombre: string; readonly en: readonly [bigint | null, bigint | null] }[] = [];

  const registrar = (ronda: Ronda, valor: bigint, nombre: string): string => {
    conocidos[ronda].set(valor, nombre);
    return nombre;
  };
  const nueva = (en: readonly [bigint | null, bigint | null]): string => {
    const nombre = letra(letras.length);
    letras.push({ nombre, en });
    return nombre;
  };
  /** La letra más cercana a la que se está a la misma distancia en todas las rondas dadas. */
  const cercana = (valores: readonly (readonly [Ronda, bigint])[]): string | null => {
    let mejor: { readonly nombre: string; readonly distancia: bigint } | null = null;
    for (const { nombre, en } of letras) {
      const distancias = valores.map(([ronda, valor]) => {
        const base = en[ronda];
        return base === null ? null : valor - base;
      });
      const [distancia] = distancias;
      if (distancia === undefined || distancia === null) continue;
      if (distancias.some((otra) => otra !== distancia)) continue;
      if (distancia === 0n || absoluto(distancia) > VENTANA) continue;
      if (mejor === null || absoluto(distancia) < absoluto(mejor.distancia)) mejor = { nombre, distancia };
    }
    return mejor === null ? null : conDistancia(mejor.nombre, mejor.distancia);
  };

  const suelto = (ronda: Ronda, valor: bigint): string =>
    conocidos[ronda].get(valor) ??
    registrar(ronda, valor, cercana([[ronda, valor]]) ?? nueva(ronda === 0 ? [valor, null] : [null, valor]));

  const juntos = ([primero, segundo]: Par<bigint>): Par<string> => {
    const uno = conocidos[0].get(primero);
    const otro = conocidos[1].get(segundo);
    // Si solo una ejecución la conocía, las dos no dicen lo mismo y cada una se nombra por su lado.
    if (uno !== undefined || otro !== undefined)
      return [uno ?? suelto(0, primero), otro ?? suelto(1, segundo)];
    const nombre =
      cercana([
        [0, primero],
        [1, segundo],
      ]) ?? nueva([primero, segundo]);
    return [registrar(0, primero, nombre), registrar(1, segundo, nombre)];
  };

  return { juntos, suelto };
}

const escribir = (piezas: readonly (string | Numero)[], nombres: ReadonlyMap<Numero, string>): string =>
  piezas
    .map((pieza) => {
      if (typeof pieza === 'string') return pieza;
      const nombre = nombres.get(pieza);
      return nombre === undefined ? pieza.crudo : `‹${nombre}›`;
    })
    .join('');

/**
 * Cambia las direcciones de lo que escribió un paso en dos ejecuciones. Con una sola ejecución,
 * se pasa dos veces la misma: entonces solo se reconocen las direcciones en hexadecimal.
 */
export function sustituirDirecciones(primera: Escrito, segunda: Escrito): readonly [Escrito, Escrito] {
  const nombrar = crearNombres();
  const nombres: Par<Map<Numero, string>> = [new Map(), new Map()];

  const canal = (textos: Par<string>): Par<string> => {
    const lineas: Par<readonly Linea[]> = [
      textos[0].split('\n').map(leerLinea),
      textos[1].split('\n').map(leerLinea),
    ];
    const pareja = emparejar(lineas[0], lineas[1]);
    const emparejadas = new Set<number>();
    lineas[0].forEach((linea, indice) => {
      const otraIndice = pareja[indice] ?? null;
      const otra = otraIndice === null ? undefined : lineas[1][otraIndice];
      const numeros = linea.piezas.filter((pieza): pieza is Numero => typeof pieza !== 'string');
      if (otra === undefined || otraIndice === null) {
        for (const numero of numeros) {
          if (esDireccion(numero, numero, linea.deHerramienta))
            nombres[0].set(numero, nombrar.suelto(0, numero.valor));
        }
        return;
      }
      emparejadas.add(otraIndice);
      const suyos = otra.piezas.filter((pieza): pieza is Numero => typeof pieza !== 'string');
      numeros.forEach((numero, posicion) => {
        const suyo = suyos[posicion];
        if (suyo === undefined || !esDireccion(numero, suyo, linea.deHerramienta)) return;
        const [uno, otro] = nombrar.juntos([numero.valor, suyo.valor]);
        nombres[0].set(numero, uno);
        nombres[1].set(suyo, otro);
      });
    });
    lineas[1].forEach((linea, indice) => {
      if (emparejadas.has(indice)) return;
      for (const pieza of linea.piezas) {
        if (typeof pieza !== 'string' && esDireccion(pieza, pieza, linea.deHerramienta)) {
          nombres[1].set(pieza, nombrar.suelto(1, pieza.valor));
        }
      }
    });
    return [
      lineas[0].map(({ piezas }) => escribir(piezas, nombres[0])).join('\n'),
      lineas[1].map(({ piezas }) => escribir(piezas, nombres[1])).join('\n'),
    ];
  };

  const [salidaUna, salidaOtra] = canal([primera.salida, segunda.salida]);
  const [erroresUna, erroresOtra] = canal([primera.errores, segunda.errores]);
  return [
    { salida: salidaUna, errores: erroresUna },
    { salida: salidaOtra, errores: erroresOtra },
  ];
}
