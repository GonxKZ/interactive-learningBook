/** Las instrucciones que ejecuta el motor, buscadas en orden en el código de los compiladores. */
import { TIPOS_DE_FIGURA } from '#dominio/laboratorios/lab06/comun/figuras.ts';
import { motor } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/motor.ts';
import type { Orden } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/tipos.ts';
import type { Variante } from './casos.ts';

/** Las instrucciones de cada función, por el nombre corto que le da la mesa. */
export type Codigo = Readonly<Record<string, readonly string[]>>;

const REGISTRO = /\b(?:r(?:[a-ds][xpi]|\d+d?|[sd]i|[sb]p)|e(?:[a-d]x|[sd]i)|xmm\d+)\b/gu;

/**
 * C2 reparte los registros según lo que haya alrededor del bucle, y la JVM coloca las clases y el código en
 * un sitio distinto en cada ejecución. En Java se compara lo demás: la operación, el ancho y el
 * desplazamiento.
 */
const sinRegistros = (instruccion: string): string =>
  instruccion
    .replace(/^movabs (\w+),0x[0-9a-f]{10,}$/u, 'movabs $1,DIRECCION')
    .replace(/^call 0x[0-9a-f]+$/u, 'call DIRECCION')
    .replaceAll(REGISTRO, 'R');

/** Las funciones por las que pasa el motor al recorrer una lista con las tres figuras. */
function ejecutadas({ modo, familia, operaciones }: Variante) {
  let estado = motor.iniciar({
    franjas: [modo],
    figuras: TIPOS_DE_FIGURA.map((tipo) => ({ tipo, medidas: [1, 1] })),
    operaciones,
    familia,
    ajuste: true,
  });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado.franjas.flatMap(({ id, mundo, veces }) =>
    mundo.funciones
      .filter((funcion) => funcion.papel === 'bucle' || (veces[funcion.id] ?? 0) > 0)
      .map((funcion) => ({ ...funcion, corto: funcion.id.slice(id.length + 1) })),
  );
}

/**
 * Las maneras de escribir una orden que valen como la misma. El producto no depende del orden, y C2 lee
 * antes un campo u otro según lo que haya alrededor.
 */
function versiones({ tipo, instrucciones }: Orden, enJava: boolean): readonly (readonly string[])[] {
  const [una, otra] = instrucciones;
  if (!enJava || tipo !== 'calcular' || una === undefined || otra === undefined) return [instrucciones];
  const sitio = /\[.*\]/u;
  const [deUna = '', deOtra = ''] = [una, otra].map((instruccion) => sitio.exec(instruccion)?.[0]);
  return [instrucciones, [una.replace(sitio, deOtra), otra.replace(sitio, deUna)]];
}

/** Busca unas instrucciones a partir de un sitio, en orden. Devuelve dónde acaban, o la primera que falta. */
function buscar(instrucciones: readonly string[], codigo: readonly string[], desde: number): number | string {
  let sitio = desde;
  for (const instruccion of instrucciones) {
    const donde = codigo.indexOf(instruccion, sitio);
    if (donde < 0) return instruccion;
    sitio = donde + 1;
  }
  return sitio;
}

/** Lo que ejecuta el motor y no está, en ese orden, en el código de verdad. Vacío si está todo. */
export function faltan(variante: Variante, codigo: Codigo): readonly string[] {
  const enJava = variante.modo.lenguaje === 'java';
  const comparable = enJava ? sinRegistros : (instruccion: string): string => instruccion;
  return ejecutadas(variante).flatMap(({ corto, ordenes }) => {
    const verdaderas = (codigo[corto] ?? []).map(comparable);
    let desde = 0;
    return ordenes.flatMap((orden) => {
      const buscadas = versiones(orden, enJava).map((version) =>
        buscar(version.map(comparable), verdaderas, desde),
      );
      const encontrada = buscadas.find((sitio) => typeof sitio === 'number');
      if (encontrada === undefined) return [`${corto}: ${String(buscadas[0])}`];
      desde = encontrada;
      return [];
    });
  });
}
