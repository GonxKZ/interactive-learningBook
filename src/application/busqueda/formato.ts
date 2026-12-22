/**
 * El índice de nombres tal como viaja al navegador.
 *
 * Es JSON, que el navegador lee sin ayuda, escrito por columnas para que lo parecido quede junto y se
 * comprima mejor. Se ahorra todo lo que se puede volver a calcular al leerlo: el identificador que sale
 * del título, el padre y el contexto que se repiten de una entrada a la siguiente, los datos de una obra
 * que ya dice su contexto y los términos que explica un capítulo, que se apuntan por su posición en vez
 * de por su nombre. En el libro terminado eso es más de la mitad del archivo.
 *
 * El archivo lleva versión: un buscador que no la entiende lo dice en lugar de leer mal.
 */
import { CLASES_DE_ELEMENTO, claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento } from '#dominio/conexiones/conexiones.ts';
import type { Nombrado } from './nombrados.ts';
import { plegar } from './texto.ts';

export const VERSION_DEL_INDICE = 1;

/** El identificador sale del título como Astro saca el de un titular: en minúsculas y sin signos. */
const COMO_TITULAR = 0;
/** O como se escribe a mano: además sin tildes y con un guion entre palabra y palabra. */
const COMO_IDENTIFICADOR = 1;
/** El padre o el contexto son los de la entrada anterior; los datos, el contexto partido por comas. */
const REPETIDO = 0;

type IdentificadorGuardado = string | typeof COMO_TITULAR | typeof COMO_IDENTIFICADOR;
type TextoGuardado = string | typeof REPETIDO;
type DatosGuardados = readonly string[] | typeof REPETIDO;

const comoTitular = (titulo: string): string =>
  titulo
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
    .replace(/\s/gu, '-');

const comoIdentificador = (titulo: string): string =>
  plegar(titulo)
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/gu, '');

const SEPARADOR_DE_DATOS = ', ';

/** Lo que va antes de la almohadilla (el capítulo de un apartado, la lámina de una pieza) y lo que va después. */
function partir(id: string): readonly [string, string] {
  const corte = id.indexOf('#') + 1;
  return [id.slice(0, corte), id.slice(corte)];
}

const iguales = (unos: readonly string[], otros: readonly string[]): boolean =>
  unos.length === otros.length && unos.every((uno, posicion) => uno === otros[posicion]);

interface Grupo {
  readonly clase: ClaseDeElemento;
  readonly antes?: readonly TextoGuardado[];
  readonly ids: readonly IdentificadorGuardado[];
  readonly titulos: readonly string[];
  readonly contextos: readonly TextoGuardado[];
  readonly alias?: readonly (readonly string[])[];
  readonly datos?: readonly DatosGuardados[];
  readonly explica?: readonly (readonly number[])[];
}

function codificarTramo(
  clase: ClaseDeElemento,
  tramo: readonly Nombrado[],
  posicionDe: (elemento: Nombrado['elemento'], quien: Nombrado['elemento']) => number,
): Grupo {
  const antes: TextoGuardado[] = [];
  const ids: IdentificadorGuardado[] = [];
  const contextos: TextoGuardado[] = [];
  const datos: DatosGuardados[] = [];
  let padre: string | null = null;
  let contextoAnterior: string | null = null;
  for (const { elemento, titulo, contexto, datos: suyos } of tramo) {
    const [suyo, local] = partir(elemento.slice(clase.length + 1));
    antes.push(suyo === padre ? REPETIDO : suyo);
    padre = suyo;
    ids.push(
      local === comoTitular(titulo)
        ? COMO_TITULAR
        : local === comoIdentificador(titulo)
          ? COMO_IDENTIFICADOR
          : local,
    );
    contextos.push(contexto === contextoAnterior ? REPETIDO : contexto);
    contextoAnterior = contexto;
    datos.push(iguales(suyos, contexto.split(SEPARADOR_DE_DATOS)) ? REPETIDO : suyos);
  }
  const alias = tramo.map((nombrado) => nombrado.alias);
  const explica = tramo.map(({ elemento, explica: explicados }) =>
    explicados.map((termino) => posicionDe(termino, elemento)),
  );
  return {
    clase,
    ...(antes.some((suyo) => suyo !== REPETIDO && suyo !== '') ? { antes } : {}),
    ids,
    titulos: tramo.map(({ titulo }) => titulo),
    contextos,
    ...(alias.some((otros) => otros.length > 0) ? { alias } : {}),
    ...(datos.some((suyos) => suyos === REPETIDO || suyos.length > 0) ? { datos } : {}),
    ...(explica.some((explicados) => explicados.length > 0) ? { explica } : {}),
  };
}

export function codificarNombrados(nombrados: readonly Nombrado[]): string {
  const posiciones = new Map(nombrados.map(({ elemento }, posicion) => [elemento, posicion]));
  const posicionDe = (elemento: Nombrado['elemento'], quien: Nombrado['elemento']): number => {
    const posicion = posiciones.get(elemento);
    if (posicion === undefined)
      throw new RangeError(`${quien} explica ${elemento}, que no está en el índice`);
    return posicion;
  };
  const tramos: [ClaseDeElemento, Nombrado[]][] = [];
  for (const nombrado of nombrados) {
    const clase = claseDe(nombrado.elemento);
    const ultimo = tramos.at(-1);
    if (ultimo?.[0] === clase) ultimo[1].push(nombrado);
    else tramos.push([clase, [nombrado]]);
  }
  const grupos = tramos.map(([clase, tramo]) => codificarTramo(clase, tramo, posicionDe));
  return JSON.stringify({ version: VERSION_DEL_INDICE, grupos });
}

const roto = (motivo: string): Error => new Error(`El índice de nombres está roto: ${motivo}`);

const esObjeto = (valor: unknown): valor is Readonly<Record<string, unknown>> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esLista = (valor: unknown): valor is readonly unknown[] => Array.isArray(valor);
const esTexto = (valor: unknown): valor is string => typeof valor === 'string';
const esTextoGuardado = (valor: unknown): valor is TextoGuardado => esTexto(valor) || valor === REPETIDO;
const esIdentificadorGuardado = (valor: unknown): valor is IdentificadorGuardado =>
  esTexto(valor) || valor === COMO_TITULAR || valor === COMO_IDENTIFICADOR;
const esListaDeTextos = (valor: unknown): valor is readonly string[] =>
  esLista(valor) && valor.every(esTexto);
const esDatosGuardados = (valor: unknown): valor is DatosGuardados =>
  valor === REPETIDO || esListaDeTextos(valor);
const esListaDePosiciones = (valor: unknown): valor is readonly number[] =>
  esLista(valor) && valor.every((posicion) => Number.isSafeInteger(posicion));

function columna<Cosa>(
  grupo: Readonly<Record<string, unknown>>,
  nombre: string,
  es: (valor: unknown) => valor is Cosa,
): readonly Cosa[] | undefined {
  const valor = grupo[nombre];
  if (valor === undefined) return undefined;
  if (esLista(valor) && valor.every(es)) return valor;
  throw roto(`la columna ${nombre} tiene entradas que no valen`);
}

function obligatoria<Cosa>(columna: readonly Cosa[] | undefined, nombre: string): readonly Cosa[] {
  if (columna === undefined) throw roto(`falta la columna ${nombre}`);
  return columna;
}

/** La entrada `posicion` de una columna, que tiene que tener tantas como la de títulos. */
function en<Cosa>(columna: readonly Cosa[], posicion: number, nombre: string): Cosa {
  const valor = columna[posicion];
  if (valor === undefined) throw roto(`a la columna ${nombre} le faltan entradas`);
  return valor;
}

function repetir(guardado: TextoGuardado, anterior: string | null, que: string): string {
  if (guardado !== REPETIDO) return guardado;
  if (anterior === null) throw roto(`${que} dice que repite el de antes, pero es el primero`);
  return anterior;
}

interface Leido {
  readonly nombrado: Omit<Nombrado, 'explica'>;
  readonly explica: readonly number[];
}

function leerGrupo(grupo: unknown): readonly Leido[] {
  if (!esObjeto(grupo)) throw roto('un grupo no es un objeto');
  const clase = CLASES_DE_ELEMENTO.find((candidata) => candidata === grupo['clase']);
  if (clase === undefined) throw roto(`la clase ${JSON.stringify(grupo['clase'])} no existe`);
  const titulos = obligatoria(columna(grupo, 'titulos', esTexto), 'titulos');
  const ids = obligatoria(columna(grupo, 'ids', esIdentificadorGuardado), 'ids');
  const contextos = obligatoria(columna(grupo, 'contextos', esTextoGuardado), 'contextos');
  const antes = columna(grupo, 'antes', esTextoGuardado);
  const alias = columna(grupo, 'alias', esListaDeTextos);
  const datos = columna(grupo, 'datos', esDatosGuardados);
  const explica = columna(grupo, 'explica', esListaDePosiciones);
  for (const [nombre, otra] of Object.entries({ ids, contextos, antes, alias, datos, explica })) {
    if (otra !== undefined && otra.length > titulos.length)
      throw roto(`a la columna ${nombre} le sobran entradas`);
  }
  const leidos: Leido[] = [];
  let padre: string | null = null;
  let contextoAnterior: string | null = null;
  for (const [posicion, titulo] of titulos.entries()) {
    const suyo: string =
      antes === undefined ? '' : repetir(en(antes, posicion, 'antes'), padre, `el padre en ${clase}`);
    const guardado = en(ids, posicion, 'ids');
    const local =
      guardado === COMO_TITULAR
        ? comoTitular(titulo)
        : guardado === COMO_IDENTIFICADOR
          ? comoIdentificador(titulo)
          : guardado;
    const contexto = repetir(
      en(contextos, posicion, 'contextos'),
      contextoAnterior,
      `el contexto en ${clase}`,
    );
    const suyos = datos === undefined ? [] : en(datos, posicion, 'datos');
    leidos.push({
      nombrado: {
        elemento: `${clase}:${suyo}${local}`,
        titulo,
        contexto,
        alias: alias === undefined ? [] : en(alias, posicion, 'alias'),
        datos: suyos === REPETIDO ? contexto.split(SEPARADOR_DE_DATOS) : suyos,
      },
      explica: explica === undefined ? [] : en(explica, posicion, 'explica'),
    });
    padre = suyo;
    contextoAnterior = contexto;
  }
  return leidos;
}

export function decodificarNombrados(texto: string): readonly Nombrado[] {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw roto('no es JSON');
  }
  if (!esObjeto(datos) || datos['version'] === undefined) throw roto('no dice de qué versión es');
  if (datos['version'] !== VERSION_DEL_INDICE) {
    throw new Error(
      `El índice de nombres es de la versión ${JSON.stringify(datos['version'])} y este buscador lee la ${VERSION_DEL_INDICE}`,
    );
  }
  const grupos = datos['grupos'];
  if (!esLista(grupos)) throw roto('no tiene grupos');
  const leidos = grupos.flatMap(leerGrupo);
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
