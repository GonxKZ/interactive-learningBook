/**
 * Documentos de prueba escritos con el marcado de los datos: `código`, *cursiva*, **negrita** y
 * [[id|palabra]], que hace de `<T>`. Los
 * bloques se colocan uno detrás de otro, separados por una línea en blanco, como en un archivo de texto
 * sin marcas: las posiciones de los hallazgos se pueden comprobar contando a mano sobre `archivo`.
 */
import { analizarMarcado } from '../../texto/marcado.ts';
import type { Bloque, ClaseDeBloque, ComentarioDeRevision, Documento, Pieza } from '../documento.ts';

export interface BloqueDePrueba {
  readonly clase: ClaseDeBloque;
  readonly fuente: string;
  readonly nivel?: number;
  readonly grupo?: number;
  /** Comentario de revisión que se aplica a este bloque. */
  readonly comentario?: string;
  readonly presenta?: boolean;
}

export const parrafo = (fuente: string, comentario?: string): BloqueDePrueba => ({
  clase: 'parrafo',
  fuente,
  ...(comentario === undefined ? {} : { comentario }),
});
/** Un párrafo que va justo antes de un programa, una cita o una lista. */
export const presenta = (fuente: string): BloqueDePrueba => ({ clase: 'parrafo', fuente, presenta: true });
export const titulo = (nivel: number, fuente: string): BloqueDePrueba => ({ clase: 'titulo', fuente, nivel });
export const tituloSinNivel = (fuente: string): BloqueDePrueba => ({ clase: 'titulo', fuente });
export const elemento = (fuente: string, grupo = 1): BloqueDePrueba => ({ clase: 'elemento', fuente, grupo });
export const celda = (fuente: string, grupo = 1): BloqueDePrueba => ({ clase: 'celda', fuente, grupo });
export const rotulo = (fuente: string): BloqueDePrueba => ({ clase: 'rotulo', fuente });
export const dato = (fuente: string): BloqueDePrueba => ({ clase: 'dato', fuente });
export const separador = (): BloqueDePrueba => ({ clase: 'separador', fuente: '' });

/** Las piezas de una fuente con marcado, colocadas a partir de `inicio`. */
function piezas(fuente: string, inicio: number): Pieza[] {
  const { fragmentos, errores } = analizarMarcado(fuente);
  if (errores.length > 0) throw new Error(`Marcado de prueba mal escrito: ${errores.join('; ')}`);
  let posicion = inicio;
  return fragmentos.map((fragmento) => {
    const texto = fragmento.texto ?? '';
    const pieza: Pieza = {
      clase: fragmento.clase === 'codigo' ? 'codigo' : 'texto',
      texto,
      inicio: posicion,
      ...(fragmento.clase === 'fuerza' ? { negrita: true } : {}),
      ...(fragmento.clase === 'enfasis' ? { cursiva: true } : {}),
      ...(fragmento.clase === 'termino' ? { enlazada: true } : {}),
    };
    posicion += texto.length;
    return pieza;
  });
}

export interface DocumentoDePrueba extends Documento {
  /** El archivo sin marcas: los bloques separados por una línea en blanco. */
  readonly archivo: string;
}

export function documento(...bloques: readonly (string | BloqueDePrueba)[]): DocumentoDePrueba {
  const colocados: Bloque[] = [];
  const comentarios: ComentarioDeRevision[] = [];
  let archivo = '';
  for (const entrada of bloques) {
    const bloque = typeof entrada === 'string' ? parrafo(entrada) : entrada;
    if (archivo !== '') archivo += '\n\n';
    const inicio = archivo.length;
    const lasPiezas = piezas(bloque.fuente, inicio);
    archivo += lasPiezas.map((pieza) => pieza.texto).join('');
    const colocado: Bloque = {
      clase: bloque.clase,
      piezas: lasPiezas,
      inicio,
      fin: archivo.length,
      ...(bloque.nivel === undefined ? {} : { nivel: bloque.nivel }),
      ...(bloque.grupo === undefined ? {} : { grupo: bloque.grupo }),
      ...(bloque.presenta === undefined ? {} : { presenta: bloque.presenta }),
    };
    colocados.push(colocado);
    if (bloque.comentario !== undefined) {
      comentarios.push({
        texto: bloque.comentario,
        inicio: Math.max(0, inicio - 1),
        fin: inicio,
        alcance: { inicio, fin: archivo.length },
      });
    }
  }
  return { bloques: colocados, comentarios, nivelDePartida: 1, archivo };
}
