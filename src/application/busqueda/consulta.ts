/** Lo que ha escrito el lector, leído contra el vocabulario del libro. */
import { esPalabraVacia, palabrasDe } from './texto.ts';
import type { Candidatas, Lectura, Vocabulario } from './vocabulario.ts';

/** Una palabra de la consulta y las del libro que pueden ser ella. */
export interface Buscada extends Lectura {
  /** Si no lo es, puede faltar: «de», «la», «the». */
  readonly requerida: boolean;
}

/** Dos palabras seguidas de la consulta que en el libro van juntas: «swiss table» → «swisstable». */
export interface Junta {
  /** Posición de la primera de las dos. */
  readonly primera: number;
  readonly candidatas: Candidatas;
}

export interface ConsultaLeida {
  readonly buscadas: readonly Buscada[];
  readonly juntas: readonly Junta[];
}

/** De un texto pegado se lee el principio: nada en el libro tiene un nombre tan largo. */
const PALABRAS_QUE_SE_LEEN = 24;

export function leerConsulta(texto: string, vocabulario: Vocabulario): ConsultaLeida {
  const palabras = palabrasDe(texto).slice(0, PALABRAS_QUE_SE_LEEN);
  const ultima = palabras.length - 1;
  // La última sigue abierta si no hay nada escrito detrás: quien escribe «memoria vir» no ha terminado.
  const abierta = (cual: number): boolean => cual === ultima && palabras[cual]?.fin === texto.length;
  const todasVacias = palabras.every(({ forma }) => esPalabraVacia(forma));
  return {
    // La última hace falta aunque sea vacía. Sin ella, «algoritmo de to» o «asignación de » volverían a
    // encontrar lo que la letra anterior ya había quitado, y los resultados bailarían.
    buscadas: palabras.map(({ forma }, cual) => ({
      ...vocabulario.leer(forma, abierta(cual)),
      requerida: todasVacias || cual === ultima || !esPalabraVacia(forma),
    })),
    // Dos palabras se juntan si las dos tienen significado: «swiss table», no «de c».
    juntas: palabras.slice(1).flatMap(({ forma }, primera): Junta[] => {
      const anterior = palabras[primera]?.forma ?? '';
      if (esPalabraVacia(anterior) || esPalabraVacia(forma)) return [];
      const candidatas = vocabulario.sinErratas(`${anterior}${forma}`, abierta(primera + 1));
      return candidatas.size > 0 ? [{ primera, candidatas }] : [];
    }),
  };
}
