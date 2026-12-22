/**
 * Todo lo que se sabe de un texto: su análisis, lo que declara, sus frases y el momento de cada cosa.
 *
 * Se calcula una vez por texto y se guarda, porque cada paso y cada pieza de la mesa lo consultan. Es una
 * función pura del texto y del lenguaje, así que guardarla no cambia ninguna respuesta.
 */
import { analizar } from '../comun/analizador.ts';
import type { Analisis } from '../comun/analizador.ts';
import { hijosDe } from '../comun/arbol.ts';
import type { Declarador, IdNodo } from '../comun/arbol.ts';
import { fraseDe, fraseDeParametro } from '../comun/frase.ts';
import type { Fragmento } from '../comun/frase.ts';
import type { ErrorDeAnalisis, Lenguaje } from '../comun/lexico.ts';
import { entender } from '../comun/significado.ts';
import type { Declarado, ErrorDeSignificado, Lectura, Significado } from '../comun/significado.ts';

export interface NombreEstudiado {
  readonly declarado: Declarado;
  readonly frase: readonly Fragmento[];
  /** Paso en el que se conoce el tipo entero. */
  readonly pasoDelTipo: number;
}

export interface Estudio {
  readonly analisis: Analisis;
  readonly nombres: readonly NombreEstudiado[];
  readonly errores: readonly (ErrorDeSignificado & { readonly paso: number })[];
  readonly hijos: ReadonlyMap<IdNodo, readonly IdNodo[]>;
  /** Lo que es cada parámetro, con palabras, por su nodo. */
  readonly parametros: ReadonlyMap<IdNodo, string>;
  readonly clases: Clases;
}

/** Lo que al final del texto se sabe de sus clases. */
export type Clases = Pick<Significado, 'completas' | 'candados'>;

const GUARDADOS = 64;
const guardados = new Map<string, Estudio>();

export function estudiar(texto: string, lenguaje: Lenguaje): Estudio {
  const clave = `${lenguaje} ${texto}`;
  const guardado = guardados.get(clave);
  if (guardado !== undefined) return guardado;
  const nuevo = calcular(texto, lenguaje);
  const [primera] = guardados.keys();
  if (guardados.size >= GUARDADOS && primera !== undefined) guardados.delete(primera);
  guardados.set(clave, nuevo);
  return nuevo;
}

function calcular(texto: string, lenguaje: Lenguaje): Estudio {
  const analisis = analizar(texto, lenguaje);
  const { declarados, errores, completas, candados } = entender(analisis);
  const { pasos, simbolos, nodos } = analisis;
  const nombres = declarados.map((declarado) => ({
    declarado,
    frase: fraseDe(declarado, analisis),
    pasoDelTipo: pasos.findIndex(
      ({ clase, nodo }) => clase === 'fin-de-declarador' && nodo === declarado.lectura.nodo,
    ),
  }));
  // Un error se ve en el primer paso en el que ya se ha leído todo lo que señala.
  let leido = 0;
  const alcance = pasos.map((paso) => {
    for (const indice of paso.simbolos) leido = Math.max(leido, simbolos[indice]?.hasta ?? 0);
    return {
      leido,
      cierra: ['fin-de-declarador', 'fin-de-sentencia', 'inicializador'].includes(paso.clase),
    };
  });
  const parametros = new Map<IdNodo, string>();
  const recorrer = ({ capas }: Lectura): void => {
    for (const capa of capas) {
      if (capa.clase !== 'funcion') continue;
      for (const parametro of capa.parametros) {
        parametros.set(parametro.nodo, fraseDeParametro(parametro, analisis));
        recorrer(parametro.lectura);
      }
      if (capa.retornoFinal !== null) recorrer(capa.retornoFinal);
    }
  };
  for (const { lectura } of declarados) recorrer(lectura);
  return {
    analisis,
    nombres,
    parametros,
    clases: { completas, candados },
    errores: errores.map((error) => {
      const [enSuPaso] = [...analisis.fallos].find(([, fallo]) => esElMismo(fallo, error)) ?? [];
      const alCerrar = alcance.findIndex(({ leido: hasta, cierra }) => cierra && hasta >= error.hasta);
      return { ...error, paso: enSuPaso ?? (alCerrar === -1 ? pasos.length - 1 : alCerrar) };
    }),
    hijos: new Map(Object.values(nodos).map((nodo) => [nodo.id, hijosDe(nodo).map(({ id }) => id)])),
  };
}

/** Dos errores en el mismo sitio y con el mismo mensaje son el mismo. */
const esElMismo = (uno: ErrorDeAnalisis, otro: ErrorDeAnalisis): boolean =>
  uno.desde === otro.desde && uno.hasta === otro.hasta && uno.mensaje === otro.mensaje;

/** El último nombre que declara el texto: el que se lee, se escribe o se desmonta en la mesa. */
export const ultimoNombre = ({ nombres }: Estudio): NombreEstudiado | null => nombres.at(-1) ?? null;

/** El declarador de un nombre declarado, sea una variable o un alias. */
export function declaradorDe({ analisis }: Estudio, { lectura }: Declarado): Declarador | null {
  const nodo = analisis.nodos[lectura.nodo];
  return nodo?.regla === 'declarador-completo' || nodo?.regla === 'id-de-tipo' ? nodo.declarador : null;
}
