/**
 * De quién es cada instrucción que ptxas pone por su cuenta.
 *
 * La barrera que acompaña a un «release», la cita de los hilos que se separan o una comparación hecha con dos no salen
 * de una sola instrucción del PTX. ptxas no apunta su línea, y nvdisasm las sitúa en la de la instrucción anterior o en
 * la que hayan copiado de una vecina. Aquí se busca la suya por lo que hace cada una. Todas las reglas salen de
 * compilar un kernel que las necesita, y los que hay en `_pruebas/cuda/prestadas` lo comprueban.
 */
export interface LineaDeSass {
  readonly clase: 'funcion' | 'etiqueta' | 'instruccion';
  readonly texto: string;
  /** El nombre de la función o de la etiqueta. */
  readonly nombre: string | null;
  /** La línea del PTX de la que sale. `null` si no se sabe. */
  readonly deLaLinea: number | null;
  /** Si nvdisasm lo dice justo delante de ella. Si no, le ha quedado la línea de la anterior. */
  readonly propia: boolean;
}

const NOMBRE = /^\/\*\w+\*\/\s+(?:@!?\w+\s+)?(\w+(?:\.IVALL)?)(.*)$/u;
const nombreDe = ({ texto }: LineaDeSass): string => NOMBRE.exec(texto)?.[1] ?? '';
const operandosDe = ({ texto }: LineaDeSass): string => NOMBRE.exec(texto)?.[2] ?? '';
/** El registro donde se apuntan los hilos que se tienen que esperar. */
const citaDe = (una: LineaDeSass): string | undefined => /\bB\d+\b/u.exec(operandosDe(una))?.[0];
const PREDICADO = /\bU?P\d\b/gu;

/** Lo que lee o escribe la memoria que ven otros hilos. */
const esAcceso = (una: LineaDeSass): boolean => /^(?:(?:LD|ST|ATOM)[GS]?|RED)$/u.test(nombreDe(una));

/* — En el PTX ————————————————————————————————————————————————————————————————— */

const VALLA = /^\s*(?:fence|membar)\b/u;
const SUELTA = /\.(?:release|acq_rel)\b/u;
const RECOGE = /\.(?:acquire|acq_rel)\b/u;
/** Para nada de esto hace falta comparar. */
const NO_COMPARA =
  /^\s*(?:@!?%\w+\s+)?(?:mov|ld|st|cvta?|add|sub|mul|mad|fma|and|or|xor|not|shl|shr|bar|membar|fence)\b/u;

/** Las líneas de una función, cada una con la que le toca en el PTX. */
function enUnaFuncion(suyas: readonly LineaDeSass[], ptx: readonly string[]): readonly LineaDeSass[] {
  const enElPtx = ({ deLaLinea }: LineaDeSass): string => ptx[(deLaLinea ?? 0) - 1] ?? '';
  const detrasDe = (una: LineaDeSass): readonly LineaDeSass[] => suyas.slice(suyas.indexOf(una) + 1);
  const delanteDe = (una: LineaDeSass): readonly LineaDeSass[] =>
    suyas.slice(0, suyas.indexOf(una)).toReversed();

  /**
   * El salto por el que se pueden separar los hilos: el que lleva hasta donde se esperan. Si no hay ninguno es un bucle
   * que se hace siempre una vez, y entonces es el que lo repite, el último que hay delante.
   */
  function saltoQueSepara(bssy: LineaDeSass): LineaDeSass | undefined {
    const detras = detrasDe(bssy);
    const espera = detras.findIndex((otra) => nombreDe(otra) === 'BSYNC' && citaDe(otra) === citaDe(bssy));
    const dentro = detras.slice(0, Math.max(espera, 0));
    const ultima = dentro.findLastIndex(({ clase }) => clase === 'instruccion');
    const etiquetas = dentro.slice(ultima + 1).map(({ nombre }) => `(${nombre ?? ''})`);
    const saltos = dentro.filter((otra) => nombreDe(otra) === 'BRA');
    return saltos.find(({ texto }) => etiquetas.some((una) => texto.includes(una))) ?? saltos.at(-1);
  }

  /** Quien usa el predicado que deja una comparación. */
  function quienLaUsa(comparacion: LineaDeSass): LineaDeSass | undefined {
    const [suyo] = operandosDe(comparacion).match(PREDICADO) ?? [];
    return detrasDe(comparacion).find(({ texto }) =>
      (texto.match(PREDICADO) ?? []).some((otro) => otro === suyo),
    );
  }

  function lineaDe(una: LineaDeSass | undefined): number | null {
    if (una === undefined) return null;
    switch (nombreDe(una)) {
      // La primera no hace nada, y la segunda cede el turno. No hay ninguna sentencia que las pida.
      case 'NOP':
      case 'YIELD':
        return null;
      // La de una valla sí lleva su línea. Si no la lleva, es del acceso que tiene detrás.
      case 'MEMBAR': {
        const acceso = una.propia ? undefined : detrasDe(una).find(esAcceso);
        return acceso !== undefined && SUELTA.test(enElPtx(acceso)) ? acceso.deLaLinea : una.deLaLinea;
      }
      case 'ERRBAR':
        return lineaDe(delanteDe(una).find((otra) => nombreDe(otra) === 'MEMBAR'));
      // Tira lo que haya quedado viejo en la L1: por la valla o por la lectura que tenga delante.
      case 'CCTL.IVALL': {
        const porQuien = delanteDe(una).find((otra) => {
          const suya = enElPtx(otra);
          return VALLA.test(suya) || (esAcceso(otra) && RECOGE.test(suya));
        });
        return porQuien?.deLaLinea ?? null;
      }
      case 'BSSY':
        return lineaDe(saltoQueSepara(una));
      case 'BSYNC':
        return lineaDe(
          delanteDe(una).find((otra) => nombreDe(otra) === 'BSSY' && citaDe(otra) === citaDe(una)),
        );
      default: {
        const perdida = !una.propia && /SETP2?$/u.test(nombreDe(una)) && NO_COMPARA.test(enElPtx(una));
        return perdida ? lineaDe(quienLaUsa(una)) : una.deLaLinea;
      }
    }
  }

  return suyas.map((una) => (una.clase === 'instruccion' ? { ...una, deLaLinea: lineaDe(una) } : una));
}

export function conSuLinea(sass: readonly LineaDeSass[], ptx: readonly string[]): readonly LineaDeSass[] {
  const cabeceras = sass.flatMap(({ clase }, lugar) => (clase === 'funcion' ? [lugar] : []));
  return [0, ...cabeceras].flatMap((desde, cual) => enUnaFuncion(sass.slice(desde, cabeceras[cual]), ptx));
}
