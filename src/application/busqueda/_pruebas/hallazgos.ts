import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Hallazgo } from '../buscador.ts';

/** Un resultado que se llama como su elemento. */
export function hallazgo(elemento: Elemento, resto: Partial<Hallazgo> = {}): Hallazgo {
  const titulo = resto.titulo ?? elemento.slice(elemento.indexOf(':') + 1);
  return {
    elemento,
    titulo,
    contexto: '',
    coincidencia: 'titulo',
    extracto: [{ texto: titulo, coincide: true }],
    ...resto,
  };
}
