/** Instantes de juguete para probar casos que ninguna ejecución grabada tiene juntos. */
import type {
  BloqueDinamico,
  DatoEnMemoria,
  InstanteDeEjecucion,
  MarcoDeLlamada,
  RegionDeMemoria,
  ValorDevuelto,
} from '#dominio/evidencia/evidencia.ts';

export function dato(id: string, cambios: Partial<Omit<DatoEnMemoria, 'id'>> = {}): DatoEnMemoria {
  return {
    id,
    nombre: id,
    tipo: 'int',
    desplazamiento: 0,
    bytes: 4,
    valor: '',
    representacion: null,
    partes: [],
    apuntaA: null,
    estado: 'vivo',
    ...cambios,
  };
}

export function marco(
  id: string,
  funcion: string,
  datos: readonly DatoEnMemoria[] = [],
  linea = 1,
): MarcoDeLlamada {
  return { id, funcion, linea, datos };
}

export function bloque(
  id: string,
  bytes: number,
  contenido: readonly DatoEnMemoria[] = [],
  estado: BloqueDinamico['estado'] = 'reservado',
): BloqueDinamico {
  return { id, bytes, estado, contenido };
}

export interface Contenido {
  readonly linea?: number;
  readonly pila?: readonly MarcoDeLlamada[];
  readonly bloques?: readonly BloqueDinamico[];
  readonly regiones?: readonly RegionDeMemoria[];
  readonly salida?: string;
  readonly devuelto?: ValorDevuelto;
}

/** Un instante de un solo hilo, en `p.c`. */
export function instante(contenido: Contenido): InstanteDeEjecucion {
  const { linea = 1, pila = [], bloques = [], regiones = [], salida = '', devuelto } = contenido;
  return {
    hilos: [{ id: 'hilo-1', nombre: 'principal', archivo: 'p.c', linea, pila }],
    regiones,
    dinamica: bloques,
    ...(devuelto !== undefined && { devuelto }),
    salida,
    comentario: null,
  };
}
