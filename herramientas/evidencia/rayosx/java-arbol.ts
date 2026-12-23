/** El árbol que escribe `ArbolDeJava.java`: lo que hay en un archivo de Java, según el analizador de javac. */

export interface NodoDeJava {
  /** El nombre que le da javac: `METHOD_INVOCATION`, `IDENTIFIER`… */
  readonly clase: string;
  /** Lo que es para el nodo que lo contiene, si hace falta distinguirlo: el argumento de una llamada, el valor de una variable… */
  readonly papel: string;
  readonly desde: number;
  readonly hasta: number;
  /** Dónde acaba lo que va delante de su bloque; `null` si no abre ninguno. */
  readonly cabecera: number | null;
  readonly nombre: string;
  readonly hijos: readonly NodoDeJava[];
}

interface EnObras extends NodoDeJava {
  readonly hijos: EnObras[];
}

export function leerArbolDeJava(texto: string): readonly NodoDeJava[] {
  const raices: EnObras[] = [];
  const abiertos: EnObras[] = [];
  for (const linea of texto.split('\n')) {
    if (linea === '') continue;
    const [dentroDe, clase = '', papel = '', desde, hasta, cabecera, nombre = ''] = linea.split('\t');
    const nodo: EnObras = {
      clase,
      papel,
      desde: Number(desde),
      hasta: Number(hasta),
      cabecera: Number(cabecera) < 0 ? null : Number(cabecera),
      nombre,
      hijos: [],
    };
    abiertos.length = Number(dentroDe);
    (abiertos.at(-1)?.hijos ?? raices).push(nodo);
    abiertos.push(nodo);
  }
  return raices;
}

export const conSusHijos = (nodo: NodoDeJava): readonly NodoDeJava[] => [
  nodo,
  ...nodo.hijos.flatMap(conSusHijos),
];
