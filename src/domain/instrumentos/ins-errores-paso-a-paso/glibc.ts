/**
 * El asignador de glibc 2.43 en x86-64, byte a byte, para peticiones pequeñas de un solo hilo.
 *
 * Todo lo que el asignador recuerda está en la propia memoria, igual que en el de verdad: el tamaño de
 * cada bloque en los ocho bytes que lleva delante, las listas de libres en una tabla que ocupa un
 * bloque del montón y el enlace de cada lista dentro del bloque libre. Por eso, cuando un programa
 * pisa esos bytes, el modelo se equivoca en lo mismo que glibc y para con su mismo mensaje.
 *
 * Una dirección es la distancia al principio del montón. La de verdad solo hace falta para el enlace
 * de las listas, que glibc guarda mezclado con la dirección del bloque.
 *
 * Lo que no está: fusionar bloques grandes, `mmap` y pedir más memoria al sistema. Si una historia
 * llega ahí, el resultado es `fuera-del-modelo`, que quiere decir «aquí no lo sé», y no un error.
 */

/** Lo que cambia de un proceso a otro. */
export interface Entorno {
  /** Dirección del primer byte del montón, múltiplo de una página. */
  readonly base: number;
  /** El número al azar con el que glibc marca los bloques de sus listas. */
  readonly clave: bigint;
}

/** Quién escribió un byte por última vez: glibc, o la instrucción del programa con ese número. */
export type Autor = 'glibc' | number;

interface Byte {
  readonly valor: number;
  readonly autor: Autor;
}

export interface Monton {
  readonly entorno: Entorno;
  /** Solo los bytes que alguien ha escrito. El resto son ceros, como los da el sistema operativo. */
  readonly bytes: ReadonlyMap<number, Byte>;
  /** Dónde empieza la cima, o `null` si todavía no se ha pedido nada. */
  readonly cima: number | null;
  /** Cuántos bytes ha pedido glibc al sistema para el montón. */
  readonly delSistema: number;
  /** Dónde está la tabla de listas de bloques libres, o `null` si aún no se ha liberado nada. */
  readonly listas: number | null;
}

export type Fin =
  | { readonly clase: 'aborta'; readonly mensaje: string }
  | { readonly clase: 'senal'; readonly senal: 'SIGSEGV' }
  | { readonly clase: 'fuera-del-modelo'; readonly motivo: string };

/** Lo que ha hecho el asignador por el camino, para poder contarlo. */
export type Hecho =
  | { readonly clase: 'parte-la-cima'; readonly tamano: number }
  | { readonly clase: 'saca-de-la-lista'; readonly tamano: number }
  | { readonly clase: 'guarda-en-la-lista'; readonly tamano: number }
  | { readonly clase: 'crea-las-listas' };

export interface Resultado {
  readonly monton: Monton;
  /** Lo que devuelve `malloc`. */
  readonly direccion: number | null;
  readonly fin: Fin | null;
  readonly hechos: readonly Hecho[];
}

const PALABRA = 8;
const CABECERA = 16;
const ALINEACION = 16;
const BLOQUE_MINIMO = 32;
const PAGINA = 4096;

const ANTERIOR_OCUPADO = 1n;
const PEDIDO_CON_MMAP = 2n;
const DE_OTRA_ARENA = 4n;
const MARCAS = 7n;

const LISTAS = 76;
const LISTAS_PEQUENAS = 64;
const HUECOS_POR_LISTA = 16;
const BYTES_DE_LA_TABLA = LISTAS * 2 + LISTAS * PALABRA;
/** Los bloques de este tamaño o menos pasan por las listas. */
const MAYOR_DE_LISTA = BigInt(BLOQUE_MINIMO + (LISTAS_PEQUENAS - 1) * ALINEACION);

/** Lo que pide glibc al sistema la primera vez, además de la petición. */
const RESERVA_INICIAL = 128 * 1024;

const ESPACIO = 1n << 64n;

export function montonVacio(entorno: Entorno): Monton {
  return { entorno, bytes: new Map(), cima: null, delSistema: 0, listas: null };
}

/* Leer y escribir memoria. */

export function leerByte(monton: Monton, direccion: number): number {
  return monton.bytes.get(direccion)?.valor ?? 0;
}

export function autorDe(monton: Monton, direccion: number): Autor | null {
  return monton.bytes.get(direccion)?.autor ?? null;
}

/** Ocho bytes, del menos al más significativo. */
export function leerPalabra(monton: Monton, direccion: number): bigint {
  let valor = 0n;
  for (let i = PALABRA - 1; i >= 0; i--) valor = (valor << 8n) | BigInt(leerByte(monton, direccion + i));
  return valor;
}

function escribir(monton: Monton, direccion: number, valores: readonly number[], autor: Autor): Monton {
  const bytes = new Map(monton.bytes);
  valores.forEach((valor, i) => bytes.set(direccion + i, { valor, autor }));
  return { ...monton, bytes };
}

function escribirPalabra(monton: Monton, direccion: number, valor: bigint): Monton {
  const octetos = Array.from({ length: PALABRA }, (_, i) => Number((valor >> BigInt(8 * i)) & 0xffn));
  return escribir(monton, direccion, octetos, 'glibc');
}

/** Los bytes que copia `strcpy`: los del texto en UTF-8 y un cero. Media letra suelta pasa a ser U+FFFD. */
export function octetosDe(texto: string): readonly number[] {
  const deLetra = (letra: string): readonly number[] => {
    const escapada = encodeURIComponent(letra);
    if (!escapada.startsWith('%')) return [letra.charCodeAt(0)];
    return escapada
      .slice(1)
      .split('%')
      .map((cifras) => Number.parseInt(cifras, 16));
  };
  return [...Array.from(texto.toWellFormed(), deLetra).flat(), 0];
}

/** `strcpy`: escribe el texto y su cero final sin preguntar cuánto cabe. */
export function copiarTexto(monton: Monton, direccion: number, texto: string, autor: number): Monton {
  return escribir(monton, direccion, octetosDe(texto), autor);
}

/** Lo que leería `puts`: los bytes que hay hasta el primer cero, sin contarlo. */
export function leerTexto(monton: Monton, direccion: number): { readonly bytes: readonly number[] } {
  const bytes: number[] = [];
  for (let en = direccion; leerByte(monton, en) !== 0; en++) bytes.push(leerByte(monton, en));
  return { bytes };
}

/* El asignador. */

/** El bloque más pequeño en el que caben los bytes pedidos y su cabecera. */
export function tamanoDeBloque(pedidos: number): number {
  const conCabecera = Math.ceil((pedidos + PALABRA) / ALINEACION) * ALINEACION;
  return Math.max(conCabecera, BLOQUE_MINIMO);
}

const parar = (monton: Monton, fin: Fin, hechos: readonly Hecho[]): Resultado => ({
  monton,
  direccion: null,
  fin,
  hechos,
});

const abortar = (monton: Monton, mensaje: string, hechos: readonly Hecho[]): Resultado =>
  parar(monton, { clase: 'aborta', mensaje }, hechos);

const ponerCabecera = (monton: Monton, bloque: number, tamano: number): Monton =>
  escribirPalabra(monton, bloque + PALABRA, BigInt(tamano) | ANTERIOR_OCUPADO);

/** Corta de la cima un bloque nuevo. La primera vez, la cima se la da antes el sistema operativo. */
function cortarDeLaCima(monton: Monton, tamano: number): Resultado {
  if (monton.cima === null) {
    const delSistema = Math.ceil((tamano + RESERVA_INICIAL + BLOQUE_MINIMO) / PAGINA) * PAGINA;
    return cortarDeLaCima(ponerCabecera({ ...monton, cima: 0, delSistema }, 0, delSistema), tamano);
  }
  const bloque = monton.cima;
  const queda = leerPalabra(monton, bloque + PALABRA) & ~MARCAS;
  if (queda > BigInt(monton.delSistema)) return abortar(monton, 'malloc(): corrupted top size', []);
  const resto = Number(queda) - tamano;
  if (resto < BLOQUE_MINIMO) {
    return parar(monton, { clase: 'fuera-del-modelo', motivo: 'la cima no tiene bastante memoria' }, []);
  }
  const cortado = ponerCabecera({ ...monton, cima: bloque + tamano }, bloque, tamano);
  return {
    monton: ponerCabecera(cortado, bloque + tamano, resto),
    direccion: bloque + CABECERA,
    fin: null,
    hechos: [{ clase: 'parte-la-cima', tamano }],
  };
}

/** En qué sitio de la tabla está el principio de cada lista. Delante van los huecos que le quedan. */
const enLaTabla = (listas: number, lista: number): number => listas + LISTAS * 2 + lista * PALABRA;

const listaDe = (tamano: number): number => Math.floor((tamano - BLOQUE_MINIMO) / ALINEACION);

const tamanoDeLista = (lista: number): number => BLOQUE_MINIMO + lista * ALINEACION;

/** El enlace de un bloque libre se guarda mezclado con la dirección en la que está escrito. */
function mezclar(monton: Monton, donde: number, valor: bigint): bigint {
  return (BigInt(monton.entorno.base + donde) >> 12n) ^ valor;
}

const estaAlineada = (valor: bigint): boolean => valor % BigInt(ALINEACION) === 0n;

/** De dirección de verdad a distancia desde el principio, o `null` si no cae en el montón. */
function dentroDelMonton(monton: Monton, valor: bigint): number | null {
  const distancia = valor - BigInt(monton.entorno.base);
  return distancia >= 0n && distancia < BigInt(monton.delSistema) ? Number(distancia) : null;
}

const VIOLACION: Fin = { clase: 'senal', senal: 'SIGSEGV' };

export function pedir(monton: Monton, pedidos: number): Resultado {
  const tamano = tamanoDeBloque(pedidos);
  if (monton.listas === null || BigInt(tamano) > MAYOR_DE_LISTA) return cortarDeLaCima(monton, tamano);

  const principio = enLaTabla(monton.listas, listaDe(tamano));
  const primero = leerPalabra(monton, principio);
  if (primero === 0n) return cortarDeLaCima(monton, tamano);
  if (!estaAlineada(primero)) {
    return abortar(monton, 'malloc(): unaligned tcache chunk detected', []);
  }
  const bloque = dentroDelMonton(monton, primero);
  if (bloque === null) return parar(monton, VIOLACION, []);

  const siguiente = mezclar(monton, bloque, leerPalabra(monton, bloque));
  const sinElPrimero = contarHueco(escribirPalabra(monton, principio, siguiente), monton.listas, tamano, 1);
  return {
    monton: escribirPalabra(sinElPrimero, bloque + PALABRA, 0n),
    direccion: bloque,
    fin: null,
    hechos: [{ clase: 'saca-de-la-lista', tamano }],
  };
}

function huecosLibres(monton: Monton, listas: number, lista: number): number {
  return leerByte(monton, listas + 2 * lista) + 256 * leerByte(monton, listas + 2 * lista + 1);
}

function contarHueco(monton: Monton, listas: number, tamano: number, cambio: 1 | -1): Monton {
  const lista = listaDe(tamano);
  const quedan = (huecosLibres(monton, listas, lista) + cambio) & 0xffff;
  return escribir(monton, listas + 2 * lista, [quedan & 0xff, quedan >> 8], 'glibc');
}

/** Una lista de bloques libres, como la recorrería `malloc`: del que entregaría primero al último. */
export interface ListaDeLibres {
  /** El tamaño de los bloques que glibc cree que hay en ella. */
  readonly tamano: number;
  readonly bloques: readonly number[];
  /** El último enlace lleva fuera del montón, a mitad de un bloque o a uno por el que ya se ha pasado. */
  readonly rota: boolean;
}

/** Las listas en las que hay algún bloque. */
export function listasConBloques(monton: Monton): readonly ListaDeLibres[] {
  const { listas } = monton;
  if (listas === null) return [];
  return Array.from({ length: LISTAS_PEQUENAS }, (_, lista): ListaDeLibres => {
    const bloques: number[] = [];
    let valor = leerPalabra(monton, enLaTabla(listas, lista));
    while (valor !== 0n) {
      const bloque = estaAlineada(valor) ? dentroDelMonton(monton, valor) : null;
      if (bloque === null || bloques.includes(bloque)) {
        return { tamano: tamanoDeLista(lista), bloques, rota: true };
      }
      bloques.push(bloque);
      valor = mezclar(monton, bloque, leerPalabra(monton, bloque));
    }
    return { tamano: tamanoDeLista(lista), bloques, rota: false };
  }).filter(({ bloques, rota }) => rota || bloques.length > 0);
}

/** Lo que dice la cabecera de un bloque, sea o no verdad: su tamaño y las tres marcas. */
export interface Cabecera {
  readonly valor: bigint;
  readonly tamano: bigint;
  readonly anteriorOcupado: boolean;
  readonly pedidoConMmap: boolean;
  readonly deOtraArena: boolean;
}

export function leerCabecera(monton: Monton, direccion: number): Cabecera {
  const valor = leerPalabra(monton, direccion - PALABRA);
  return {
    valor,
    tamano: valor & ~MARCAS,
    anteriorOcupado: (valor & ANTERIOR_OCUPADO) !== 0n,
    pedidoConMmap: (valor & PEDIDO_CON_MMAP) !== 0n,
    deOtraArena: (valor & DE_OTRA_ARENA) !== 0n,
  };
}

/** La tabla de las listas ocupa un bloque del propio montón, que se pide al liberar por primera vez. */
function crearListas(monton: Monton): Resultado {
  const pedido = cortarDeLaCima(monton, tamanoDeBloque(BYTES_DE_LA_TABLA));
  if (pedido.fin !== null || pedido.direccion === null) return pedido;
  const listas = pedido.direccion;
  const vacia = Array.from({ length: BYTES_DE_LA_TABLA }, (_, i) =>
    i < 2 * LISTAS && i % 2 === 0 ? HUECOS_POR_LISTA : 0,
  );
  return {
    ...pedido,
    monton: { ...escribir(pedido.monton, listas, vacia, 'glibc'), listas },
    hechos: [{ clase: 'crea-las-listas' }],
  };
}

/** Busca el bloque en todas las listas, siguiendo los enlaces. `null` si no está en ninguna. */
function buscarEnLasListas(monton: Monton, listas: number, direccion: number): Fin | null {
  for (let lista = 0; lista < LISTAS; lista++) {
    let valor = leerPalabra(monton, enLaTabla(listas, lista));
    for (let vistos = 0; valor !== 0n; vistos++) {
      if (vistos >= HUECOS_POR_LISTA) {
        return { clase: 'aborta', mensaje: 'free(): too many chunks detected in tcache' };
      }
      if (!estaAlineada(valor)) {
        return { clase: 'aborta', mensaje: 'free(): unaligned chunk detected in tcache 2' };
      }
      const bloque = dentroDelMonton(monton, valor);
      if (bloque === direccion) {
        return { clase: 'aborta', mensaje: 'free(): double free detected in tcache 2' };
      }
      if (bloque === null) return VIOLACION;
      valor = mezclar(monton, bloque, leerPalabra(monton, bloque));
    }
  }
  return null;
}

export function liberar(monton: Monton, direccion: number | null): Resultado {
  if (direccion === null) return { monton, direccion: null, fin: null, hechos: [] };
  if (direccion % ALINEACION !== 0) return abortar(monton, 'free(): invalid pointer', []);

  const tamano = leerPalabra(monton, direccion - PALABRA) & ~MARCAS;
  if (tamano > MAYOR_DE_LISTA) return liberarGrande(monton, direccion, tamano);
  return liberarPequeno(monton, direccion, Number(tamano));
}

function liberarPequeno(monton: Monton, direccion: number, tamano: number): Resultado {
  if (leerPalabra(monton, direccion + PALABRA) === monton.entorno.clave) {
    const encontrado = monton.listas === null ? null : buscarEnLasListas(monton, monton.listas, direccion);
    if (encontrado !== null) return parar(monton, encontrado, []);
    return liberar(escribirPalabra(monton, direccion + PALABRA, 0n), direccion);
  }
  if (monton.listas === null) {
    const conListas = crearListas(monton);
    if (conListas.fin !== null) return conListas;
    const liberado = liberar(conListas.monton, direccion);
    return { ...liberado, hechos: [...conListas.hechos, ...liberado.hechos] };
  }
  if (tamano < BLOQUE_MINIMO || huecosLibres(monton, monton.listas, listaDe(tamano)) === 0) {
    return liberarGrande(monton, direccion, BigInt(tamano));
  }
  const principio = enLaTabla(monton.listas, listaDe(tamano));
  const primero = leerPalabra(monton, principio);
  const marcado = escribirPalabra(monton, direccion + PALABRA, monton.entorno.clave);
  const enlazado = escribirPalabra(marcado, direccion, mezclar(monton, direccion, primero));
  const alPrincipio = escribirPalabra(enlazado, principio, BigInt(monton.entorno.base + direccion));
  return {
    monton: contarHueco(alPrincipio, monton.listas, tamano, -1),
    direccion: null,
    fin: null,
    hechos: [{ clase: 'guarda-en-la-lista', tamano: tamanoDeLista(listaDe(tamano)) }],
  };
}

/** Lo que no cabe en las listas. Aquí están casi todas las comprobaciones de glibc. */
function liberarGrande(monton: Monton, direccion: number, tamano: bigint): Resultado {
  const bloque = direccion - CABECERA;
  const real = BigInt(monton.entorno.base + bloque);
  const deMas = (tamano - BigInt(BLOQUE_MINIMO) + ESPACIO) % ESPACIO;
  if (real + deMas >= ESPACIO) return abortar(monton, 'free(): invalid size', []);

  const cabecera = leerPalabra(monton, direccion - PALABRA);
  if ((cabecera & DE_OTRA_ARENA) !== 0n) return parar(monton, VIOLACION, []);
  if ((cabecera & PEDIDO_CON_MMAP) !== 0n) return entregarAlSistema(monton, direccion, tamano);

  const cima = monton.cima ?? 0;
  if (bloque === cima) return abortar(monton, 'double free or corruption (top)', []);
  const siguiente = BigInt(bloque) + tamano;
  const tamanoDeLaCima = leerPalabra(monton, cima + PALABRA) & ~MARCAS;
  if (siguiente >= BigInt(cima) + tamanoDeLaCima) {
    return abortar(monton, 'double free or corruption (out)', []);
  }
  const cabeceraSiguiente = leerPalabra(monton, Number(siguiente) + PALABRA);
  if ((cabeceraSiguiente & ANTERIOR_OCUPADO) === 0n) {
    return abortar(monton, 'double free or corruption (!prev)', []);
  }
  if (cabeceraSiguiente <= BigInt(CABECERA) || (cabeceraSiguiente & ~MARCAS) >= BigInt(monton.delSistema)) {
    return abortar(monton, 'free(): invalid next size (normal)', []);
  }
  return parar(monton, { clase: 'fuera-del-modelo', motivo: 'habría que fusionar bloques' }, []);
}

/** Un bloque con la marca de `mmap` se entrega entero al sistema, si su dirección lo permite. */
function entregarAlSistema(monton: Monton, direccion: number, tamano: bigint): Resultado {
  const real = BigInt(monton.entorno.base + direccion - CABECERA);
  const desplazado = leerPalabra(monton, direccion - CABECERA) & ~1n;
  const pagina = BigInt(PAGINA);
  const principio = (real - desplazado + ESPACIO) % ESPACIO;
  const total = (desplazado + tamano + BigInt(CABECERA)) % ESPACIO;
  const enLaPagina = BigInt(monton.entorno.base + direccion) % pagina;
  const esPotenciaDeDos = (enLaPagina & (enLaPagina - 1n)) === 0n;
  if ((principio | total) % pagina !== 0n || !esPotenciaDeDos) {
    return abortar(monton, 'munmap_chunk(): invalid pointer', []);
  }
  return parar(monton, { clase: 'fuera-del-modelo', motivo: 'habría que llamar a munmap' }, []);
}
