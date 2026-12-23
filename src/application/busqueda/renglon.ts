/**
 * Un renglón del índice alfabético: el nombre, algo que lo aclare y, al final de los puntos, dónde está.
 *
 * El rotulador del libro da un solo contexto («2·9 La TLB», «Término, en inglés cache line»). Aquí se parte
 * en esas dos cosas. En un índice de papel al final va el número de página; aquí va el del capítulo, que no
 * cambia aunque el lector agrande la letra.
 */
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Hallazgo } from './buscador.ts';
import { plegar } from './texto.ts';

export interface Renglon {
  /** Vacío si no hay nada que aclarar. */
  readonly detalle: string;
  readonly lugar: string;
}

const LUGAR: Readonly<Record<ClaseDeElemento, string>> = {
  capitulo: 'capítulo',
  seccion: 'capítulo',
  ejemplo: 'capítulo',
  medicion: 'capítulo',
  prediccion: 'capítulo',
  ejercicio: 'capítulo',
  termino: 'término',
  lamina: 'lámina',
  pieza: 'lámina',
  diseccion: 'símbolo a símbolo',
  laboratorio: 'laboratorio',
  instrumento: 'instrumento',
  ecuacion: 'fórmula',
  secuencia: 'paso a paso',
  rayosx: 'rayos X',
  mito: 'mito',
  hito: 'historia',
  hiperarista: 'tema',
  ruta: 'ruta',
  recurso: 'biblioteca',
  carpeta: 'colección',
};

/** Contextos que solo dicen de qué clase es la cosa: al final de los puntos ya lo pone. */
const NADA_MAS = new Set([
  'Lámina',
  'Símbolo a símbolo',
  'Laboratorio',
  'Instrumento',
  'Fórmula',
  'Paso a paso',
  'Rayos X',
  'Tema que atraviesa el libro',
  'Ruta de lectura',
  'Colección de la biblioteca',
]);

/** Cómo se parte cada contexto. El grupo `lugar` es lo que va al final, y `detalle`, lo que aclara. */
const FORMAS = [
  /^Capítulo (?<lugar>\d·\d+)$/u,
  /^(?<lugar>\d·\d+) (?<detalle>.+)$/u,
  /^Término(?:, en inglés ?(?<detalle>.*))?$/u,
  /^Historia, (?<lugar>\d+)$/u,
  /^(?<lugar>Mito \d+)$/u,
  /^(?:Pieza|Mesa|Escena) de (?<detalle>«.+»)$/u,
] as const;
const DE_OBRA = /^(?:(?<detalle>.+), )?(?<lugar>\d{4})$/u;

/** Lo que se repetiría no se pone: «aliasing» se llama igual en inglés. */
export function renglonDe({
  elemento,
  titulo,
  contexto,
}: Pick<Hallazgo, 'elemento' | 'titulo' | 'contexto'>): Renglon {
  const renglon = partir(elemento, contexto);
  return plegar(renglon.detalle) === plegar(titulo) ? { ...renglon, detalle: '' } : renglon;
}

function partir(elemento: Elemento, contexto: string): Renglon {
  const clase = claseDe(elemento);
  if (NADA_MAS.has(contexto)) return { detalle: '', lugar: LUGAR[clase] };
  for (const forma of clase === 'recurso' ? [DE_OBRA] : FORMAS) {
    const partes = forma.exec(contexto)?.groups;
    if (partes === undefined) continue;
    const { detalle = '', lugar = LUGAR[clase] } = partes;
    return {
      detalle: detalle.startsWith('«') ? `en ${detalle}` : detalle,
      lugar: lugar.replace('Mito', 'mito'),
    };
  }
  return { detalle: contexto, lugar: LUGAR[clase] };
}
