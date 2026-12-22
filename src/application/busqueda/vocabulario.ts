/**
 * El vocabulario del libro: qué palabras suyas puede ser cada una de las que escribe el lector.
 *
 * Una palabra escrita puede ser la misma del libro, la misma con otra terminación, su principio, dos del
 * libro seguidas («lockfree» por «lock-free»), una abreviatura («vtable» por «virtual table») o una errata.
 */
import { distanciaAlPrincipio, distanciaHasta } from './distancia.ts';
import { conMemoria } from './memoria.ts';
import { raizDe } from './texto.ts';

/** Cuánto se parece una palabra del libro a una de la consulta. 1 es la misma. */
export const PARECIDO = {
  igual: 1,
  /** «swiss table» y «SwissTable», «lockfree» y «lock-free». */
  junta: 0.95,
  /** «líneas» y «línea», «falso» y «false». */
  raiz: 0.9,
  /** «table» dentro de «SwissTable». */
  parte: 0.8,
  /** «virt» camino de «virtual»: de aquí a 0.9, según lo que falte por escribir. */
  empezada: 0.7,
  /** «vtable» por «virtual table». */
  abreviada: 0.6,
  /** «lamprot» por «lamport». */
  errata: 0.6,
  /** Solo en palabras largas: «compartcion» por «comparticion». */
  dosErratas: 0.45,
  /** Una errata en lo que todavía se está escribiendo: «virtaul» camino de «virtualización». */
  errataEmpezada: 0.5,
} as const;

/** Desde aquí, la palabra cuenta como el mismo nombre: igual, junta o con otra terminación. */
export const COMO_IGUAL = PARECIDO.raiz;

/** Hasta cuántas letras iniciales se reconocen en una abreviatura: «vtable», «rbtree». */
const MAS_INICIALES = 3;
/** Y cuántas letras tiene que tener al menos la palabra que las sigue: «vptr». */
const MENOS_LETRAS_ABREVIADAS = 3;
/** Con menos letras no se buscan erratas: casi cualquier palabra corta se parece a otra. */
const LARGO_CON_ERRATA = 3;
/** Desde este largo, lo que se está escribiendo se busca también, con una errata, como principio de palabra. */
const LARGO_CON_ERRATA_AL_EMPEZAR = 4;
/** Desde este largo se admiten dos erratas. */
const LARGO_CON_DOS_ERRATAS = 8;
/**
 * Con menos letras, lo que se está escribiendo solo busca nombres que empiezan así (y la palabra exacta,
 * esté donde esté). Una o dos letras empiezan miles de palabras: buscarlas dentro de todo casi nunca es lo
 * que se quiere.
 */
const LETRAS_PARA_BUSCAR_DENTRO = 3;
/** Cuántas palabras leídas se guardan entre una pulsación y la siguiente. */
const PALABRAS_EN_MEMORIA = 256;

/** Palabras del vocabulario, por su número, y cuánto se parece cada una a lo escrito. */
export type Candidatas = ReadonlyMap<number, number>;

/** Todo lo que una palabra escrita puede ser en el libro. No depende del resto de la consulta. */
export interface Lectura {
  /** Está a medio escribir y tiene tan pocas letras que solo busca nombres que empiezan así. */
  readonly corta: boolean;
  readonly candidatas: Candidatas;
  /** Puede ser dos palabras del libro seguidas: «lockfree» → «lock», «free». */
  readonly partidas: readonly (readonly [number, number])[];
  /** Puede ser unas iniciales y la palabra que las sigue: «vtable» → «v», «table». */
  readonly abreviaturas: readonly { readonly iniciales: string; readonly resto: Candidatas }[];
}

export interface Vocabulario {
  /** Lo que puede ser una palabra. `abierta`, si todavía se está escribiendo. */
  readonly leer: (forma: string, abierta: boolean) => Lectura;
  /** Lo mismo sin contar erratas, abreviaturas ni palabras partidas. */
  readonly sinErratas: (forma: string, abierta: boolean) => Candidatas;
}

const alfabetico = (una: string, otra: string): number => (una < otra ? -1 : 1);

/**
 * Las letras de una palabra, una por cifra binaria. Cada errata cambia como mucho una, así que con dos sumas
 * se descarta casi todo el vocabulario sin contar la distancia letra a letra.
 */
function letrasDe(forma: string): number {
  let letras = 0;
  for (let i = 0; i < forma.length; i += 1) letras |= 1 << (forma.charCodeAt(i) & 31);
  return letras;
}

/** Si quitando `tope` letras no queda ninguna: `n & (n - 1)` quita una. */
function caben(letras: number, tope: number): boolean {
  let quedan = letras;
  for (let quitada = 0; quitada < tope; quitada += 1) quedan &= quedan - 1;
  return quedan === 0;
}

function agrupar<Clave>(formas: readonly string[], clave: (forma: string) => Clave): Map<Clave, number[]> {
  const grupos = new Map<Clave, number[]>();
  formas.forEach((forma, numero) => {
    const suya = clave(forma);
    const grupo = grupos.get(suya);
    if (grupo === undefined) grupos.set(suya, [numero]);
    else grupo.push(numero);
  });
  return grupos;
}

/** `formas` son las palabras del libro, plegadas y sin repetir; el número de cada una es su posición. */
export function crearVocabulario(formas: readonly string[]): Vocabulario {
  const numeros = new Map(formas.map((forma, numero) => [forma, numero]));
  const porRaiz = agrupar(formas, raizDe);
  const porLargo = agrupar(formas, ({ length }) => length);
  const porInicial = agrupar(formas, (forma) => forma.charAt(0));
  const letras = Int32Array.from(formas, letrasDe);
  const ordenadas = [...numeros].sort(([una], [otra]) => alfabetico(una, otra));

  /** Dónde está, o estaría, la primera palabra que no va antes que la escrita. */
  function primeraDesde(escrito: string): number {
    let bajo = 0;
    let alto = ordenadas.length;
    while (bajo < alto) {
      const medio = (bajo + alto) >> 1;
      if ((ordenadas[medio]?.[0] ?? '') < escrito) bajo = medio + 1;
      else alto = medio;
    }
    return bajo;
  }

  function sinErratas(forma: string, abierta: boolean): Map<number, number> {
    const candidatas = new Map<number, number>();
    // De menos a más parecida: lo último que se anota de cada una es lo mejor.
    if (abierta) {
      for (let i = primeraDesde(forma); ordenadas[i]?.[0].startsWith(forma) === true; i += 1) {
        const [suya = '', numero = 0] = ordenadas[i] ?? [];
        candidatas.set(numero, PARECIDO.empezada + (0.2 * forma.length) / suya.length);
      }
    }
    for (const numero of porRaiz.get(raizDe(forma)) ?? []) candidatas.set(numero, PARECIDO.raiz);
    const igual = numeros.get(forma);
    if (igual !== undefined) candidatas.set(igual, PARECIDO.igual);
    return candidatas;
  }

  function conErratas(forma: string, abierta: boolean): Map<number, number> {
    const candidatas = new Map<number, number>();
    const escritas = letrasDe(forma);
    /** Las letras escritas que una palabra del libro no tiene. */
    const sobran = (numero: number): number => escritas & ~(letras[numero] ?? 0);
    if (abierta && forma.length >= LARGO_CON_ERRATA_AL_EMPEZAR) {
      for (const numero of porInicial.get(forma.charAt(0)) ?? []) {
        if (!caben(sobran(numero), 1)) continue;
        if (distanciaAlPrincipio(forma, formas[numero] ?? '', 1) === 1)
          candidatas.set(numero, PARECIDO.errataEmpezada);
      }
    }
    const tope = forma.length >= LARGO_CON_DOS_ERRATAS ? 2 : 1;
    for (let largo = forma.length - tope; largo <= forma.length + tope; largo += 1) {
      for (const numero of porLargo.get(largo) ?? []) {
        if (!caben(sobran(numero), tope)) continue;
        const erratas = distanciaHasta(forma, formas[numero] ?? '', tope);
        if (erratas === 1) candidatas.set(numero, PARECIDO.errata);
        // Pasado el tope, la distancia solo dice «más de `tope`»: un 2 con tope 1 no son dos erratas.
        else if (erratas === 2 && tope === 2 && !candidatas.has(numero))
          candidatas.set(numero, PARECIDO.dosErratas);
      }
    }
    return candidatas;
  }

  /**
   * Las erratas solo se buscan si lo escrito no es ninguna palabra del libro, ni otra forma de una, ni el
   * principio de ninguna: quien escribe una palabra que existe la ha escrito bien («pila» no es «fila»), y
   * buscar las erratas de cada palabra es lo que más cuesta. Las cifras tampoco las admiten: 1978 no es 1968.
   */
  function candidatasDe(forma: string, abierta: boolean, conCifras: boolean): Candidatas {
    const candidatas = sinErratas(forma, abierta);
    if (candidatas.size > 0 || conCifras || forma.length < LARGO_CON_ERRATA) return candidatas;
    return conErratas(forma, abierta);
  }

  function leer(forma: string, abierta: boolean): Lectura {
    const conCifras = /\p{N}/u.test(forma);
    const partidas = Array.from(forma, (_, corte): readonly [number, number] | null => {
      const primera = numeros.get(forma.slice(0, corte));
      const segunda = numeros.get(forma.slice(corte));
      return corte < 2 || corte > forma.length - 2 || primera === undefined || segunda === undefined
        ? null
        : [primera, segunda];
    }).filter((partida) => partida !== null);
    const cuantasIniciales = conCifras ? 0 : Math.min(MAS_INICIALES, forma.length - MENOS_LETRAS_ABREVIADAS);
    const abreviaturas = Array.from({ length: Math.max(0, cuantasIniciales) }, (_, cual) => ({
      iniciales: forma.slice(0, cual + 1),
      resto: sinErratas(forma.slice(cual + 1), abierta),
    })).filter(({ resto }) => resto.size > 0);
    return {
      corta: abierta && forma.length < LETRAS_PARA_BUSCAR_DENTRO,
      candidatas: candidatasDe(forma, abierta, conCifras),
      partidas,
      abreviaturas,
    };
  }

  const leerAbierta = conMemoria((forma) => leer(forma, true), PALABRAS_EN_MEMORIA);
  const leerCerrada = conMemoria((forma) => leer(forma, false), PALABRAS_EN_MEMORIA);
  return {
    leer: (forma, abierta) => (abierta ? leerAbierta(forma) : leerCerrada(forma)),
    sinErratas,
  };
}
