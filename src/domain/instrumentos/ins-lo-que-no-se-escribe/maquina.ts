/**
 * El cálculo que hacen los siete programas, paso a paso. Es el mismo en todos, así que no sabe en qué
 * lenguaje está escrito: eso lo pone quien lo dibuja, que busca en el texto dónde cae cada operación.
 */
import type { Operacion } from './programas.ts';

const VUELTAS = 3;
const VELOCIDAD = 3;

export interface EstadoDelCalculo {
  readonly paso: number;
  /** La que acaba de hacerse; `null` antes de arrancar. */
  readonly operacion: Operacion | null;
  /** Por qué vuelta del bucle va, contando desde 1; 0 antes de la primera. */
  readonly vuelta: number;
  readonly x: number | null;
  readonly v: number | null;
  readonly salida: readonly string[];
}

export function iniciar(): EstadoDelCalculo {
  return { paso: 0, operacion: null, vuelta: 0, x: null, v: null, salida: [] };
}

/** El estado después de la operación siguiente, o el mismo si el programa ha terminado. */
export function avanzar(estado: EstadoDelCalculo): EstadoDelCalculo {
  const { operacion, vuelta, x, v, salida } = estado;
  const con = (siguiente: Operacion, cambios: Partial<EstadoDelCalculo> = {}): EstadoDelCalculo => ({
    ...estado,
    ...cambios,
    paso: estado.paso + 1,
    operacion: siguiente,
  });
  switch (operacion) {
    case null:
      return con('arrancar');
    case 'arrancar':
      return con('crear', { x: 0, v: VELOCIDAD });
    case 'crear':
    case 'imprimir':
      return con('preguntar', { vuelta: Math.min(vuelta + 1, VUELTAS) });
    case 'preguntar':
      return salida.length === VUELTAS ? con('terminar') : con('llamar');
    case 'llamar':
      return con('sumar', { x: Number(x) + Number(v) });
    case 'sumar':
      return con('volver');
    case 'volver':
      return con('imprimir', { salida: [...salida, `paso ${String(vuelta)}: x = ${String(x)}`] });
    case 'terminar':
      return estado;
  }
}

/** Todos los estados, del principio al final. */
export function recorrer(): readonly EstadoDelCalculo[] {
  const estados = [iniciar()];
  for (let actual = avanzar(iniciar()); actual !== estados.at(-1); actual = avanzar(actual)) {
    estados.push(actual);
  }
  return estados;
}
