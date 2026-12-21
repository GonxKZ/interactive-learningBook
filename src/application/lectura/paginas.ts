/**
 * Las páginas de un capítulo: cuántas salen al componerlo, cuáles se ven a la vez y a cuál se va.
 * Se cuentan desde 1. Un «pliego» es lo que se tiene delante: dos páginas con el libro abierto, una en
 * una pantalla estrecha. Se nombra por su primera página.
 */

/** Cuántas páginas se ven a la vez. */
export type Hojas = 1 | 2;

export type Paso = 'siguiente' | 'anterior' | 'principio' | 'final';

export interface Lugar {
  /** La primera página del pliego que se tiene delante. */
  readonly pagina: number;
  readonly total: number;
  readonly hojas: Hojas;
}

/** `ancho` es lo que ocupa el texto ya compuesto, con todas sus páginas una al lado de otra. */
export function cuantasPaginas(ancho: number, anchoDePagina: number): number {
  return anchoDePagina > 0 ? Math.max(1, Math.round(ancho / anchoDePagina)) : 1;
}

export function pliegoDe(pagina: number, hojas: Hojas): number {
  return pagina - ((pagina - 1) % hojas);
}

export function pliegoFinal(total: number, hojas: Hojas): number {
  return pliegoDe(total, hojas);
}

/** El pliego al que lleva ese paso, o el capítulo de al lado si en este ya no quedan páginas. */
export function moverse(
  paso: Paso,
  { pagina, total, hojas }: Lugar,
): number | 'capitulo-anterior' | 'capitulo-siguiente' {
  switch (paso) {
    case 'principio':
      return 1;
    case 'final':
      return pliegoFinal(total, hojas);
    case 'siguiente':
      return pagina + hojas > total ? 'capitulo-siguiente' : pagina + hojas;
    case 'anterior':
      return pagina === 1 ? 'capitulo-anterior' : Math.max(1, pagina - hojas);
  }
}

/** Lo que sigue moviéndose la hoja al soltarla, en segundos de su propia velocidad. */
const INERCIA = 0.2;

/**
 * Si la hoja que se suelta acaba de pasar o vuelve a su sitio. `avance` va de 0 (quieta) a 1 (pasada) y
 * `velocidad`, en avances por segundo, es negativa si volvía.
 */
export function alSoltar(avance: number, velocidad: number): boolean {
  return avance + velocidad * INERCIA > 0.5;
}
