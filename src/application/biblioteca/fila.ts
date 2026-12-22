/** Lo que enseña cada fila de la lista de obras, sacado del índice. */
import type { IdRecurso } from '#dominio/compartido/identificadores.ts';
import { opcionDe } from './indice.ts';
import type { Indice } from './indice.ts';

export interface Fila {
  readonly posicion: number;
  readonly id: IdRecurso;
  readonly titulo: string;
  readonly autores: string;
  /** El año en que se publicó por primera vez. */
  readonly anio: number;
  /** El de la edición que guarda la biblioteca, si es otro. */
  readonly edicion: number | null;
  /** Qué clase de documento es. De una obra a la venta solo se sabe eso, y ya lo dice `dePago`. */
  readonly tipo: string | null;
  /** La carpeta del original. */
  readonly carpeta: string;
  /** Una obra a la venta: no hay copia que abrir. */
  readonly dePago: boolean;
}

/** Hasta tres nombres; del cuarto en adelante, cuántos más hay. */
export function autoresBreves(autores: readonly string[]): string {
  if (autores.length <= 1) return autores[0] ?? '';
  if (autores.length <= 3) return `${autores.slice(0, -1).join(', ')} y ${autores[autores.length - 1] ?? ''}`;
  return `${autores.slice(0, 3).join(', ')} y ${String(autores.length - 3)} más`;
}

export function filaDe(indice: Indice, posicion: number): Fila | null {
  const { obras } = indice.catalogo;
  const id = obras.ids[posicion];
  const titulo = obras.titulos[posicion];
  const autores = obras.autores[posicion];
  const anio = obras.aniosOriginales[posicion];
  const guardada = obras.anios[posicion];
  const tipo = opcionDe(indice, 'tipo', posicion);
  const acceso = opcionDe(indice, 'acceso', posicion);
  const carpeta = opcionDe(indice, 'carpeta', posicion);
  // Antes ninguna fila que una con huecos.
  if (
    id === undefined ||
    titulo === undefined ||
    autores === undefined ||
    anio === undefined ||
    guardada === undefined ||
    tipo === undefined ||
    acceso === undefined ||
    carpeta === undefined
  ) {
    return null;
  }
  return {
    posicion,
    id,
    titulo,
    autores: autoresBreves(autores),
    anio,
    edicion: guardada === anio ? null : guardada,
    tipo: tipo.clave === 'comercial' ? null : tipo.etiqueta,
    carpeta: carpeta.etiqueta,
    dePago: tipo.clave === 'comercial' || acceso.clave === 'referencia-comercial',
  };
}
