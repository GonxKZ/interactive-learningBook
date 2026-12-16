/**
 * La lectura, comprobada como un programa.
 *
 * Un compilador rechaza un nombre que se usa antes de declararse. Aquí se aplica la misma regla a las
 * ideas: leyendo en orden, ningún concepto puede usarse antes de haberse construido. Cuando adelantar
 * una idea es inevitable, hay que decirlo y dar en ese momento lo imprescindible para seguir.
 *
 * Todo se comprueba contra el texto escrito. Que el plan prometa explicar algo no cuenta como haberlo
 * explicado.
 */
import type { IdCapitulo, IdTermino } from '../compartido/identificadores.ts';
import type { Elemento } from '../conexiones/conexiones.ts';
import { capitulosDe } from './capitulo.ts';
import type { PlanDeCapitulo, PlanDeVolumen } from './capitulo.ts';

/** Un tema que cabe en menos palabras es una frase de otro tema. */
export const PALABRAS_MINIMAS_POR_TEMA = 80;

/** Lo que el texto de un capítulo hace con los conceptos. */
export type Uso =
  /** Construye el concepto: aquí se entiende por primera vez. */
  | { readonly clase: 'define'; readonly termino: IdTermino }
  /** Lo da por sabido. */
  | { readonly clase: 'usa'; readonly termino: IdTermino }
  /** Lo nombra antes de tiempo, lo reconoce y explica en una frase lo que hace falta saber por ahora. */
  | { readonly clase: 'adelanta'; readonly termino: IdTermino }
  /** Lo enlaza una ficha que el lector abre si quiere, y que lleva a su definición. */
  | { readonly clase: 'consulta'; readonly termino: IdTermino }
  /** Lo escribe como una palabra corriente, sin enlazarlo. `termino` es `null` si nadie lo construye. */
  | { readonly clase: 'nombra'; readonly termino: IdTermino | null; readonly palabra: string };

export interface TextoDeCapitulo {
  readonly capitulo: IdCapitulo;
  /** En el orden en que los encuentra el lector. */
  readonly usos: readonly Uso[];
  /** Temas del plan que el texto declara desarrollar, y cuánto ocupa cada desarrollo. */
  readonly desarrolla: readonly { readonly tema: string; readonly palabras: number }[];
  /** Láminas, laboratorios, mitos, hitos y obras que aparecen de verdad en el texto. */
  readonly presentes: ReadonlySet<Elemento>;
}

export interface EstadoDeLaLectura {
  /** Puntos en los que el lector se encontraría con algo que nadie le ha explicado, y promesas rotas. */
  readonly huecos: readonly string[];
  /** Capítulos del plan que todavía no tienen texto. Mientras quede uno, el libro no está completo. */
  readonly pendientes: readonly IdCapitulo[];
}

/** Dónde se construye cada término, según el plan. */
export function responsables(plan: readonly PlanDeVolumen[]): ReadonlyMap<IdTermino, IdCapitulo> {
  return new Map(capitulosDe(plan).flatMap((c) => c.terminos.map((termino) => [termino, c.id] as const)));
}

/** Lo que sabe de un término quien ha llegado leyendo hasta aquí. */
interface Conocimiento {
  /** Quién lo explica, según el plan. */
  readonly responsable: IdCapitulo | undefined;
  /** Ya ha leído su definición. */
  readonly construido: boolean;
  /** No la ha leído, pero este capítulo le ha dado ya lo imprescindible para seguir. */
  readonly adelantado: boolean;
}

const QUE_HACE = { usa: 'da por sabido', adelanta: 'adelanta', consulta: 'enlaza' } as const;

function huecoDe(uso: Uso, aqui: IdCapitulo, conocimiento: Conocimiento): string | null {
  const { responsable, construido, adelantado } = conocimiento;
  switch (uso.clase) {
    case 'define':
      if (responsable !== aqui) {
        return `${aqui} define «${uso.termino}», que corresponde a ${responsable ?? 'ningún capítulo'}`;
      }
      return construido ? `${aqui} define «${uso.termino}», que ya estaba definido` : null;
    case 'nombra':
      if (uso.termino === null) return `${aqui} escribe «${uso.palabra}», que nadie explica`;
      return construido || adelantado
        ? null
        : `${aqui} escribe «${uso.palabra}» sin enlazarlo, y el lector aún no sabe qué es`;
    case 'usa':
    case 'adelanta':
    case 'consulta':
      if (responsable === undefined) {
        return `${aqui} ${QUE_HACE[uso.clase]} «${uso.termino}», que ningún capítulo construye`;
      }
      if (uso.clase === 'usa' && !construido && !adelantado) {
        return `${aqui} da por sabido «${uso.termino}» antes de construirlo (${responsable})`;
      }
      return uso.clase === 'adelanta' && construido
        ? `${aqui} adelanta «${uso.termino}», que el lector ya conoce de ${responsable}`
        : null;
  }
}

/**
 * Recorre un capítulo y anota sus huecos. `construidos` va creciendo con lo que define quien debe: una
 * definición fuera de su capítulo es un error, y no cuenta.
 *
 * Si el capítulo que explica un término va antes pero aún no está escrito, se da por leído: ese capítulo
 * figura entre los pendientes, y con pendientes no se publica.
 */
function huecosDelTexto(
  texto: TextoDeCapitulo,
  dueno: ReadonlyMap<IdTermino, IdCapitulo>,
  pendientes: ReadonlySet<IdCapitulo>,
  construidos: Set<IdTermino>,
): readonly string[] {
  const adelantados = new Set<IdTermino>();
  return texto.usos.flatMap((uso) => {
    const termino = uso.termino ?? '';
    const responsable = dueno.get(termino);
    const hueco = huecoDe(uso, texto.capitulo, {
      responsable,
      construido: construidos.has(termino) || (responsable !== undefined && pendientes.has(responsable)),
      adelantado: adelantados.has(termino),
    });
    if (uso.clase === 'define' && responsable === texto.capitulo) construidos.add(termino);
    if (uso.clase === 'adelanta') adelantados.add(termino);
    return hueco === null ? [] : [hueco];
  });
}

/** Elementos que el plan promete enseñar en un capítulo. */
export function prometidos(capitulo: PlanDeCapitulo): readonly Elemento[] {
  const { laminas, rayosx, laboratorios, instrumentos, mitos, hitos, fuentes } = capitulo;
  return [
    ...laminas.map((id): Elemento => `lamina:${id}`),
    ...rayosx.map((id): Elemento => `rayosx:${id}`),
    ...laboratorios.map((id): Elemento => `laboratorio:${id}`),
    ...instrumentos.map((id): Elemento => `instrumento:${id}`),
    ...mitos.map((id): Elemento => `mito:${id}`),
    ...hitos.map((id): Elemento => `hito:${id}`),
    ...fuentes.map((id): Elemento => `recurso:${id}`),
  ];
}

function promesasRotas(previsto: PlanDeCapitulo, texto: TextoDeCapitulo): readonly string[] {
  const { id, temas, terminos } = previsto;
  const definidos = new Set(texto.usos.flatMap((uso) => (uso.clase === 'define' ? [uso.termino] : [])));
  const palabras = new Map<string, number>();
  for (const { tema, palabras: cuantas } of texto.desarrolla) {
    palabras.set(tema, (palabras.get(tema) ?? 0) + cuantas);
  }
  const previstos = new Set(temas.map((tema) => tema.id));
  return [
    ...terminos
      .filter((termino) => !definidos.has(termino))
      .map((termino) => `${id} no construye «${termino}», como prometía`),
    ...temas.flatMap((tema) => {
      const cuantas = palabras.get(tema.id);
      if (cuantas === undefined) return [`${id} no desarrolla el tema «${tema.id}»`];
      return cuantas < PALABRAS_MINIMAS_POR_TEMA
        ? [`${id} despacha el tema «${tema.id}» en ${cuantas} palabras`]
        : [];
    }),
    ...[...palabras.keys()]
      .filter((tema) => !previstos.has(tema))
      .map((tema) => `${id} dice desarrollar «${tema}», que no está en su plan`),
    ...prometidos(previsto)
      .filter((elemento) => !texto.presentes.has(elemento))
      .map((elemento) => `${id} promete ${elemento} y no aparece en su texto`),
  ];
}

/** Lee el libro en orden, desde la primera página, y anota todo lo que echaría en falta el lector. */
export function comprobarLectura(
  plan: readonly PlanDeVolumen[],
  textos: readonly TextoDeCapitulo[],
): EstadoDeLaLectura {
  const capitulos = capitulosDe(plan);
  const porCapitulo = new Map(textos.map((texto) => [texto.capitulo, texto] as const));
  const dueno = responsables(plan);
  const construidos = new Set<IdTermino>();
  const pendientes = new Set<IdCapitulo>();
  const previstos = new Set(capitulos.map((capitulo) => capitulo.id));
  const huecos: string[] = [
    ...textos
      .filter((texto) => !previstos.has(texto.capitulo))
      .map((texto) => `${texto.capitulo} tiene texto pero no figura en el plan`),
    ...textos
      .filter((texto) => porCapitulo.get(texto.capitulo) !== texto)
      .map((texto) => `${texto.capitulo} tiene más de un texto`),
  ];

  for (const capitulo of capitulos) {
    const texto = porCapitulo.get(capitulo.id);
    if (texto === undefined) pendientes.add(capitulo.id);
    else {
      huecos.push(
        ...huecosDelTexto(texto, dueno, pendientes, construidos),
        ...promesasRotas(capitulo, texto),
      );
    }
  }
  return { huecos, pendientes: [...pendientes] };
}

/** Un capítulo necesita otro porque usa términos que allí se construyen. */
export interface Dependencia {
  readonly capitulo: IdCapitulo;
  readonly necesita: IdCapitulo;
  readonly terminos: readonly IdTermino[];
}

/**
 * Qué hace falta haber leído para entender cada capítulo, y por qué. Nadie lo declara: sale de los
 * términos que el texto da por sabidos, los enlace o los escriba como una palabra corriente. Recorrido al
 * revés, dice qué puertas abre cada capítulo.
 */
export function dependencias(
  plan: readonly PlanDeVolumen[],
  textos: readonly TextoDeCapitulo[],
): readonly Dependencia[] {
  const dueno = responsables(plan);
  return textos.flatMap(({ capitulo, usos }) => {
    const porOrigen = new Map<IdCapitulo, Set<IdTermino>>();
    for (const { clase, termino } of usos) {
      if (termino === null || (clase !== 'usa' && clase !== 'nombra')) continue;
      const origen = dueno.get(termino);
      if (origen === undefined || origen === capitulo) continue;
      porOrigen.set(origen, (porOrigen.get(origen) ?? new Set()).add(termino));
    }
    return [...porOrigen].map(([necesita, terminos]) => ({ capitulo, necesita, terminos: [...terminos] }));
  });
}
