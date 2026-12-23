// Una función en la representación intermedia de L, sin φ, leída de un texto.
export type Instruccion = {
  destino: string | null;
  operacion: string;
  operandos: string[];
  /** Solo en los saltos: adónde puede ir. */
  sigue: string[];
};
export type Bloque = { nombre: string; instrucciones: Instruccion[] };
export type Funcion = {
  nombre: string;
  parametros: string[];
  bloques: Bloque[];
};

const porComas = (texto: string): string[] =>
  texto
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t !== '');

/** Ni un número ni un lugar de la pila, que se escribe `[x]`. */
export const esVariable = (operando: string): boolean =>
  !/^(-?\d|\[)/.test(operando);

function leerInstruccion(linea: string): Instruccion {
  const [, destino = null, operacion = '', resto = ''] =
    /^(?:(\S+) = )?(\S+)\s*(.*)$/.exec(linea) ?? [];
  const partes = porComas(resto);
  const operandos =
    operacion === 'salta' ? 0 : operacion === 'si' ? 1 : partes.length;
  return {
    destino,
    operacion,
    operandos: partes.slice(0, operandos),
    sigue: partes.slice(operandos),
  };
}

export function leer(texto: string): Funcion {
  const [cabecera = '', ...lineas] = texto
    .split('\n')
    .map((linea) => linea.trim())
    .filter((linea) => linea !== '');
  const [, nombre = '', parametros = ''] =
    /^(\S+)\((.*)\)$/.exec(cabecera) ?? [];
  const bloques: Bloque[] = [];
  let bloque: Bloque = { nombre: 'entrada', instrucciones: [] };
  for (const linea of lineas) {
    const etiqueta = /^(\S+):$/.exec(linea)?.[1];
    if (etiqueta === undefined) {
      bloque.instrucciones.push(leerInstruccion(linea));
      continue;
    }
    if (bloque.instrucciones.length > 0) bloques.push(bloque);
    // A un bloque se puede caer desde el de arriba, sin salto escrito.
    const ultima = bloque.instrucciones.at(-1);
    if (ultima !== undefined && !esSalto(ultima))
      bloque.instrucciones.push({
        destino: null,
        operacion: 'salta',
        operandos: [],
        sigue: [etiqueta],
      });
    bloque = { nombre: etiqueta, instrucciones: [] };
  }
  bloques.push(bloque);
  return { nombre, parametros: porComas(parametros), bloques };
}

export const esSalto = ({ operacion }: Instruccion): boolean =>
  ['salta', 'si', 'devuelve'].includes(operacion);

export function escribirInstruccion(i: Instruccion): string {
  const resto = [...i.operandos, ...i.sigue].join(', ');
  const hace = `${i.operacion} ${resto}`.trim();
  return i.destino === null ? hace : `${i.destino} = ${hace}`;
}
