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
/** Detrás de ella no se sigue por la de debajo. Con un predicado, delante o detrás, unos hilos la hacen y otros no. */
const SE_VA = /^\/\*\w+\*\/\s+(?:(?:BRA|JMP) `\(|EXIT ;|(?:BRX|RET)\b)/u;

/** Lo que lee o escribe la memoria que ven otros hilos. */
const esAcceso = (una: LineaDeSass): boolean => /^(?:(?:LD|ST|ATOM)[GS]?|RED)$/u.test(nombreDe(una));

/* — En el PTX ————————————————————————————————————————————————————————————————— */

const VALLA = /^\s*(?:fence|membar)\b/u;
const SUELTA = /\.(?:release|acq_rel)\b/u;
const RECOGE = /\.(?:acquire|acq_rel)\b/u;
/** Para nada de esto hace falta comparar. */
const NO_COMPARA =
  /^\s*(?:@!?%\w+\s+)?(?:mov|ld|st|cvta?|add|sub|mul|mad|fma|and|or|xor|not|shl|shr|bar|membar|fence)\b/u;

/**
 * A la que no trae línea le queda la de encima. Si entre las dos hay un salto que se hace siempre, la de encima es de otra
 * rama. Entonces vale la de la primera de su bloque que la traiga.
 */
const sinLaDeOtraRama = (suyas: readonly LineaDeSass[]): readonly LineaDeSass[] =>
  suyas.map((una, lugar) => {
    if (una.clase !== 'instruccion' || una.propia) return una;
    const quienLaTrae = Math.max(
      suyas.slice(0, lugar).findLastIndex(({ propia }) => propia),
      0,
    );
    if (!suyas.slice(quienLaTrae, lugar).some(({ texto }) => SE_VA.test(texto))) return una;
    const desdeAqui = suyas.slice(lugar);
    const final = desdeAqui.findIndex(({ texto }) => SE_VA.test(texto));
    const bloque = desdeAqui.slice(0, final === -1 ? undefined : final + 1);
    return { ...una, deLaLinea: bloque.find(({ propia }) => propia)?.deLaLinea ?? null };
  });

/** Las líneas de una función, cada una con la que le toca en el PTX. */
function enUnaFuncion(leidas: readonly LineaDeSass[], ptx: readonly string[]): readonly LineaDeSass[] {
  const suyas = sinLaDeOtraRama(leidas);
  const enElPtx = ({ deLaLinea }: LineaDeSass): string => ptx[(deLaLinea ?? 0) - 1] ?? '';
  const detrasDe = (una: LineaDeSass): readonly LineaDeSass[] => suyas.slice(suyas.indexOf(una) + 1);
  const delanteDe = (una: LineaDeSass): readonly LineaDeSass[] =>
    suyas.slice(0, suyas.indexOf(una)).toReversed();

  const lugarDe = new Map(suyas.map(({ nombre }, lugar) => [nombre, lugar]));
  /** Por dónde puede seguir un hilo: por la de debajo, por donde lleve el salto o por las dos. */
  function sigue(lugar: number): readonly number[] {
    const una = suyas[lugar];
    if (una === undefined) return [];
    const lleva = nombreDe(una) === 'BRA' ? /`\(([^)]+)\)/u.exec(una.texto)?.[1] : undefined;
    const destino = lleva === undefined ? undefined : lugarDe.get(lleva);
    return [...(destino === undefined ? [] : [destino]), ...(SE_VA.test(una.texto) ? [] : [lugar + 1])];
  }

  /** Todo lo que puede hacer un hilo desde un sitio hasta que llega adonde se esperan. */
  function caminoDesde(principio: number, llegada: number, bsync: number): ReadonlySet<number> {
    const hechas = new Set<number>();
    const quedan = [principio];
    for (const lugar of quedan) {
      if (hechas.has(lugar) || (lugar >= llegada && lugar <= bsync)) continue;
      hechas.add(lugar);
      quedan.push(...sigue(lugar));
    }
    return hechas;
  }

  /**
   * El salto por el que se separan los hilos: el primero cuyos dos caminos no se juntan hasta donde se esperan. Si no hay
   * ninguno, porque de un bucle se sale por varios sitios, el último.
   */
  function saltoQueSepara(bssy: LineaDeSass): LineaDeSass | undefined {
    const principio = suyas.indexOf(bssy);
    const bsync = suyas.findIndex(
      (otra, lugar) => lugar > principio && nombreDe(otra) === 'BSYNC' && citaDe(otra) === citaDe(bssy),
    );
    if (bsync === -1) return undefined;
    // Se llega a la cita, o a una de las etiquetas que tiene justo encima.
    const llegada = suyas.slice(0, bsync).findLastIndex(({ clase }) => clase !== 'etiqueta') + 1;
    const saltos = suyas
      .slice(principio, bsync)
      .filter((otra) => nombreDe(otra) === 'BRA' && !SE_VA.test(otra.texto));
    const separa = (salto: LineaDeSass): boolean => {
      const [uno, otro] = sigue(suyas.indexOf(salto)).map((lugar) => caminoDesde(lugar, llegada, bsync));
      return uno !== undefined && otro !== undefined && !uno.values().some((lugar) => otro.has(lugar));
    };
    return saltos.find(separa) ?? saltos.at(-1);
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
