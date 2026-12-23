/** Lo que hay que decir de una obra antes de que alguien la busque. */
import type { Anadida } from '#dominio/catalogo/recurso.ts';
import { fechaDe } from '#ui/evidencia/comprobacion.ts';

/** De una obra que no está descargada: dónde se lee, qué edición es y qué día se abrió. */
export const avisoDeAnadida = ({ edicion, abierta }: Anadida): string =>
  `No está descargada: se consulta en su sitio. Edición: ${edicion}. La abrimos el ${fechaDe(abierta)}.`;
