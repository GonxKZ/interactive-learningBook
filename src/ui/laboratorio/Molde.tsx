/**
 * El molde de un texto: ocupa lo mismo que él, y ni se lee ni se oye ni se encuentra al buscar. Con él la lámina
 * guarda sitio para lo que dirá en otro paso.
 *
 * El texto va en un atributo y lo escribe la hoja de estilos, para que en la página no esté dos veces.
 */
import { analizarMarcado } from '#dominio/texto/marcado.ts';

const ETIQUETAS = {
  texto: 'span',
  termino: 'span',
  codigo: 'code',
  enfasis: 'em',
  fuerza: 'strong',
} as const;

export function Molde({ texto }: { readonly texto: string }) {
  return analizarMarcado(texto).fragmentos.map((fragmento, lugar) => {
    const Etiqueta = ETIQUETAS[fragmento.clase];
    return <Etiqueta key={lugar} data-molde={fragmento.texto ?? ''} />;
  });
}
