// La representación intermedia de L, leída de un texto y escrita en él.
// Las líneas que pueden parar el programa acaban en @ y su línea en L.

// region: tipos
export type Instruccion = {
  destino: string | null;
  operacion: string;
  operandos: string[];
  /** Solo en una phi: de qué bloque viene cada operando. */
  vienen: string[];
  /** La línea de L en la que falla, si puede fallar. */
  falla: string | null;
};
export type Final =
  | { clase: 'salta'; a: string }
  | { clase: 'si'; condicion: string; cierto: string; falso: string }
  | { clase: 'devuelve'; valor: string };
export type Bloque = {
  nombre: string;
  instrucciones: Instruccion[];
  final: Final;
};
export type Funcion = {
  nombre: string;
  parametros: string[];
  bloques: Bloque[];
};
// endregion

const porComas = (texto: string): string[] =>
  texto.trim() === '' ? [] : texto.split(',').map((t) => t.trim());

export const esVariable = (operando: string): boolean =>
  !/^-?\d/.test(operando) && operando !== 'indefinido';

/** Los nombres que hay que renombrar: todos, salvo los `%` de un solo uso. */
export function variablesDe({
  parametros,
  bloques,
}: Funcion): Set<string> {
  const variables = new Set(parametros);
  const vistos = new Set<string>();
  for (const { instrucciones } of bloques)
    for (const { destino } of instrucciones) {
      if (destino === null) continue;
      if (!destino.startsWith('%') || vistos.has(destino))
        variables.add(destino);
      vistos.add(destino);
    }
  return variables;
}

function leerFinal(linea: string): Final | null {
  const [, palabra = '', resto = ''] = /^(\S+)\s*(.*)$/.exec(linea) ?? [];
  const [uno = '', dos = '', tres = ''] = porComas(resto);
  if (palabra === 'salta') return { clase: 'salta', a: uno };
  if (palabra === 'devuelve') return { clase: 'devuelve', valor: uno };
  if (palabra !== 'si') return null;
  return { clase: 'si', condicion: uno, cierto: dos, falso: tres };
}

function leerInstruccion(linea: string): Instruccion {
  const [cuenta = '', falla = null] = linea.split(' @');
  const [, destino = null, operacion = '', resto = ''] =
    /^(?:(\S+) = )?(\S+)\s*(.*)$/.exec(cuenta) ?? [];
  const partes = porComas(resto);
  if (operacion !== 'phi')
    return { destino, operacion, operandos: partes, vienen: [], falla };
  const parejas = partes.map((parte) => parte.split(': '));
  return {
    destino,
    operacion,
    operandos: parejas.map(([, valor = '']) => valor),
    vienen: parejas.map(([bloque = '']) => bloque),
    falla,
  };
}

// region: partir
export function partir(lineas: string[]): Bloque[] {
  const bloques: Bloque[] = [];
  let nombre = 'entrada';
  let suyas: Instruccion[] = [];
  let abierto = true;
  const cierra = (final: Final): void => {
    // Detrás de un salto y sin etiqueta no llega nadie: se tira.
    if (abierto) bloques.push({ nombre, instrucciones: suyas, final });
    suyas = [];
    abierto = false;
  };
  for (const linea of lineas) {
    const etiqueta = /^(\S+):$/.exec(linea)?.[1];
    const final = leerFinal(linea);
    if (etiqueta !== undefined) {
      // Aquí se llega cayendo desde arriba: se escribe el salto.
      if (abierto) cierra({ clase: 'salta', a: etiqueta });
      nombre = etiqueta;
      abierto = true;
    } else if (final !== null) cierra(final);
    else suyas.push(leerInstruccion(linea));
  }
  return bloques;
}
// endregion

export function leer(texto: string): Funcion {
  const [cabecera = '', ...lineas] = texto
    .split('\n')
    .map((linea) => linea.trim())
    .filter((linea) => linea !== '');
  const [, nombre = '', parametros = ''] =
    /^(\S+)\((.*)\)$/.exec(cabecera) ?? [];
  // La primera etiqueta no hace falta: al primer bloque se entra siempre.
  if (lineas[0] === 'entrada:') lineas.shift();
  return {
    nombre,
    parametros: porComas(parametros),
    bloques: partir(lineas),
  };
}

export function escribirInstruccion(i: Instruccion): string {
  const usa = i.operandos.map((operando, lugar) =>
    i.operacion === 'phi' ? `${i.vienen[lugar]}: ${operando}` : operando,
  );
  const cuenta = `${i.operacion} ${usa.join(', ')}`.trim();
  const hace = i.falla === null ? cuenta : `${cuenta} @${i.falla}`;
  return i.destino === null ? hace : `${i.destino} = ${hace}`;
}

export function escribirFinal(final: Final): string {
  if (final.clase === 'salta') return `salta ${final.a}`;
  if (final.clase === 'devuelve') return `devuelve ${final.valor}`;
  return `si ${final.condicion}, ${final.cierto}, ${final.falso}`;
}

export function escribir({
  nombre,
  parametros,
  bloques,
}: Funcion): string {
  const partes = bloques.map((bloque) =>
    [
      `${bloque.nombre}:`,
      ...bloque.instrucciones.map((i) => `  ${escribirInstruccion(i)}`),
      `  ${escribirFinal(bloque.final)}`,
    ].join('\n'),
  );
  return [`${nombre}(${parametros.join(', ')})`, ...partes].join('\n');
}
