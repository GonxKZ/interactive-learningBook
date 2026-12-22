/**
 * Lo que pasa en el chip con un programa ya enlazado: qué queda grabado, qué lee el procesador al salir del
 * reinicio y qué se encuentra `main` en las variables.
 *
 * El arranque es siempre el del capítulo: copia de `datos_en_flash` a [`datos_inicio`, `datos_fin`), pone a cero
 * [`ceros_inicio`, `ceros_fin`) y llama a `main`. Un byte que nadie ha escrito vale `null`: es ruido.
 */
import type { Enlace, EntradaColocada, SeccionColocada } from './enlace.ts';

export type Byte = number | null;

/** Lo que hay soldado en la placa, diga lo que diga el guion. */
export const FLASH = { desde: 0x08000000, cuantos: 128 * 1024 } as const;
export const SRAM = { desde: 0x20000000, cuantos: 8 * 1024 } as const;
const PALABRA = 4;

const cae = ({ desde, cuantos }: typeof FLASH | typeof SRAM, direccion: number): boolean =>
  direccion >= desde && direccion < desde + cuantos;
export const enFlash = (direccion: number): boolean => cae(FLASH, direccion);
export const enSram = (direccion: number): boolean => cae(SRAM, direccion);

export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}
/** Lo que ha escrito el arranque en la SRAM. */
export interface Escrito {
  readonly copia: (Tramo & { readonly origen: number }) | null;
  readonly ceros: Tramo | null;
}

export type Fallo =
  | { readonly clase: 'sin-tabla'; readonly hay: string | null }
  | { readonly clase: 'sin-instrucciones'; readonly seccion: string }
  | { readonly clase: 'copia' | 'ceros' | 'pila'; readonly direccion: number };

export const simboloDe = ({ simbolos }: Enlace, buscado: string): number | null =>
  simbolos.find(({ nombre }) => nombre === buscado)?.valor ?? null;

/** Una sección se graba si tiene bytes y se carga en la flash. Lo que se cargue en la SRAM se pierde al apagar. */
export const seGraba = ({ conBytes, tamano, lma }: SeccionColocada): boolean =>
  conBytes && tamano > 0 && enFlash(lma);

export interface Grabado {
  readonly seccion: SeccionColocada;
  /** La entrada a la que pertenece el byte, o `null` si es relleno. */
  readonly entrada: EntradaColocada | null;
  readonly sitio: number;
}

/** De quién es el byte de la flash que hay en `direccion`. */
export function grabadoEn({ secciones }: Enlace, direccion: number): Grabado | null {
  const seccion = secciones.find(
    (una) => seGraba(una) && direccion >= una.lma && direccion < una.lma + una.tamano,
  );
  if (seccion === undefined) return null;
  const vma = direccion - seccion.lma + seccion.vma;
  const entrada =
    seccion.entradas.find((una) => vma >= una.vma && vma < una.vma + una.entrada.tamano) ?? null;
  return { seccion, entrada, sitio: vma - (entrada?.vma ?? seccion.vma) };
}

const esDeInstrucciones = ({ entradas }: SeccionColocada): boolean =>
  entradas.some(({ entrada }) => entrada.nombre.startsWith('.text'));

/**
 * El byte que hay en la flash, si se sabe. De las instrucciones y de lo que no se ha grabado no se dice nada. El
 * hueco que deja una alineación entre datos se rellena con ceros.
 */
function byteDeFlash(enlace: Enlace, direccion: number): Byte {
  const grabado = grabadoEn(enlace, direccion);
  if (grabado === null) return null;
  if (grabado.entrada === null) return esDeInstrucciones(grabado.seccion) ? null : 0;
  const { entrada } = grabado.entrada;
  // Una sección sin bytes metida dentro de otra que sí los tiene llega al ejecutable llena de ceros.
  if (!entrada.conBytes) return 0;
  const palabra = entrada.palabras?.[Math.floor(grabado.sitio / PALABRA)];
  return palabra === undefined ? null : (palabra >>> (8 * (grabado.sitio % PALABRA))) & 0xff;
}

/** El byte que ve el programa en una dirección después de lo que haya escrito el arranque. */
export function byteEn(enlace: Enlace, { copia, ceros }: Escrito, direccion: number): Byte {
  if (enFlash(direccion)) return byteDeFlash(enlace, direccion);
  if (ceros !== null && direccion >= ceros.desde && direccion < ceros.hasta) return 0;
  if (copia === null || direccion < copia.desde || direccion >= copia.hasta) return null;
  const origen = copia.origen + (direccion - copia.desde);
  return enFlash(origen) ? byteDeFlash(enlace, origen) : null;
}

/** Los cuatro bytes de una dirección, como un `int`. */
export function enteroEn(enlace: Enlace, escrito: Escrito, direccion: number): number | null {
  let entero = 0;
  for (let i = PALABRA - 1; i >= 0; i -= 1) {
    const byte = byteEn(enlace, escrito, direccion + i);
    if (byte === null) return null;
    entero = (entero << 8) | byte;
  }
  return entero;
}

/** Lo primero que hace el procesador: leer dos palabras. */
export function leerTabla(enlace: Enlace): Fallo | { readonly pila: number; readonly entra: number } {
  const primera = grabadoEn(enlace, FLASH.desde);
  if (primera?.entrada?.entrada.nombre !== '.vectores' || primera.sitio !== 0) {
    return { clase: 'sin-tabla', hay: primera?.entrada?.entrada.nombre ?? null };
  }
  const perdida = enlace.secciones.find(
    (seccion) => esDeInstrucciones(seccion) && !(seGraba(seccion) && seccion.lma === seccion.vma),
  );
  if (perdida !== undefined) return { clase: 'sin-instrucciones', seccion: perdida.nombre };
  return { pila: simboloDe(enlace, 'tope_de_la_pila') ?? 0, entra: (simboloDe(enlace, 'arrancar') ?? 0) + 1 };
}

/** Hasta dónde llega un bucle que escribe de cuatro en cuatro bytes. */
const finDelBucle = (desde: number, hasta: number): number =>
  hasta <= desde ? desde : desde + Math.ceil((hasta - desde) / PALABRA) * PALABRA;

/** La primera dirección en la que el chip no deja escribir, o `null`. */
function dondeFalla({ desde, hasta }: Tramo): number | null {
  if (hasta <= desde) return null;
  if (!enSram(desde)) return desde;
  const fin = SRAM.desde + SRAM.cuantos;
  return hasta > fin ? fin - ((fin - desde) % PALABRA) : null;
}

/** El primer bucle del arranque. */
export function copiar(enlace: Enlace): Fallo | NonNullable<Escrito['copia']> {
  const desde = simboloDe(enlace, 'datos_inicio') ?? 0;
  const hasta = finDelBucle(desde, simboloDe(enlace, 'datos_fin') ?? 0);
  const direccion = dondeFalla({ desde, hasta });
  if (direccion !== null) return { clase: 'copia', direccion };
  return { desde, hasta, origen: simboloDe(enlace, 'datos_en_flash') ?? 0 };
}

/** El segundo. */
export function borrar(enlace: Enlace): Fallo | Tramo {
  const desde = simboloDe(enlace, 'ceros_inicio') ?? 0;
  const hasta = finDelBucle(desde, simboloDe(enlace, 'ceros_fin') ?? 0);
  const direccion = dondeFalla({ desde, hasta });
  return direccion === null ? { desde, hasta } : { clase: 'ceros', direccion };
}

export interface Particula {
  readonly x: number | null;
  readonly v: number | null;
}
export interface Variables {
  readonly caja: readonly Particula[];
  readonly pasos: number | null;
}
export interface Final {
  /** La caja al acabar, si se sabe con qué ha empezado. */
  readonly caja: readonly Particula[];
  readonly pasos: number | null;
  readonly huella: number | null;
}

const PARTICULAS = [0, 1, 2, 3];

/** Lo que se encuentra `main`. */
export function variables(enlace: Enlace, escrito: Escrito): Variables {
  const leer = (nombre: string, sitio: number): number | null => {
    const direccion = simboloDe(enlace, nombre);
    return direccion === null ? null : enteroEn(enlace, escrito, direccion + sitio);
  };
  return {
    caja: PARTICULAS.map((i) => ({ x: leer('caja', 8 * i), v: leer('caja', 8 * i + 4) })),
    pasos: leer('pasos', 0),
  };
}

function mover(x: number, v: number): readonly [x: number, v: number] {
  const nueva = (x + v) | 0;
  return nueva < 0 || nueva > 9 ? [(x - v) | 0, -v | 0] : [nueva, v];
}

/** Con un `pasos` más negativo que este, `main` no acaba en un rato razonable. */
const PACIENCIA = 100_000;

/** Lo que hace `main`: los pasos que falten hasta `cuantos` y la huella. Con ruido no se puede saber. */
export function correr({ caja, pasos }: Variables, cuantos: number): Final {
  if (pasos === null || pasos < -PACIENCIA) {
    const nadie = caja.map((): Particula => ({ x: null, v: null }));
    return { caja: nadie, pasos: null, huella: null };
  }
  const final = caja.map(({ x, v }): Particula => {
    if (x === null || v === null) return { x: null, v: null };
    let [donde, sentido]: readonly [number, number] = [x, v];
    for (let i = pasos; i < cuantos; i += 1) [donde, sentido] = mover(donde, sentido);
    return { x: donde, v: sentido };
  });
  const huella = final.reduce<number | null>(
    (suma, { x }) => (suma === null || x === null ? null : (Math.imul(suma, 31) + x) >>> 0),
    0,
  );
  return { caja: final, pasos: Math.max(pasos, cuantos), huella };
}

/**
 * La primera función que guarda algo en la pila es `paso`, y son dos registros. Si ahí no hay memoria, no pasa de
 * esa instrucción.
 */
export function pilaSinMemoria(enlace: Enlace): Fallo | null {
  const tope = simboloDe(enlace, 'tope_de_la_pila') ?? 0;
  const direccion = [tope - 2 * PALABRA, tope - PALABRA].find((una) => !enSram(una));
  return direccion === undefined ? null : { clase: 'pila', direccion };
}
