/** Los números se suman leyendo los bytes, igual que hace el programa: primero el elemento y, si lleva a otro sitio, ese sitio. */
import { enteroConSignoDeOctetos, enteroDeOctetos, realDeOctetos } from '../comun/bytes.ts';
import { disponerValor } from '../comun/opcion.ts';
import type { TipoDeValor } from '../comun/opcion.ts';
import type { Franja } from './estado.ts';
import { direccionDeElemento, ESCALA_DE_REFERENCIA, octetosDeElemento, octetosDeSuelto } from './memoria.ts';
import type { Memoria } from './memoria.ts';
import type { Lista, Numero, Octeto } from './tipos.ts';
import { lineaDe } from './zonas.ts';

/** Los bytes que no significan nada se leen como ceros: nadie los mira. */
const conCeros = (octetos: readonly Octeto[]): readonly number[] => octetos.map((octeto) => octeto ?? 0);

const sinSigno = (octetos: readonly number[]): bigint =>
  octetos.reduceRight((suma, octeto) => (suma << 8n) | BigInt(octeto), 0n);

/** Lo que dice un valor de Rust: el número, la dirección donde está o nada. */
function leerValor(tipo: TipoDeValor, octetos: readonly number[]): Numero {
  if (typeof tipo === 'string') {
    if (tipo === 'f64') return realDeOctetos(octetos);
    return tipo === 'i32' ? enteroConSignoDeOctetos(octetos) : enteroDeOctetos(octetos);
  }
  const { ninguno, dato } = disponerValor(tipo);
  if (ninguno?.valor === sinSigno(octetos.slice(0, ninguno?.octetos))) return null;
  const dentro = disponerValor(tipo.opcion);
  return leerValor(tipo.opcion, octetos.slice(dato - dentro.dato));
}

/** La dirección que guarda un elemento, sacada de sus bytes. */
function direccionEn(lista: Lista, octetos: readonly number[]): number | null {
  if (lista.lenguaje === 'rust') return leerValor(lista.tipo, octetos);
  return enteroDeOctetos(octetos) * (lista.lenguaje === 'java' ? ESCALA_DE_REFERENCIA : 1);
}

export function leerNumero({ lista, memoria }: Franja, numeros: readonly Numero[], puesto: number): Numero {
  const octetos = conCeros(octetosDeElemento(lista, numeros[puesto] ?? null, memoria.sitios[puesto] ?? null));
  const { suelto } = memoria;
  if (suelto === null)
    return lista.lenguaje === 'rust' ? leerValor(lista.tipo, octetos) : enteroConSignoDeOctetos(octetos);
  const direccion = direccionEn(lista, octetos);
  if (direccion === null) return null;
  const alli = numeros[memoria.sitios.indexOf(direccion)] ?? null;
  if (alli === null) return null;
  const dato = octetosDeSuelto(lista, alli).slice(suelto.dato);
  return lista.lenguaje === 'rust' ? enteroDeOctetos(dato) : enteroConSignoDeOctetos(dato);
}

export interface Cuenta {
  readonly delArreglo: number;
  readonly deLosSueltos: number;
  /** Todas las líneas distintas. Una puede tener el final del arreglo y el primer número suelto. */
  readonly lineas: number;
  /** Cuántas veces el número estaba en una línea distinta de la del número anterior. */
  readonly saltos: number;
}

/** Las líneas de 64 bytes que hacen falta para leer los primeros números. */
export function contarLineas(memoria: Memoria, leidos: number): Cuenta {
  const arreglo = new Set<number>();
  const sueltos = new Set<number>();
  let saltos = 0;
  let anterior: number | null = null;
  for (let puesto = 0; puesto < leidos; puesto += 1) {
    const elemento = lineaDe(direccionDeElemento(memoria, puesto));
    arreglo.add(elemento);
    const sitio = memoria.sitios[puesto] ?? null;
    // Un `None` no lleva a ningún sitio.
    if (memoria.suelto !== null && sitio === null) continue;
    const linea = sitio === null ? elemento : lineaDe(sitio + (memoria.suelto?.dato ?? 0));
    if (sitio !== null) sueltos.add(linea);
    if (linea !== anterior) saltos += 1;
    anterior = linea;
  }
  return {
    delArreglo: arreglo.size,
    deLosSueltos: sueltos.size,
    lineas: new Set([...arreglo, ...sueltos]).size,
    saltos,
  };
}
