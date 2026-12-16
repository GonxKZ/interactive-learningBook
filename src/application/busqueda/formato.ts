/**
 * El índice de nombres tal como viaja al navegador.
 *
 * Es JSON, que el navegador lee sin ayuda, pero apretado: la clase de los elementos se escribe una vez por
 * grupo, los campos vacíos del final no se escriben y los términos que explica un capítulo se apuntan por
 * su posición en la lista en vez de repetir su nombre. El archivo lleva versión: un buscador que no la
 * entiende lo dice en lugar de leer mal.
 */
import { CLASES_DE_ELEMENTO, claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Nombrado } from './nombrados.ts';

export const VERSION_DEL_INDICE = 1;

/** Una cosa con nombre, sin su clase: `[id, título, contexto, alias, datos, explica]`. */
type Fila = (string | readonly string[] | readonly number[])[];

export function codificarNombrados(nombrados: readonly Nombrado[]): string {
  const posicionDe = new Map(nombrados.map(({ elemento }, posicion) => [elemento, posicion]));
  const grupos: [ClaseDeElemento, Fila[]][] = [];
  for (const { elemento, titulo, contexto, alias, datos, explica } of nombrados) {
    const clase = claseDe(elemento);
    const posiciones = explica.map((termino) => {
      const posicion = posicionDe.get(termino);
      if (posicion === undefined)
        throw new RangeError(`${elemento} explica ${termino}, que no está en el índice`);
      return posicion;
    });
    const fila: Fila = [elemento.slice(clase.length + 1), titulo, contexto, alias, datos, posiciones];
    while (fila.length > 3 && fila.at(-1)?.length === 0) fila.pop();
    const grupo = grupos.at(-1);
    if (grupo?.[0] === clase) grupo[1].push(fila);
    else grupos.push([clase, [fila]]);
  }
  return JSON.stringify({ version: VERSION_DEL_INDICE, grupos });
}

const roto = (motivo: string): Error => new Error(`El índice de nombres está roto: ${motivo}`);

const esTexto = (valor: unknown): valor is string => typeof valor === 'string';
const esPosicion = (valor: unknown): valor is number => Number.isSafeInteger(valor);
const esLista = (valor: unknown): valor is readonly unknown[] => Array.isArray(valor);

function listaDe<Cosa>(valor: unknown, es: (cosa: unknown) => cosa is Cosa, que: string): readonly Cosa[] {
  if (valor === undefined) return [];
  if (!esLista(valor) || !valor.every(es)) throw roto(`${que} no es una lista válida`);
  return valor.filter(es);
}

interface Leido {
  readonly nombrado: Omit<Nombrado, 'explica'>;
  readonly explica: readonly number[];
}

function leerFila(clase: ClaseDeElemento, fila: unknown): Leido {
  if (!esLista(fila)) throw roto('una entrada no es una lista');
  const [id, titulo, contexto, alias, datos, explica] = fila;
  if (!esTexto(id) || !esTexto(titulo) || !esTexto(contexto)) {
    throw roto(`la entrada ${JSON.stringify(id)} de ${clase} no tiene identificador, título y contexto`);
  }
  const elemento: Elemento = `${clase}:${id}`;
  return {
    nombrado: {
      elemento,
      titulo,
      contexto,
      alias: listaDe(alias, esTexto, `los otros nombres de ${elemento}`),
      datos: listaDe(datos, esTexto, `los datos de ${elemento}`),
    },
    explica: listaDe(explica, esPosicion, `lo que explica ${elemento}`),
  };
}

export function decodificarNombrados(texto: string): readonly Nombrado[] {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw roto('no es JSON');
  }
  if (typeof datos !== 'object' || datos === null || !('version' in datos)) {
    throw roto('no dice de qué versión es');
  }
  if (datos.version !== VERSION_DEL_INDICE) {
    throw new Error(
      `El índice de nombres es de la versión ${String(datos.version)} y este buscador lee la ${VERSION_DEL_INDICE}`,
    );
  }
  const grupos = 'grupos' in datos ? datos.grupos : undefined;
  if (!esLista(grupos)) throw roto('no tiene grupos');
  const leidos = grupos.flatMap((grupo) => {
    if (!esLista(grupo)) throw roto('un grupo no es una lista');
    const [nombre, filas] = grupo;
    const clase = CLASES_DE_ELEMENTO.find((candidata) => candidata === nombre);
    if (clase === undefined) throw roto(`la clase ${JSON.stringify(nombre)} no existe`);
    if (!esLista(filas)) throw roto(`el grupo ${clase} no tiene entradas`);
    return filas.map((fila) => leerFila(clase, fila));
  });
  return leidos.map(({ nombrado, explica }) => ({
    ...nombrado,
    explica: explica.map((posicion) => {
      const termino = leidos[posicion];
      if (termino === undefined)
        throw roto(`${nombrado.elemento} explica la entrada ${posicion}, que no existe`);
      return termino.nombrado.elemento;
    }),
  }));
}
