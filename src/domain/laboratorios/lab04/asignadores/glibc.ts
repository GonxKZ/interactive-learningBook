/**
 * El `malloc` de glibc 2.43 en x86-64 con un solo hilo, sin ajustes: qué trozo entrega, qué hace con el
 * que recibe y cuándo le pide memoria al sistema operativo o se la devuelve.
 *
 * Sigue el código de `malloc/malloc.c` de esa versión paso a paso, y `pruebas/lab04/asignadores` lo
 * compara con el de verdad, operación por operación. Las posiciones son bytes desde donde empieza el
 * montón. Como en glibc, un trozo empieza 8 bytes antes que su cabecera: ahí el trozo de delante guarda
 * los últimos bytes de sus datos o, si está libre, su tamaño.
 */
import { redondear } from './terreno.ts';
import type { Hecho, IdDeBloque, Movimiento, Peticion, Trozo } from './terreno.ts';

export const PAGINA = 4096;
const KIB = 1024;
/** Lo mínimo que mide un trozo: cabecera, dos enlaces y el tamaño repetido al final. */
const TROZO_MINIMO = 32;
const CABECERA = 8;
/** A partir de este tamaño los huecos van a listas que reúnen varios tamaños. */
const PRIMER_GRANDE = 1024;
/** El mayor trozo que se guarda en la caché del hilo, y cuántos de cada tamaño. */
const MAYOR_EN_CACHE = 1040;
export const POR_TAMANO_EN_CACHE = 16;
/** La propia caché del hilo se pide como un bloque más: 76 contadores de 2 bytes y 76 punteros. */
const BYTES_DE_LA_CACHE = 760;
/** Lo que se pide de más al sistema cada vez que crece el montón. */
const HOLGURA = 128 * KIB;
/** Con menos de esto recién liberado, `free` no se plantea encoger el montón. */
const MINIMO_PARA_RECORTAR = 64 * KIB;
const MAYOR_UMBRAL = 32 * KIB * KIB;

/** «en-mano»: ya no está en ninguna lista y todavía no es de nadie. */
type Uso = 'bloque' | 'cache' | 'hueco' | 'en-mano' | 'propio';

interface TrozoDeGlibc {
  readonly desde: number;
  readonly bytes: number;
  readonly uso: Uso;
  readonly id: IdDeBloque;
  readonly pedidos: number;
}

/** Un bloque grande con su propia zona de memoria, fuera del montón. */
export interface Proyeccion {
  readonly id: IdDeBloque;
  readonly pedidos: number;
  /** Lo que ocupa, en páginas enteras. */
  readonly bytes: number;
}

interface Paginas {
  readonly desde: number;
  readonly hasta: number;
}

export interface EstadoDeGlibc {
  readonly clase: 'glibc';
  /** Los trozos del montón hasta la cima, en orden de dirección. */
  readonly trozos: readonly TrozoDeGlibc[];
  /** Lo que queda libre al final del montón. Con 0 bytes, el montón todavía no existe. */
  readonly cima: { readonly desde: number; readonly bytes: number };
  /** La caché del hilo: por cada tamaño, los trozos guardados; el primero es el próximo que sale. */
  readonly cache: readonly { readonly bytes: number; readonly guardados: readonly number[] }[];
  /** Pide su propio bloque la primera vez que hace falta; mientras lo pide, todavía no guarda nada. */
  readonly estadoDeCache: 'sin-pedir' | 'pidiendo' | 'lista';
  /** Huecos que aún no están en su lista, del más nuevo al más viejo. */
  readonly sinOrdenar: readonly number[];
  readonly listas: readonly { readonly numero: number; readonly huecos: readonly number[] }[];
  /** Dónde quedó el resto de la última vez que se partió un hueco para una petición pequeña. */
  readonly ultimoResto: number | null;
  readonly proyecciones: readonly Proyeccion[];
  /** A partir de este tamaño, un bloque nuevo va fuera del montón si no cabe en lo que ya hay. */
  readonly umbralDeMmap: number;
  /** Con la cima por encima de esto, `free` devuelve páginas. */
  readonly umbralDeRecorte: number;
  /** Páginas del montón que ocupan memoria física: las que alguien ha escrito. */
  readonly residentes: readonly Paginas[];
  readonly llamadas: {
    readonly brk: number;
    readonly mmap: number;
    readonly munmap: number;
    readonly mremap: number;
    readonly madvise: number;
  };
}

export const crearGlibc = (): EstadoDeGlibc => ({
  clase: 'glibc',
  trozos: [],
  cima: { desde: 0, bytes: 0 },
  cache: [],
  estadoDeCache: 'sin-pedir',
  sinOrdenar: [],
  listas: [],
  ultimoResto: null,
  proyecciones: [],
  umbralDeMmap: 128 * KIB,
  umbralDeRecorte: 128 * KIB,
  residentes: [],
  llamadas: { brk: 0, mmap: 0, munmap: 0, mremap: 0, madvise: 0 },
});

/** Lo que mide el trozo con el que se atiende una petición (`request2size`). */
export const trozoDe = (bytes: number): number => Math.max(TROZO_MINIMO, redondear(bytes + CABECERA, 16));

/** En qué lista se guarda un hueco de ese tamaño (`bin_index` en 64 bits). */
export function numeroDeLista(bytes: number): number {
  if (bytes < PRIMER_GRANDE) return bytes / 16;
  if (Math.floor(bytes / 64) <= 48) return 48 + Math.floor(bytes / 64);
  if (Math.floor(bytes / 512) <= 20) return 91 + Math.floor(bytes / 512);
  if (Math.floor(bytes / 4096) <= 10) return 110 + Math.floor(bytes / 4096);
  if (Math.floor(bytes / 32_768) <= 4) return 119 + Math.floor(bytes / 32_768);
  if (Math.floor(bytes / 262_144) <= 2) return 124 + Math.floor(bytes / 262_144);
  return 126;
}

const bajar = (valor: number, multiplo: number): number => Math.floor(valor / multiplo) * multiplo;

/** Añade las páginas en las que cae `[desde, hasta)`. */
function tocar(paginas: readonly Paginas[], desde: number, hasta: number): readonly Paginas[] {
  let nueva = { desde: bajar(desde, PAGINA), hasta: redondear(hasta, PAGINA) };
  const lejos: Paginas[] = [];
  for (const una of paginas) {
    if (una.hasta < nueva.desde || una.desde > nueva.hasta) lejos.push(una);
    else {
      nueva = { desde: Math.min(una.desde, nueva.desde), hasta: Math.max(una.hasta, nueva.hasta) };
    }
  }
  return [...lejos, nueva].toSorted((a, b) => a.desde - b.desde);
}

const quitarPaginas = (paginas: readonly Paginas[], desde: number, hasta: number): readonly Paginas[] =>
  paginas
    .flatMap((una) => [
      { desde: una.desde, hasta: Math.min(una.hasta, desde) },
      { desde: Math.max(una.desde, hasta), hasta: una.hasta },
    ])
    .filter((una) => una.desde < una.hasta);

/** La operación en marcha: parte del estado de antes y apunta cada movimiento con el estado que deja. */
class Operacion {
  private readonly movimientos: Movimiento<EstadoDeGlibc>[] = [];
  estado: EstadoDeGlibc;

  constructor(estado: EstadoDeGlibc) {
    this.estado = estado;
  }

  cambiar(cambio: Partial<EstadoDeGlibc>): void {
    this.estado = { ...this.estado, ...cambio };
  }

  /** Apunta un movimiento. Las posiciones se cuentan desde la cabecera, que es lo que se ve. */
  contar(hecho: Hecho): void {
    this.movimientos.push({
      estado: this.estado,
      hecho: 'desde' in hecho ? { ...hecho, desde: hecho.desde + CABECERA } : hecho,
    });
  }

  /** Todos los movimientos. Lo que se haya anotado después del último le toca a él. */
  terminar(): readonly Movimiento<EstadoDeGlibc>[] {
    return this.movimientos.map((uno, indice) =>
      indice === this.movimientos.length - 1 ? { ...uno, estado: this.estado } : uno,
    );
  }

  llamar(cual: keyof EstadoDeGlibc['llamadas']): void {
    const { llamadas } = this.estado;
    this.cambiar({ llamadas: { ...llamadas, [cual]: llamadas[cual] + 1 } });
  }

  tocar(desde: number, bytes: number): void {
    this.cambiar({ residentes: tocar(this.estado.residentes, desde, desde + bytes) });
  }

  trozoEn(desde: number): TrozoDeGlibc | undefined {
    return this.estado.trozos.find((trozo) => trozo.desde === desde);
  }

  tamanoEn(desde: number): number {
    return this.trozoEn(desde)?.bytes ?? 0;
  }

  /** Sustituye los trozos que caen en `[desde, hasta)` por otros. */
  poner(desde: number, hasta: number, nuevos: readonly TrozoDeGlibc[]): void {
    const { trozos } = this.estado;
    this.cambiar({
      trozos: [
        ...trozos.filter((trozo) => trozo.desde < desde),
        ...nuevos,
        ...trozos.filter((trozo) => trozo.desde >= hasta),
      ],
    });
  }

  usar(
    desde: number,
    bytes: number,
    para: { readonly id: IdDeBloque; readonly pedidos: number; readonly uso: Uso },
  ): void {
    this.poner(desde, desde + bytes, [{ desde, bytes, ...para }]);
  }

  /** Saca un hueco de la lista en la que esté. */
  sacar(desde: number): void {
    const sin = (lista: readonly number[]): readonly number[] => lista.filter((uno) => uno !== desde);
    this.cambiar({
      sinOrdenar: sin(this.estado.sinOrdenar),
      listas: this.estado.listas
        .map(({ numero, huecos }) => ({ numero, huecos: sin(huecos) }))
        .filter(({ huecos }) => huecos.length > 0),
    });
  }

  lista(numero: number): readonly number[] {
    return this.estado.listas.find((una) => una.numero === numero)?.huecos ?? [];
  }

  /** Guarda un hueco en su lista. Las de tamaños grandes van de mayor a menor. */
  ordenar(desde: number): void {
    const bytes = this.tamanoEn(desde);
    const numero = numeroDeLista(bytes);
    const huecos = this.lista(numero);
    const sitio = ((): number => {
      if (bytes < PRIMER_GRANDE) return 0;
      const primero = huecos.findIndex((otro) => this.tamanoEn(otro) <= bytes);
      if (primero < 0) return huecos.length;
      // Entre iguales, el nuevo se pone el segundo.
      return this.tamanoEn(huecos[primero] ?? -1) === bytes ? primero + 1 : primero;
    })();
    this.cambiar({
      listas: [
        ...this.estado.listas.filter((una) => una.numero !== numero),
        { numero, huecos: huecos.toSpliced(sitio, 0, desde) },
      ].toSorted((a, b) => a.numero - b.numero),
    });
  }

  enCache(bytes: number): readonly number[] {
    return this.estado.cache.find((una) => una.bytes === bytes)?.guardados ?? [];
  }

  guardarEnCache(bytes: number, guardados: readonly number[]): void {
    this.cambiar({
      cache: [
        ...this.estado.cache.filter((una) => una.bytes !== bytes),
        ...(guardados.length > 0 ? [{ bytes, guardados }] : []),
      ].toSorted((a, b) => a.bytes - b.bytes),
    });
  }

  /** Pone un trozo suelto en la caché del hilo. */
  meterEnCache(desde: number, bytes: number): void {
    this.usar(desde, bytes, { id: '', pedidos: 0, uso: 'cache' });
    this.guardarEnCache(bytes, [desde, ...this.enCache(bytes)]);
    this.tocar(desde + 16, 16);
  }

  sacarDeCache(bytes: number): number | undefined {
    const [desde, ...resto] = this.enCache(bytes);
    if (desde !== undefined) this.guardarEnCache(bytes, resto);
    return desde;
  }

  hayHuecoEnCache(bytes: number): boolean {
    return this.estado.estadoDeCache === 'lista' && this.enCache(bytes).length < POR_TAMANO_EN_CACHE;
  }

  /** Reserva el bloque en el que la caché del hilo lleva sus cuentas. */
  prepararCache(pedidos: number): void {
    if (this.estado.estadoDeCache !== 'sin-pedir') return;
    this.cambiar({ estadoDeCache: 'pidiendo' });
    this.contar({ tipo: 'prepara-cache', bytes: BYTES_DE_LA_CACHE });
    const desde = this.buscar(trozoDe(pedidos));
    if (desde === null) return;
    const bytes = this.tamanoEn(desde);
    this.usar(desde, bytes, { id: '', pedidos: BYTES_DE_LA_CACHE, uso: 'propio' });
    this.tocar(desde + 16, BYTES_DE_LA_CACHE);
    this.cambiar({ estadoDeCache: 'lista' });
  }

  /** Parte un hueco ya sacado de su lista. El resto va a la lista de los que están sin ordenar. */
  partir(desde: number, necesita: number): boolean {
    const bytes = this.tamanoEn(desde);
    const resto = bytes - necesita;
    if (resto < TROZO_MINIMO) return false;
    const hueco = { id: '', pedidos: 0, uso: 'hueco' } as const;
    this.poner(desde, desde + bytes, [
      { desde, bytes: necesita, ...hueco },
      { desde: desde + necesita, bytes: resto, ...hueco },
    ]);
    this.cambiar({ sinOrdenar: [desde + necesita, ...this.estado.sinOrdenar] });
    this.tocar(desde + necesita, resto < PRIMER_GRANDE ? 32 : 48);
    this.contar({ tipo: 'parte', desde, bytes: necesita, resto, en: 'justo' });
    return true;
  }

  /** `_int_malloc`: busca un trozo de `necesita` bytes. Devuelve dónde empieza, o `null` si va aparte. */
  buscar(necesita: number): number | null {
    const pequeno = necesita < PRIMER_GRANDE;
    if (pequeno) {
      const exacto = this.lista(necesita / 16).at(-1);
      if (exacto !== undefined) {
        this.sacar(exacto);
        this.contar({ tipo: 'mira', desde: exacto, bytes: necesita, necesita, veredicto: 'sirve' });
        this.poner(exacto, exacto + necesita, [
          { desde: exacto, bytes: necesita, id: '', pedidos: 0, uso: 'en-mano' },
        ]);
        this.prepararCache(trozoDe(BYTES_DE_LA_CACHE));
        this.llevarALaCache(necesita);
        return exacto;
      }
    }
    const deSinOrdenar = this.repasarSinOrdenar(necesita, pequeno);
    if (deSinOrdenar !== undefined) return deSinOrdenar;
    return this.elegirDeLasListas(necesita, pequeno) ?? this.sacarDeLaCima(necesita);
  }

  /** De paso, se lleva a la caché del hilo los demás huecos del mismo tamaño. */
  llevarALaCache(bytes: number): void {
    let otro = this.lista(bytes / 16).at(-1);
    while (otro !== undefined && this.hayHuecoEnCache(bytes)) {
      this.sacar(otro);
      this.meterEnCache(otro, bytes);
      this.contar({ tipo: 'a-la-cache', desde: otro, bytes, porque: 'de-paso' });
      otro = this.lista(bytes / 16).at(-1);
    }
  }

  repasarSinOrdenar(necesita: number, pequeno: boolean): number | undefined {
    let guardado = false;
    for (;;) {
      const victima = this.estado.sinOrdenar.at(-1);
      if (victima === undefined) break;
      const bytes = this.tamanoEn(victima);
      const sola = this.estado.sinOrdenar.length === 1;
      if (pequeno && sola && victima === this.estado.ultimoResto && bytes > necesita + TROZO_MINIMO) {
        this.contar({ tipo: 'mira', desde: victima, bytes, necesita, veredicto: 'sirve' });
        this.sacar(victima);
        this.partir(victima, necesita);
        this.cambiar({ ultimoResto: victima + necesita });
        return victima;
      }
      this.sacar(victima);
      if (bytes === necesita) {
        this.contar({ tipo: 'mira', desde: victima, bytes, necesita, veredicto: 'sirve' });
        this.usar(victima, bytes, { id: '', pedidos: 0, uso: 'en-mano' });
        this.prepararCache(trozoDe(BYTES_DE_LA_CACHE));
        if (necesita <= MAYOR_EN_CACHE && this.hayHuecoEnCache(necesita)) {
          this.meterEnCache(victima, bytes);
          guardado = true;
          continue;
        }
        return victima;
      }
      this.ordenar(victima);
      this.contar({ tipo: 'clasifica', desde: victima, bytes, lista: numeroDeLista(bytes) });
    }
    return guardado ? this.sacarDeCache(necesita) : undefined;
  }

  elegirDeLasListas(necesita: number, pequeno: boolean): number | undefined {
    const suya = numeroDeLista(necesita);
    const elegido = ((): number | undefined => {
      if (!pequeno) {
        const huecos = this.lista(suya);
        const justo = huecos.map((uno) => this.tamanoEn(uno)).filter((bytes) => bytes >= necesita);
        const menor = justo.at(-1);
        if (menor !== undefined) {
          const primero = justo.indexOf(menor);
          // Si hay varios iguales, sale el segundo, para no tocar los enlaces entre tamaños.
          return huecos[primero + 1 < justo.length ? primero + 1 : primero];
        }
      }
      return this.estado.listas.find(({ numero }) => numero > suya)?.huecos.at(-1);
    })();
    if (elegido === undefined) return undefined;
    const bytes = this.tamanoEn(elegido);
    this.contar({ tipo: 'mira', desde: elegido, bytes, necesita, veredicto: 'sirve' });
    this.sacar(elegido);
    if (this.partir(elegido, necesita) && pequeno) {
      this.cambiar({ ultimoResto: elegido + necesita });
    }
    return elegido;
  }

  sacarDeLaCima(necesita: number): number | null {
    if (this.estado.cima.bytes < necesita + TROZO_MINIMO) {
      if (necesita >= this.estado.umbralDeMmap) return null;
      this.crecer(necesita);
    }
    const { desde, bytes } = this.estado.cima;
    this.cambiar({
      cima: { desde: desde + necesita, bytes: bytes - necesita },
      trozos: [...this.estado.trozos, { desde, bytes: necesita, id: '', pedidos: 0, uso: 'en-mano' }],
    });
    this.tocar(desde + 8, 8);
    this.tocar(desde + necesita + 8, 8);
    this.contar({
      tipo: 'corta-la-cima',
      desde,
      bytes: necesita,
      resto: bytes - necesita - CABECERA,
    });
    return desde;
  }

  /** Pide páginas al sistema con `brk`: lo que falta y otros 128 KiB. La primera vez pregunta antes dónde está el final. */
  crecer(necesita: number): void {
    const { desde, bytes } = this.estado.cima;
    if (desde + bytes === 0) this.llamar('brk');
    const mas = redondear(necesita + HOLGURA + TROZO_MINIMO - bytes, PAGINA);
    this.cambiar({ cima: { desde, bytes: bytes + mas } });
    this.llamar('brk');
    this.contar({ tipo: 'crece', bytes: mas, monton: desde + bytes + mas });
  }

  /** `_int_free_merge_chunk`: junta el trozo con sus vecinos libres y lo pone en su lista. */
  soltar(desde: number): void {
    const trozo = this.trozoEn(desde);
    if (trozo === undefined) return;
    let { bytes } = trozo;
    let principio = desde;
    this.usar(desde, bytes, { id: '', pedidos: 0, uso: 'hueco' });
    const anterior = this.estado.trozos.find((otro) => otro.desde + otro.bytes === desde);
    if (anterior?.uso === 'hueco') {
      this.sacar(anterior.desde);
      principio = anterior.desde;
      bytes += anterior.bytes;
      this.usar(principio, bytes, { id: '', pedidos: 0, uso: 'hueco' });
      this.contar({ tipo: 'funde', lado: 'delante', desde: principio, bytes });
    }
    const fin = principio + bytes;
    if (fin === this.estado.cima.desde) {
      bytes += this.estado.cima.bytes;
      this.poner(principio, fin, []);
      this.cambiar({ cima: { desde: principio, bytes } });
      this.contar({ tipo: 'funde-con-la-cima', desde: principio, bytes: bytes - CABECERA });
      this.tocar(principio + 8, 8);
    } else {
      const siguiente = this.trozoEn(fin);
      if (siguiente?.uso === 'hueco') {
        this.sacar(siguiente.desde);
        bytes += siguiente.bytes;
        this.usar(principio, bytes, { id: '', pedidos: 0, uso: 'hueco' });
        this.contar({ tipo: 'funde', lado: 'detras', desde: principio, bytes });
      }
      const pequeno = bytes < PRIMER_GRANDE;
      if (pequeno) this.ordenar(principio);
      else this.cambiar({ sinOrdenar: [principio, ...this.estado.sinOrdenar] });
      this.tocar(principio + 8, pequeno ? 24 : 40);
      this.contar({
        tipo: 'a-una-lista',
        desde: principio,
        bytes,
        lista: pequeno ? numeroDeLista(bytes) : null,
      });
    }
    if (bytes >= MINIMO_PARA_RECORTAR && this.estado.cima.bytes >= this.estado.umbralDeRecorte) {
      this.recortarCima(HOLGURA, 'umbral');
    }
  }

  /** `systrim`: baja el final del montón y deja en la cima `holgura` bytes. */
  recortarCima(holgura: number, porque: 'umbral' | 'peticion'): void {
    const { desde, bytes } = this.estado.cima;
    const sobra = bytes - TROZO_MINIMO - 1;
    // Con la cima en su mínimo, `sobra` es −1 y glibc lo compara como si no tuviera signo: en vez de
    // no hacer nada, sigue adelante y la cuenta sale de una página negativa.
    if (bytes === 0 || (sobra >= 0 && sobra <= holgura)) return;
    const menos = bajar(sobra - holgura, PAGINA);
    if (menos === 0) return;
    const monton = desde + bytes - menos;
    this.cambiar({
      cima: { desde, bytes: bytes - menos },
      residentes: quitarPaginas(this.estado.residentes, monton, Infinity),
    });
    this.llamar('brk');
    this.contar(
      menos > 0
        ? { tipo: 'encoge', bytes: menos, monton, porque }
        : { tipo: 'crece-por-error', bytes: -menos, monton },
    );
  }

  entregar(desde: number, { id, bytes: pedidos }: Peticion): void {
    const bytes = this.tamanoEn(desde);
    this.usar(desde, bytes, { id, pedidos, uso: 'bloque' });
    this.tocar(desde + 16, pedidos);
    this.contar({ tipo: 'entrega', id, desde, bytes, cabecera: CABECERA, pedidos });
  }

  proyectar({ id, bytes: pedidos }: Peticion): void {
    const bytes = redondear(trozoDe(pedidos) + 16, PAGINA);
    this.cambiar({ proyecciones: [...this.estado.proyecciones, { id, pedidos, bytes }] });
    this.llamar('mmap');
    this.contar({ tipo: 'proyecta', id, pedidos, bytes, umbral: this.estado.umbralDeMmap });
  }
}

const noLoTiene = (estado: EstadoDeGlibc, id: IdDeBloque): readonly Movimiento<EstadoDeGlibc>[] => [
  { estado, hecho: { tipo: 'no-lo-tiene', id, porque: 'no-existe' } },
];

const bloqueDe = ({ trozos }: EstadoDeGlibc, id: IdDeBloque): TrozoDeGlibc | undefined =>
  trozos.find((trozo) => trozo.uso === 'bloque' && trozo.id === id);

function pedir(estado: EstadoDeGlibc, peticion: Peticion): readonly Movimiento<EstadoDeGlibc>[] {
  const operacion = new Operacion(estado);
  const { id, bytes: pedidos } = peticion;
  const necesita = trozoDe(pedidos);
  operacion.contar({ tipo: 'redondea', id, pedidos, bytes: necesita, porque: 'cabecera' });
  const guardado = operacion.sacarDeCache(necesita);
  if (guardado !== undefined) {
    operacion.usar(guardado, necesita, { id: '', pedidos: 0, uso: 'en-mano' });
    operacion.contar({ tipo: 'de-la-cache', desde: guardado, bytes: necesita });
  }
  const desde = guardado ?? operacion.buscar(necesita);
  if (desde === null) operacion.proyectar(peticion);
  else operacion.entregar(desde, peticion);
  return operacion.terminar();
}

function liberar(estado: EstadoDeGlibc, id: IdDeBloque): readonly Movimiento<EstadoDeGlibc>[] {
  const operacion = new Operacion(estado);
  const aparte = estado.proyecciones.find((una) => una.id === id);
  if (aparte !== undefined) {
    const mide = aparte.bytes - 16;
    if (mide > estado.umbralDeMmap - 2 && mide < MAYOR_UMBRAL - 1) {
      operacion.cambiar({ umbralDeMmap: mide, umbralDeRecorte: 2 * mide });
    }
    operacion.cambiar({ proyecciones: estado.proyecciones.filter((una) => una !== aparte) });
    operacion.llamar('munmap');
    operacion.contar({
      tipo: 'quita-proyeccion',
      id,
      bytes: aparte.bytes,
      umbral: operacion.estado.umbralDeMmap,
      sube: operacion.estado.umbralDeMmap > estado.umbralDeMmap,
    });
    return operacion.terminar();
  }
  const bloque = bloqueDe(estado, id);
  if (bloque === undefined) return noLoTiene(estado, id);
  const { desde, bytes } = bloque;
  if (bytes <= MAYOR_EN_CACHE) operacion.prepararCache(BYTES_DE_LA_CACHE);
  if (bytes <= MAYOR_EN_CACHE && operacion.hayHuecoEnCache(bytes)) {
    operacion.meterEnCache(desde, bytes);
    operacion.contar({ tipo: 'a-la-cache', desde, bytes, porque: 'recien-liberado' });
    return operacion.terminar();
  }
  operacion.usar(desde, bytes, { id: '', pedidos: 0, uso: 'hueco' });
  operacion.contar({ tipo: 'suelta', id, desde, bytes });
  operacion.soltar(desde);
  return operacion.terminar();
}

/** `realloc`: cambia el tamaño de un bloque y conserva su contenido, en el mismo sitio si puede. */
function cambiar(
  estado: EstadoDeGlibc,
  { id, bytes: pedidos }: Peticion,
): readonly Movimiento<EstadoDeGlibc>[] {
  const operacion = new Operacion(estado);
  const necesita = trozoDe(pedidos);
  const aparte = estado.proyecciones.find((una) => una.id === id);
  if (aparte !== undefined) {
    const cabe = aparte.bytes - 24;
    const seQueda = pedidos <= cabe && cabe - pedidos < 16;
    const bytes = seQueda ? aparte.bytes : redondear(necesita + 16, PAGINA);
    operacion.cambiar({
      proyecciones: estado.proyecciones.map((una) => (una === aparte ? { id, pedidos, bytes } : una)),
    });
    if (bytes !== aparte.bytes) operacion.llamar('mremap');
    operacion.contar({ tipo: 'remapea', id, antes: aparte.bytes, bytes });
    return operacion.terminar();
  }
  const bloque = bloqueDe(estado, id);
  if (bloque === undefined) return noLoTiene(estado, id);
  const { desde, bytes: antes } = bloque;
  const enSuSitio = (bytes: number, gracias: 'cabia' | 'cima' | 'hueco'): void => {
    operacion.usar(desde, bytes, { id, pedidos, uso: 'bloque' });
    operacion.tocar(desde + 16, pedidos);
    operacion.contar({ tipo: 'en-su-sitio', id, desde, antes, bytes, gracias });
  };
  if (pedidos <= antes - 8 && antes - 8 - pedidos < 16) {
    enSuSitio(antes, 'cabia');
    return operacion.terminar();
  }
  /** El bloque ya mide `bytes`: si le sobra bastante, lo que sobra se libera. */
  const ajustar = (bytes: number, gracias: 'cabia' | 'cima' | 'hueco'): void => {
    const resto = bytes - necesita;
    if (resto < TROZO_MINIMO) {
      enSuSitio(bytes, gracias);
      return;
    }
    enSuSitio(necesita, gracias);
    operacion.poner(desde, desde + bytes, [
      { desde, bytes: necesita, id, pedidos, uso: 'bloque' },
      { desde: desde + necesita, bytes: resto, id: '', pedidos: 0, uso: 'en-mano' },
    ]);
    operacion.soltar(desde + necesita);
  };
  if (antes >= necesita) {
    ajustar(antes, 'cabia');
    return operacion.terminar();
  }
  const { cima } = estado;
  const siguiente = operacion.trozoEn(desde + antes);
  if (desde + antes === cima.desde && antes + cima.bytes >= necesita + TROZO_MINIMO) {
    const mas = necesita - antes;
    operacion.cambiar({ cima: { desde: cima.desde + mas, bytes: cima.bytes - mas } });
    operacion.tocar(cima.desde + mas + 8, 8);
    enSuSitio(necesita, 'cima');
    return operacion.terminar();
  }
  if (siguiente?.uso === 'hueco' && antes + siguiente.bytes >= necesita) {
    operacion.sacar(siguiente.desde);
    operacion.usar(desde, antes + siguiente.bytes, { id, pedidos: bloque.pedidos, uso: 'bloque' });
    ajustar(antes + siguiente.bytes, 'hueco');
    return operacion.terminar();
  }
  const nuevo = operacion.buscar(necesita);
  if (nuevo === null) {
    operacion.usar(desde, antes, { id: '', pedidos: 0, uso: 'en-mano' });
    operacion.proyectar({ id, bytes: pedidos });
  } else if (nuevo === desde + antes) {
    // El trozo nuevo está justo detrás: se juntan los dos y no hay nada que copiar.
    ajustar(antes + operacion.tamanoEn(nuevo), 'cima');
    return operacion.terminar();
  } else {
    operacion.usar(desde, antes, { id: '', pedidos: 0, uso: 'en-mano' });
    operacion.entregar(nuevo, { id, bytes: pedidos });
  }
  operacion.contar({ tipo: 'copia', id, bytes: antes - CABECERA, desde });
  operacion.soltar(desde);
  return operacion.terminar();
}

/** `malloc_trim(0)`: devuelve las páginas enteras de los huecos con `madvise` y recorta la cima. */
export function recortar(estado: EstadoDeGlibc): readonly Movimiento<EstadoDeGlibc>[] {
  const operacion = new Operacion(estado);
  const enListas = estado.listas.flatMap(({ numero, huecos }) =>
    numero >= numeroDeLista(PAGINA) ? huecos : [],
  );
  for (const desde of [...estado.sinOrdenar, ...enListas].toSorted((a, b) => a - b)) {
    const bytes = operacion.tamanoEn(desde);
    const primera = redondear(desde + 48, PAGINA);
    const ultima = bajar(desde + bytes, PAGINA);
    if (ultima <= primera) continue;
    operacion.cambiar({ residentes: quitarPaginas(operacion.estado.residentes, primera, ultima) });
    operacion.llamar('madvise');
    operacion.contar({ tipo: 'olvida-paginas', desde, bytes: ultima - primera });
  }
  operacion.recortarCima(0, 'peticion');
  if (operacion.estado === estado) operacion.contar({ tipo: 'nada-que-devolver' });
  return operacion.terminar();
}

/** Hasta dónde llega el montón. */
export const finDelMonton = ({ cima }: EstadoDeGlibc): number => cima.desde + cima.bytes;

/** Cuánta memoria física ocupa el montón. */
export const bytesResidentes = ({ residentes }: EstadoDeGlibc): number =>
  residentes.reduce((suma, { desde, hasta }) => suma + hasta - desde, 0);

function trozos(estado: EstadoDeGlibc): readonly Trozo[] {
  const { cima } = estado;
  if (cima.bytes === 0) return [];
  return [
    { clase: 'gestion', uso: 'borde', desde: 0, bytes: CABECERA },
    ...estado.trozos.map(({ desde, bytes, uso, id, pedidos }): Trozo => {
      const sitio = { desde: desde + CABECERA, bytes };
      if (uso === 'bloque') return { clase: 'bloque', id, cabecera: CABECERA, pedidos, ...sitio };
      if (uso === 'propio') return { clase: 'gestion', uso: 'cache-del-hilo', ...sitio };
      if (uso === 'en-mano') return { clase: 'hueco', ...sitio };
      return { clase: 'hueco', guardado: uso === 'cache' ? 'cache' : 'lista', ...sitio };
    }),
    { clase: 'hueco', guardado: 'cima', desde: cima.desde + CABECERA, bytes: cima.bytes - CABECERA },
  ];
}

/** Atendería cualquier petición: lo que no cabe en el montón se lo pide al sistema. */
const mayorPeticion = (): number => Infinity;

export const glibc = { pedir, liberar, cambiar, trozos, mayorPeticion, alineacion: (): number => 16 };
