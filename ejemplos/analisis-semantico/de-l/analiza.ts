import { readFileSync } from 'node:fs';
import type { Nodo } from './arbol.ts';
import { Comprobador } from './comprueba.ts';
import { Lector } from './lector.ts';
import { Resolutor, type Aviso } from './nombres.ts';
import { programa } from './sentencias.ts';

type Analisis = {
  declaraciones: Nodo[];
  nombres: Resolutor;
  tipos: Comprobador;
  avisos: Aviso[];
};

// region: analiza
/** De un programa a su árbol, con los nombres unidos y los tipos puestos. */
export function analiza(texto: string): Analisis {
  const l = new Lector(texto);
  const declaraciones = programa(l);
  if (l.errores.length > 0) throw new Error(l.errores.join('\n'));
  const nombres = new Resolutor();
  nombres.programa(declaraciones);
  const tipos = new Comprobador(nombres);
  tipos.programa(declaraciones);
  const avisos = [...nombres.avisos, ...tipos.avisos].sort(
    ({ sitio: a }, { sitio: b }) =>
      a.linea - b.linea || a.columna - b.columna,
  );
  return { declaraciones, nombres, tipos, avisos };
}
// endregion

export const lee = (archivo: string): string =>
  readFileSync(archivo, 'utf8');
