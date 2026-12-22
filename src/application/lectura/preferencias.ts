/** Lo que el lector elige para leer y cuándo atender una tecla. Sin navegador, para probarlo sin él. */

export type Tema = 'claro' | 'oscuro';

export const CLAVE_TEMA = 'estratos:tema';

export function leerTemaGuardado(valor: string | null | undefined): Tema | null {
  return valor === 'claro' || valor === 'oscuro' ? valor : null;
}

/** Alterna desde el tema elegido o, si aún sigue al sistema, desde el que el sistema está pintando. */
export function siguienteTema(actual: Tema | null, sistemaOscuro: boolean): Tema {
  const efectivo: Tema = actual ?? (sistemaOscuro ? 'oscuro' : 'claro');
  return efectivo === 'oscuro' ? 'claro' : 'oscuro';
}

export interface ContextoDeTecla {
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly etiqueta: string | null;
  readonly editable: boolean;
}

const CAMPOS_DE_ENTRADA: ReadonlySet<string> = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** Nunca roba una letra mientras el lector escribe o pulsa una combinación del sistema. */
export function debeIgnorarAtajo(contexto: ContextoDeTecla): boolean {
  if (contexto.ctrlKey || contexto.metaKey || contexto.altKey) return true;
  if (contexto.editable) return true;
  return contexto.etiqueta !== null && CAMPOS_DE_ENTRADA.has(contexto.etiqueta.toUpperCase());
}
