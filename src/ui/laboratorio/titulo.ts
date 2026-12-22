/** Cómo se llama lo que un capítulo cita de un laboratorio que todavía no se puede enseñar. */
import { esIdMesa } from '#dominio/compartido/identificadores.ts';
import { alcanceDe } from '#ui/editorial/alcance.ts';

/**
 * El título de la mesa de una escena: «canal/libre» es de «lab02/canal», y dice más que el del laboratorio.
 * `null` si la escena no nombra su mesa o si la mesa aún no tiene ficha.
 */
export function tituloDeLaMesa(locals: App.Locals, laboratorio: string, escena = ''): string | null {
  const mesa = `${laboratorio}/${escena.split('/')[0] ?? ''}`;
  return esIdMesa(mesa) ? (alcanceDe(locals)?.libro.contenido.mesas.get(mesa)?.titulo ?? null) : null;
}
