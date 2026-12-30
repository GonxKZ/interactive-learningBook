/**
 * Todo lo que tiene nombre y página en el sitio que se está construyendo. De aquí salen el índice del
 * buscador y el índice alfabético de `/buscar/`.
 */
import { soloConPagina } from '#aplicacion/busqueda/con-pagina.ts';
import { escenasDelRegistro, nombrarLibro } from '#aplicacion/busqueda/nombrados.ts';
import type { Nombrado } from '#aplicacion/busqueda/nombrados.ts';
import { registroSinDefectos } from '#ui/laboratorio/registro.ts';
import { abrirLibro } from './libro.ts';

let nombrados: Promise<readonly Nombrado[]> | undefined;

export function nombradosDelSitio(): Promise<readonly Nombrado[]> {
  const leer = async (): Promise<readonly Nombrado[]> => {
    const libro = await abrirLibro();
    const paginas = Object.keys(import.meta.glob('/src/pages/**/*.astro'));
    return soloConPagina(nombrarLibro(libro, escenasDelRegistro(registroSinDefectos())), paginas);
  };
  // En desarrollo se lee cada vez, para ver al momento lo que cambia.
  if (import.meta.env.DEV) return leer();
  nombrados ??= leer();
  return nombrados;
}
