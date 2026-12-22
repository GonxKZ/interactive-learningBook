/**
 * Funciones pequeñas de C con una sola variable que puede quedarse sin valor. Del mismo árbol salen el
 * texto que lee el lector y lo que ocurre al ejecutarlo, así que no pueden decir cosas distintas.
 */
export interface Condicion {
  readonly variable: string;
  readonly signo: '<' | '>=' | '==';
  readonly valor: number;
  /** La comparación está dentro de otra función, y en el texto solo se ve la llamada. */
  readonly detras?: string;
}

export type Sentencia =
  | { readonly tipo: 'asigna'; readonly valor: number }
  /** Devuelve la variable. Si no tiene valor, aquí está el fallo. */
  | { readonly tipo: 'usa' }
  | { readonly tipo: 'devuelve'; readonly valor: number }
  /** Le da la dirección de la variable a otra función, que le escribe un valor o no. */
  | { readonly tipo: 'presta'; readonly a: string; readonly escribe: boolean }
  | {
      readonly tipo: 'si';
      readonly condicion: Condicion;
      readonly entonces: readonly Sentencia[];
      readonly sino: readonly Sentencia[];
    };

export interface Entrada {
  readonly nombre: string;
  /** Los valores que admite, los dos incluidos. */
  readonly desde: number;
  readonly hasta: number;
  /** El que usa quien la prueba una sola vez. */
  readonly prueba: number;
}

export interface Funcion {
  readonly id: string;
  readonly nombre: string;
  readonly variable: string;
  readonly entradas: readonly Entrada[];
  readonly cuerpo: readonly Sentencia[];
}

/** Lo que vale cada entrada en una ejecución. */
export type Valores = Readonly<Record<string, number>>;
export type Final = 'usa-sin-valor' | 'bien';

export function seCumple({ signo, valor }: Condicion, numero: number): boolean {
  if (signo === '<') return numero < valor;
  return signo === '==' ? numero === valor : numero >= valor;
}

/** Ejecuta la función. Llegar al final sin devolver nada también es acabar bien, para lo que se busca aquí. */
export function ejecutarFuncion({ cuerpo }: Funcion, valores: Valores): Final {
  let conValor = false;
  const ejecutar = (sentencias: readonly Sentencia[]): Final | null => {
    for (const sentencia of sentencias) {
      switch (sentencia.tipo) {
        case 'asigna':
          conValor = true;
          break;
        case 'presta':
          conValor ||= sentencia.escribe;
          break;
        case 'usa':
          return conValor ? 'bien' : 'usa-sin-valor';
        case 'devuelve':
          return 'bien';
        case 'si': {
          const { condicion, entonces, sino } = sentencia;
          const final = ejecutar(seCumple(condicion, valores[condicion.variable] ?? 0) ? entonces : sino);
          if (final !== null) return final;
        }
      }
    }
    return null;
  };
  return ejecutar(cuerpo) ?? 'bien';
}

function* todasLasEntradas(entradas: readonly Entrada[]): Generator<Valores> {
  const [primera, ...otras] = entradas;
  if (primera === undefined) {
    yield {};
    return;
  }
  for (let valor = primera.desde; valor <= primera.hasta; valor += 1) {
    for (const resto of todasLasEntradas(otras)) yield { [primera.nombre]: valor, ...resto };
  }
}

/** La primera entrada con la que se usa la variable sin valor, después de probarlas todas. */
export function entradaQueFalla(funcion: Funcion): Valores | null {
  for (const valores of todasLasEntradas(funcion.entradas)) {
    if (ejecutarFuncion(funcion, valores) === 'usa-sin-valor') return valores;
  }
  return null;
}

const SANGRIA = '    ';

export const escribirCondicion = ({ variable, signo, valor, detras }: Condicion): string =>
  detras === undefined ? `${variable} ${signo} ${valor}` : `${detras}(${variable})`;

function escribirSentencias(
  sentencias: readonly Sentencia[],
  variable: string,
  sangria: string,
): readonly string[] {
  return sentencias.flatMap((sentencia) => {
    switch (sentencia.tipo) {
      case 'asigna':
        return [`${sangria}${variable} = ${sentencia.valor};`];
      case 'usa':
        return [`${sangria}return ${variable};`];
      case 'devuelve':
        return [`${sangria}return ${sentencia.valor};`];
      case 'presta':
        return [`${sangria}${sentencia.a}(&${variable});`];
      case 'si': {
        const dentro = (rama: readonly Sentencia[]) => escribirSentencias(rama, variable, sangria + SANGRIA);
        return [
          `${sangria}if (${escribirCondicion(sentencia.condicion)}) {`,
          ...dentro(sentencia.entonces),
          ...(sentencia.sino.length === 0 ? [] : [`${sangria}} else {`, ...dentro(sentencia.sino)]),
          `${sangria}}`,
        ];
      }
    }
  });
}

/** El texto en C. */
export function escribirFuncion({ nombre, variable, entradas, cuerpo }: Funcion): string {
  const parametros = entradas.length === 0 ? 'void' : entradas.map((una) => `int ${una.nombre}`).join(', ');
  return [
    `int ${nombre}(${parametros}) {`,
    `${SANGRIA}int ${variable};`,
    ...escribirSentencias(cuerpo, variable, SANGRIA),
    '}',
  ].join('\n');
}
