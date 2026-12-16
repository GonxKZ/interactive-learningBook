/**
 * Las cinco clases de verdad que el libro nunca mezcla.
 *
 * Que un compilador haga algo no lo convierte en una garantía del lenguaje, y que una medida salga
 * así en una máquina no la convierte en una ley. Cada afirmación relevante dice de qué clase es.
 */

export const CATEGORIAS_EPISTEMICAS = [
  'norma',
  'implementacion',
  'abi',
  'observacion',
  'ilustracion',
] as const;
export type CategoriaEpistemica = (typeof CATEGORIAS_EPISTEMICAS)[number];

export interface FichaEpistemica {
  readonly etiqueta: string;
  readonly nombreCompleto: string;
  /** Qué puede concluir quien lee una afirmación de esta clase. */
  readonly significa: string;
  /** Qué NO puede concluir. */
  readonly noSignifica: string;
}

export const FICHAS_EPISTEMICAS: Readonly<Record<CategoriaEpistemica, FichaEpistemica>> = {
  norma: {
    etiqueta: 'Norma ISO / Especificación',
    nombreCompleto: 'Norma ISO o especificación oficial',
    significa:
      'Lo exige el documento citado, en la versión citada. Quien diga cumplirla tiene que hacerlo así.',
    noSignifica:
      'Que todos los compiladores lo hayan implementado ya, ni que cumplirlo no cueste tiempo de ejecución.',
  },
  implementacion: {
    etiqueta: 'Implementación',
    nombreCompleto: 'Decisión de una implementación',
    significa: 'Así lo hace el compilador, runtime o sistema que se nombra, en la versión indicada.',
    noSignifica: 'Que otro lo haga igual, ni que este lo siga haciendo en la próxima versión.',
  },
  abi: {
    etiqueta: 'ABI',
    nombreCompleto: 'Convención de una interfaz binaria',
    significa: 'Es el acuerdo que permite enlazar piezas compiladas por separado en esa plataforma.',
    noSignifica: 'Que lo exija el lenguaje. Otra plataforma puede acordar algo distinto.',
  },
  observacion: {
    etiqueta: 'Observación medida',
    nombreCompleto: 'Observación medida',
    significa: 'Ocurrió al ejecutarlo en la máquina, con las versiones y las opciones que se detallan.',
    noSignifica: 'Que vaya a repetirse en otra máquina, ni en esta misma con otra versión del compilador.',
  },
  ilustracion: {
    etiqueta: 'Ilustración simplificada',
    nombreCompleto: 'Modelo simplificado para entender',
    significa: 'Es un modelo reducido para entender una idea. Se indica qué deja fuera.',
    noSignifica: 'Que el sistema real funcione exactamente así.',
  },
};

export function esCategoriaEpistemica(valor: string): valor is CategoriaEpistemica {
  return CATEGORIAS_EPISTEMICAS.some((categoria) => categoria === valor);
}
