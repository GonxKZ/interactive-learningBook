/**
 * Por dónde reciben los visores la evidencia del libro.
 *
 * La interfaz no conoce la infraestructura: quien sabe leer los resultados guardados es la raíz de
 * composición, que los entrega aquí una vez, antes de construir ninguna página. Las muestras de la
 * galería no usan este almacén: pasan su propia evidencia de prueba a cada visor.
 */
import type { Evidencia } from '#aplicacion/libro/libro.ts';

let entregada: Evidencia | null = null;

export function entregarEvidencia(evidencia: Evidencia): void {
  entregada = evidencia;
}

/** La evidencia entregada si la raíz de composición ya la conectó; `null` mientras no lo haga. */
export function evidenciaSiEntregada(): Evidencia | null {
  return entregada;
}

export function evidenciaEntregada(): Evidencia {
  if (entregada === null) {
    throw new Error(
      'Los visores no tienen evidencia. La raíz de composición tiene que llamar a entregarEvidencia() ' +
        'con la evidencia del libro antes de construir las páginas.',
    );
  }
  return entregada;
}
