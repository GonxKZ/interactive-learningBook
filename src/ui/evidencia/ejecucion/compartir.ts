/**
 * Los instantes de una ejecución se parecen mucho: de uno al siguiente cambia un dato y todo lo demás se repite.
 * Aquí se escribe cada cosa una vez y lo que la contiene la nombra por su número. Al leerlo, lo que era igual es
 * el mismo objeto, y comparar dos instantes es comparar referencias.
 */
type Suelto = string | number | boolean | null;

export interface Compartido {
  /** Las claves de cada clase de objeto. */
  readonly formas: readonly (readonly string[])[];
  /**
   * Cada pieza va después de las que lleva dentro; la última es el valor entero. Una lista de números es algo
   * compuesto: primero su forma, o -1 si es una lista, y luego los números de sus partes.
   */
  readonly piezas: readonly (Suelto | readonly number[])[];
}

const LISTA = -1;

export function compartir(valor: unknown): Compartido {
  const formas: (readonly string[])[] = [];
  const piezas: (Suelto | readonly number[])[] = [];
  const numeros = new Map<string, number>();

  const apuntar = <P>(lugar: P[], clave: string, pieza: P): number => {
    const visto = numeros.get(clave);
    if (visto !== undefined) return visto;
    lugar.push(pieza);
    numeros.set(clave, lugar.length - 1);
    return lugar.length - 1;
  };
  const compuesta = (partes: readonly number[]): number =>
    apuntar(piezas, `compuesta ${partes.join()}`, partes);

  const guardar = (cosa: unknown): number => {
    if (Array.isArray(cosa)) return compuesta([LISTA, ...cosa.map(guardar)]);
    if (typeof cosa === 'object' && cosa !== null) {
      const campos = Object.entries(cosa).filter(([, campo]) => campo !== undefined);
      const claves = campos.map(([clave]) => clave);
      const forma = apuntar(formas, `forma ${JSON.stringify(claves)}`, claves);
      return compuesta([forma, ...campos.map(([, campo]) => guardar(campo))]);
    }
    if (typeof cosa !== 'string' && typeof cosa !== 'number' && typeof cosa !== 'boolean' && cosa !== null) {
      throw new TypeError(`Esto no se puede escribir en JSON: ${typeof cosa}`);
    }
    return apuntar(piezas, `suelta ${JSON.stringify(cosa)}`, cosa);
  };
  guardar(valor);
  return { formas, piezas };
}

export function repartir({ formas, piezas }: Compartido): unknown {
  const hechas: unknown[] = [];
  for (const pieza of piezas) {
    if (typeof pieza !== 'object' || pieza === null) {
      hechas.push(pieza);
      continue;
    }
    const [forma = LISTA, ...partes] = pieza;
    const valores = partes.map((numero) => hechas[numero]);
    hechas.push(
      forma === LISTA
        ? valores
        : Object.fromEntries((formas[forma] ?? []).map((clave, lugar) => [clave, valores[lugar]])),
    );
  }
  return hechas.at(-1);
}

export const esCompartido = (valor: unknown): valor is Compartido =>
  typeof valor === 'object' && valor !== null && 'formas' in valor && 'piezas' in valor;
