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
  | { readonly clase: 'bloque'; readonly id: string; readonly bloque: BloqueDinamico }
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
  for (const bloque of instante.dinamica)
    guardar({ clase: 'bloque', id: bloque.id, bloque }, bloque.contenido);

  const memoria: Memoria = {
    instante,
    fichas,
    contenedores,
    activo: hiloActivo(instante).pila.at(-1) ?? null,
  };
  indices.set(instante, memoria);
  return memoria;
}

/** Un puntero puede señalar un carácter concreto de un texto: `marco-1/copia@14[3]`. */
export interface Destino {
  /** El dato o el contenedor señalado. */
  readonly id: string;
  /** Qué byte, si no es el principio. */
  readonly byte: number;
}

export function destinoDe(memoria: Memoria, apuntaA: string): Destino | null {
  if (memoria.fichas.has(apuntaA) || memoria.contenedores.has(apuntaA)) return { id: apuntaA, byte: 0 };
  const caracter = /^(.+)\[(\d+)\]$/u.exec(apuntaA);
  const texto = caracter?.[1];
  if (texto === undefined || !memoria.fichas.has(texto)) return null;
  return { id: texto, byte: Number(caracter?.[2]) };
}

/** `bloque-2/0` es el contenido entero de su bloque: señalar uno es señalar el otro. */
export function esRaizDeBloque({ contenedor, padre }: Ficha): boolean {
  return contenedor.clase === 'bloque' && padre === null;
}

/** «bloque 2». El número lo pone quien graba, por orden de nacimiento. */
export function nombreDeBloque(id: string): string {
  return id.replace('-', ' ');
}

/** El nombre de un dato dentro de su contenedor: `numeros[2]`, `cuenta.saldo`, `valor`. */
export function rutaDe(memoria: Memoria, id: string): string {
  const ficha = memoria.fichas.get(id);
  if (ficha === undefined) return id;
  const { dato, padre } = ficha;
  if (padre === null) return dato.nombre;
  const deBloque = memoria.fichas.get(padre.id);
  if (deBloque !== undefined && esRaizDeBloque(deBloque)) return dato.nombre;
  const base = rutaDe(memoria, padre.id);
  return dato.nombre.startsWith('[') ? `${base}${dato.nombre}` : `${base}.${dato.nombre}`;
}

/**
 * Cómo se dice un dato en una frase, con su nombre marcado como código. Las variables de la función que
 * se está ejecutando se dicen a secas; las demás, con su dueño.
 */
export function nombrar(memoria: Memoria, id: string): string {
  const ficha = memoria.fichas.get(id);
  if (ficha === undefined) {
    const contenedor = memoria.contenedores.get(id);
    return contenedor?.clase === 'marco' ? `\`${contenedor.marco.funcion}\`` : nombreDeBloque(id);
  }
  const { contenedor } = ficha;
  if (esRaizDeBloque(ficha)) return nombreDeBloque(contenedor.id);
  const ruta = `\`${rutaDe(memoria, id)}\``;
  if (contenedor.clase === 'bloque') return `${ruta} de ${nombreDeBloque(contenedor.id)}`;
  if (contenedor.clase === 'region' || contenedor.id === memoria.activo?.id) return ruta;
  // Con varias llamadas a la misma función en marcha, su nombre solo no basta.
  return `${ruta} de \`${contenedor.marco.funcion}\``;
}

/** Los datos que no se dividen más, en orden: los que de verdad ocupan bytes. */
export function hojas(dato: DatoEnMemoria): readonly DatoEnMemoria[] {
  return dato.partes.length === 0 ? [dato] : dato.partes.flatMap(hojas);
}

/** Un array de `char` viene sin partes: cada byte es un carácter. */
export function esTexto(dato: DatoEnMemoria): boolean {
  return (
    dato.partes.length === 0 && dato.bytes > 0 && (dato.valor.startsWith('"') || dato.tipo.endsWith(']'))
  );
}

export function esPuntero(dato: DatoEnMemoria): boolean {
  return (
    dato.apuntaA !== null || (dato.partes.length === 0 && /[*&]\s*(?:const|volatile)?\s*$/u.test(dato.tipo))
  );
}
