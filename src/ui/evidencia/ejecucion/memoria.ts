/**
 * El índice de un instante: dónde está cada dato, dentro de qué y cómo se nombra.
 *
 * La ejecución guarda la memoria como un árbol (hilos, marcos, datos, partes). El visor pregunta todo el
 * rato al revés: «¿qué es `bloque-2/0.valor`?», «¿quién apunta aquí?». Aquí se contesta.
 */
import type {
  BloqueDinamico,
  DatoEnMemoria,
  HiloDeEjecucion,
  InstanteDeEjecucion,
  MarcoDeLlamada,
  RegionDeMemoria,
} from '#dominio/evidencia/evidencia.ts';

export type Contenedor =
  | { readonly clase: 'marco'; readonly id: string; readonly marco: MarcoDeLlamada; readonly hilo: string }
  /** `numero` es su orden de nacimiento, desde 1: los bloques nunca salen de la lista. */
  | {
      readonly clase: 'bloque';
      readonly id: string;
      readonly bloque: BloqueDinamico;
      readonly numero: number;
    }
  | { readonly clase: 'region'; readonly id: string; readonly region: RegionDeMemoria };

export interface Ficha {
  readonly dato: DatoEnMemoria;
  readonly contenedor: Contenedor;
  /** El dato del que forma parte, o `null` si está suelto en su contenedor. */
  readonly padre: DatoEnMemoria | null;
}

export interface Memoria {
  readonly instante: InstanteDeEjecucion;
  /** Todos los datos, los de dentro incluidos, en el orden en que se leen. */
  readonly fichas: ReadonlyMap<string, Ficha>;
  readonly contenedores: ReadonlyMap<string, Contenedor>;
  /** El marco que se está ejecutando, o `null` si el hilo no tiene ninguno del ejemplo. */
  readonly activo: MarcoDeLlamada | null;
}

const indices = new WeakMap<InstanteDeEjecucion, Memoria>();

/** El hilo que acaba de avanzar. */
export function hiloActivo(instante: InstanteDeEjecucion): HiloDeEjecucion {
  return instante.hilos[0];
}

export function indexar(instante: InstanteDeEjecucion): Memoria {
  const conocido = indices.get(instante);
  if (conocido !== undefined) return conocido;

  const fichas = new Map<string, Ficha>();
  const contenedores = new Map<string, Contenedor>();
  const anotar = (dato: DatoEnMemoria, contenedor: Contenedor, padre: DatoEnMemoria | null): void => {
    fichas.set(dato.id, { dato, contenedor, padre });
    for (const parte of dato.partes) anotar(parte, contenedor, dato);
  };
  const guardar = (contenedor: Contenedor, datos: readonly DatoEnMemoria[]): void => {
    contenedores.set(contenedor.id, contenedor);
    for (const dato of datos) anotar(dato, contenedor, null);
  };
  for (const hilo of instante.hilos) {
    for (const marco of hilo.pila) {
      guardar({ clase: 'marco', id: marco.id, marco, hilo: hilo.id }, marco.datos);
    }
  }
  for (const region of instante.regiones) guardar({ clase: 'region', id: region.id, region }, region.datos);
  for (const [lugar, bloque] of instante.dinamica.entries()) {
    guardar({ clase: 'bloque', id: bloque.id, bloque, numero: lugar + 1 }, bloque.contenido);
  }

  const memoria: Memoria = {
    instante,
    fichas,
    contenedores,
    activo: hiloActivo(instante).pila.at(-1) ?? null,
  };
  indices.set(instante, memoria);
  return memoria;
}

/** Un puntero puede señalar un carácter concreto de un texto: el identificador del texto y `[3]`. */
export interface Destino {
  /** El dato o el contenedor señalado. */
  readonly id: string;
  /** Qué byte, si no es el principio. */
  readonly byte: number;
}

/** Los identificadores son opacos: solo se mira dentro del que no se conoce entero. */
export function destinoDe(memoria: Memoria, apuntaA: string): Destino | null {
  if (memoria.fichas.has(apuntaA) || memoria.contenedores.has(apuntaA)) return { id: apuntaA, byte: 0 };
  const caracter = /^(.+)\[(\d+)\]$/u.exec(apuntaA);
  const texto = caracter?.[1];
  if (texto === undefined || !memoria.fichas.has(texto)) return null;
  return { id: texto, byte: Number(caracter?.[2]) };
}

/** Lo señalado está en un bloque que ya se ha devuelto. */
export function estaLibre(memoria: Memoria, apuntaA: string | null): boolean {
  const destino = apuntaA === null ? null : destinoDe(memoria, apuntaA);
  if (destino === null) return false;
  const contenedor = memoria.fichas.get(destino.id)?.contenedor ?? memoria.contenedores.get(destino.id);
  return contenedor?.clase === 'bloque' && contenedor.bloque.estado === 'liberado';
}

/** El contenido entero de un bloque: señalar uno es señalar el otro. */
export function esRaizDeBloque({ contenedor, padre }: Ficha): boolean {
  return contenedor.clase === 'bloque' && padre === null;
}

/**
 * Lo más grande que empieza en el mismo byte: un array empieza donde su primer elemento, una estructura
 * donde su primer campo y un bloque donde lo que guarda.
 */
function principioDe(memoria: Memoria, apuntaA: string): string {
  const destino = destinoDe(memoria, apuntaA);
  if (destino === null || destino.byte > 0) return apuntaA;
  const ficha = memoria.fichas.get(destino.id);
  if (ficha === undefined) return destino.id;
  const { desplazamiento } = ficha.dato;
  // En Python y en Java no se sabe dónde está nada, y de dos sitios que no se saben no se puede decir que sean el mismo.
  if (desplazamiento !== null && ficha.padre?.desplazamiento === desplazamiento) {
    return principioDe(memoria, ficha.padre.id);
  }
  return esRaizDeBloque(ficha) ? ficha.contenedor.id : ficha.dato.id;
}

export function mismoSitio(memoria: Memoria, uno: string, otro: string): boolean {
  return principioDe(memoria, uno) === principioDe(memoria, otro);
}

/** El nombre de un dato dentro de su contenedor: `numeros[2]`, `cuenta.saldo`, `valor`. */
export function rutaDe(memoria: Memoria, id: string): string {
  const ficha = memoria.fichas.get(id);
  if (ficha === undefined) return id;
  const { dato, padre } = ficha;
  const deBloque = padre === null ? undefined : memoria.fichas.get(padre.id);
  if (padre === null || (deBloque !== undefined && esRaizDeBloque(deBloque))) return dato.nombre;
  const base = rutaDe(memoria, padre.id);
  return dato.nombre.startsWith('[') ? `${base}${dato.nombre}` : `${base}.${dato.nombre}`;
}

/**
 * Cómo se dice un dato o un contenedor en una frase, con su nombre marcado como código. Las variables de
 * la función que se está ejecutando se dicen a secas; las demás, con su dueño.
 */
export function nombrar(memoria: Memoria, id: string): string {
  const ficha = memoria.fichas.get(id);
  const contenedor = ficha?.contenedor ?? memoria.contenedores.get(id);
  if (contenedor === undefined) {
    const texto = destinoDe(memoria, id);
    // «`copia[3]` de `main`»: el carácter va detrás del nombre, dentro del código.
    return texto === null ? id : nombrar(memoria, texto.id).replace(/`(?=$| )/u, `[${texto.byte}]\``);
  }
  const deQuien =
    contenedor.clase === 'marco'
      ? `\`${contenedor.marco.funcion}\``
      : contenedor.clase === 'bloque'
        ? `bloque ${contenedor.numero}`
        : contenedor.region.nombre;
  if (ficha === undefined || esRaizDeBloque(ficha)) return deQuien;
  const ruta = `\`${rutaDe(memoria, id)}\``;
  const aLaVista = contenedor.clase === 'region' || contenedor.id === memoria.activo?.id;
  return aLaVista ? ruta : `${ruta} de ${deQuien}`;
}

/** Un array de `char` viene sin partes: cada byte es un carácter. */
export function esTexto(dato: DatoEnMemoria): boolean {
  return (
    dato.partes.length === 0 &&
    (dato.bytes ?? 0) > 0 &&
    (dato.valor.startsWith('"') || dato.tipo.endsWith(']'))
  );
}

/** Un objeto de Python o de Java sin nada dentro que enseñar: una lista vacía, o uno del que solo se sabe el tipo. */
export const estaVacio = ({ bytes, valor, apuntaA, partes }: DatoEnMemoria): boolean =>
  bytes === null && valor === '' && apuntaA === null && partes.length === 0;

/** Los datos que no se dividen más, en orden: los que de verdad ocupan bytes. */
export function hojas(dato: DatoEnMemoria): readonly DatoEnMemoria[] {
  return dato.partes.length === 0 ? [dato] : dato.partes.flatMap(hojas);
}

/** También uno nulo o sin valor: lo dice su tipo. */
export function esPuntero(dato: DatoEnMemoria): boolean {
  return dato.partes.length === 0 && (dato.apuntaA !== null || /[*&]\s*(?:const)?$/u.test(dato.tipo));
}

export const esNulo = ({ apuntaA, valor }: Pick<DatoEnMemoria, 'apuntaA' | 'valor'>): boolean =>
  apuntaA === null && /^(?:0x0|0|nullptr|NULL|\(nil\)|nulo)$/iu.test(valor);

const sePisan = (uno: DatoEnMemoria, otro: DatoEnMemoria): boolean =>
  uno.desplazamiento !== null &&
  otro.desplazamiento !== null &&
  uno.desplazamiento < otro.desplazamiento + (otro.bytes ?? 0) &&
  otro.desplazamiento < uno.desplazamiento + (uno.bytes ?? 0);

/**
 * Las variables de una función, sin las que aún no han nacido y tienen reservado el sitio de otra. El compilador da los
 * mismos bytes a dos que nunca coinciden, y el depurador las nombra a las dos desde el principio.
 */
export const sinLasQueEsperanSuSitio = (datos: readonly DatoEnMemoria[]): readonly DatoEnMemoria[] =>
  datos.filter(
    (dato, lugar) =>
      dato.estado !== 'sin-inicializar' ||
      !datos.some(
        (otro, suyo) =>
          suyo !== lugar && sePisan(dato, otro) && (otro.estado !== 'sin-inicializar' || suyo < lugar),
      ),
  );

/** La línea en la que se declara una variable, que es parte de su identidad: `marco-1/i:5`. */
export function naceEn(id: string): number | null {
  const linea = /:(\d+)(?:-\d+)?$/u.exec(id)?.[1];
  return linea === undefined ? null : Number(linea);
}
