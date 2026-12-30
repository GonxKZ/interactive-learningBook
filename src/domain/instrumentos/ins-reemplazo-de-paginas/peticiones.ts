/** Las páginas que se piden, una detrás de otra. Se escriben con números, y un informe que las lee seguidas, como `11-20`. */
import { literal } from '#dominio/texto/marcado.ts';

export interface Peticion {
  readonly pagina: number;
  /** Quién la pide: las listas de pasajeros, que vuelven a las mismas, o un informe que lee la tabla entera. */
  readonly de: 'listas' | 'informe';
}

/** Las páginas que tiene el archivo del dibujo. */
export const PAGINAS = 24;
const CABEN = 60;

export const existeLaPagina = (pagina: number): boolean =>
  Number.isInteger(pagina) && pagina >= 1 && pagina <= PAGINAS;

export function leerPeticiones(texto: string): readonly Peticion[] | { readonly error: string } {
  const peticiones: Peticion[] = [];
  for (const trozo of texto.split(/[\s,]+/).filter((uno) => uno !== '')) {
    const [, desde, hasta] = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(trozo) ?? [];
    if (desde === undefined)
      return {
        error: `«${literal(trozo)}» no se entiende. Escribe números de página, o \`11-20\` para un informe.`,
      };
    const [primera, ultima] = [Number(desde), Number(hasta ?? desde)];
    if (!existeLaPagina(primera) || !existeLaPagina(ultima))
      return {
        error: `El archivo tiene ${PAGINAS} páginas, de la 1 a la ${PAGINAS}, y «${literal(trozo)}» se sale.`,
      };
    if (ultima < primera)
      return { error: `Un informe va hacia delante, y «${literal(trozo)}» va hacia atrás.` };
    for (let pagina = primera; pagina <= ultima; pagina += 1)
      peticiones.push({ pagina, de: hasta === undefined ? 'listas' : 'informe' });
  }
  if (peticiones.length === 0) return { error: 'No has pedido ninguna página.' };
  return peticiones.length > CABEN
    ? { error: `Son ${peticiones.length} peticiones, y caben ${CABEN}.` }
    : peticiones;
}
