/** Adónde lleva cada resultado del buscador. */
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';
import { direccionDe } from '../direcciones.ts';

export type Destino =
  | { readonly tipo: 'ir'; readonly direccion: string }
  /** Está dibujado en esta misma página: se baja hasta él y se levanta la pieza sin ir a otro sitio. */
  | { readonly tipo: 'levantar'; readonly lamina: string };

export interface PaginaAbierta {
  /** La carpeta en la que se publica el sitio, con sus barras. */
  readonly raiz: string;
  /** Las láminas dibujadas en la página que el lector tiene abierta. */
  readonly laminas: ReadonlySet<string>;
}

const DE_LAMINA: readonly ClaseDeElemento[] = ['lamina', 'pieza', 'diseccion'];

export function destinoDe(elemento: Elemento, { raiz, laminas }: PaginaAbierta): Destino {
  const clase = claseDe(elemento);
  const [lamina = ''] = elemento.slice(clase.length + 1).split('#');
  return DE_LAMINA.includes(clase) && laminas.has(lamina)
    ? { tipo: 'levantar', lamina }
    : { tipo: 'ir', direccion: direccionDe(elemento, raiz) };
}

/** Las clases que comparten carpeta se distinguen por cómo empieza el nombre. */
function candidatos(pagina: string, ancla: string): readonly Elemento[] {
  if (ancla === '') {
    return [
      `capitulo:${pagina}`,
      `termino:${pagina}`,
      pagina.startsWith('dis-') ? `diseccion:${pagina}` : `lamina:${pagina}`,
      pagina.startsWith('ins-') ? `instrumento:${pagina}` : `laboratorio:${pagina}`,
      `ecuacion:${pagina}`,
      `secuencia:${pagina}`,
      `rayosx:${pagina}`,
      `mito:${pagina}`,
      `hito:${pagina}`,
      `hiperarista:${pagina}`,
      `ruta:${pagina}`,
      `recurso:${pagina}`,
      `carpeta:${pagina}`,
    ];
  }
  const [incrustada = '', ...nombre] = ancla.split('-');
  const suyo = `${pagina}/${nombre.join('-')}`;
  return [
    ...(incrustada === 'ejemplo' ? [`ejemplo:${suyo}` as const] : []),
    ...(incrustada === 'medicion' ? [`medicion:${suyo}` as const] : []),
    ...(incrustada === 'prediccion' ? [`prediccion:${suyo}` as const] : []),
    ...(incrustada === 'ejercicio' ? [`ejercicio:${suyo}` as const] : []),
    `seccion:${pagina}#${ancla}`,
    ...(pagina.startsWith('ins-') ? [`instrumento:${pagina}#${ancla}` as const] : []),
    ...(pagina.startsWith('lab') ? [`laboratorio:${pagina}#${ancla}` as const] : []),
    `pieza:${pagina}#${ancla}`,
  ];
}

/** Qué elemento vive en una dirección del sitio, o `null` si es una página que no es de ninguno. */
export function elementoEn(direccion: string, raiz = '/'): Elemento | null {
  const [camino = '', ancla = ''] = direccion.split('#');
  const pagina = camino.split('/').at(-2) ?? '';
  if (pagina === '') return null;
  return candidatos(pagina, ancla).find((elemento) => direccionDe(elemento, raiz) === direccion) ?? null;
}
