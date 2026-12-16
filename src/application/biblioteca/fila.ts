/** Lo que enseña cada fila de la lista de obras, sacado del índice. */
import type { IdRecurso } from '#dominio/compartido/identificadores.ts';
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
  readonly tipo: string;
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
  const { obras, opciones } = indice.catalogo;
  const id = obras.ids[posicion];
  if (id === undefined) return null;
  const anio = obras.aniosOriginales[posicion] ?? 0;
  const guardada = obras.anios[posicion] ?? anio;
  const tipo = indice.opcionDe.tipo[posicion] ?? -1;
  const acceso = indice.opcionDe.acceso[posicion] ?? -1;
  return {
    posicion,
    id,
    titulo: obras.titulos[posicion] ?? '',
    autores: autoresBreves(obras.autores[posicion] ?? []),
    anio,
    edicion: guardada === anio ? null : guardada,
    tipo: opciones.tipo[tipo]?.etiqueta ?? '',
    carpeta: opciones.carpeta[indice.opcionDe.carpeta[posicion] ?? -1]?.etiqueta ?? '',
    dePago:
      opciones.tipo[tipo]?.clave === 'comercial' || opciones.acceso[acceso]?.clave === 'referencia-comercial',
  };
}
