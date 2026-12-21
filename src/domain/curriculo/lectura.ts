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
import { parecido } from './parecido.ts';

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

/** Dónde salta un hueco: en un uso del texto, en un tema que el texto reclama o en el capítulo entero. */
export type Donde =
  | { readonly en: 'uso'; readonly indice: number }
  | { readonly en: 'tema'; readonly tema: string }
  | { readonly en: 'capitulo' };

/** Un hueco, con su sitio y con lo que hay que hacer para cerrarlo. */
export interface Hueco {
  readonly capitulo: IdCapitulo;
  /** Lo que pasa, dicho desde el capítulo: «da por sabido «pila» antes de construirlo (llamadas)». */
  readonly que: string;
  readonly arreglo: string;
  readonly donde: Donde;
}

export interface LecturaRevisada {
  readonly huecos: readonly Hueco[];
  readonly pendientes: readonly IdCapitulo[];
}

/** Lo que sabe de un término quien ha llegado leyendo hasta aquí. */
interface Conocimiento {
  /** Quién lo explica, según el plan. */
  readonly responsable: IdCapitulo | undefined;
  /** Ya ha leído su definición. */
  readonly construido: boolean;
  /** No la ha leído, pero este capítulo le ha dado ya lo imprescindible para seguir. */
  readonly adelantado: boolean;
  /** Este mismo capítulo lo define más abajo. */
  readonly definidoDespues: boolean;
  /** Si ningún capítulo lo construye, el término que sí existe y se escribe casi igual. */
  readonly cercano: string | null;
}

const QUE_HACE = { usa: 'da por sabido', adelanta: 'adelanta', consulta: 'enlaza' } as const;

const COMPRUEBA_EL_IDENTIFICADOR =
  'Comprueba el identificador. Si es un término nuevo, añádelo a «terminos» en el plan del capítulo que lo construye';

/** Qué hacer con un término que el lector necesita aquí y todavía no ha leído. */
function paraAdelantar(
  termino: IdTermino,
  responsable: IdCapitulo,
  aqui: IdCapitulo,
  despues: boolean,
): string {
  const adelanto = `<T id="${termino}" adelanto="…">`;
  if (responsable !== aqui) {
    return `Lo construye ${responsable}, y aquí el lector aún no lo ha leído: adelanta lo imprescindible con ${adelanto}`;
  }
  return despues
    ? `Se define más abajo en este mismo capítulo: lleva la definición antes o adelanta aquí lo imprescindible con ${adelanto}`
    : `Este capítulo es el que lo construye: defínelo con <Define id="${termino}"> antes de usarlo`;
}

type Diagnostico = Pick<Hueco, 'que' | 'arreglo'>;

function huecoDe(uso: Uso, aqui: IdCapitulo, conocimiento: Conocimiento): Diagnostico | null {
  const { responsable, construido, adelantado, definidoDespues, cercano } = conocimiento;
  switch (uso.clase) {
    case 'define': {
      const { termino } = uso;
      if (responsable === undefined) {
        return {
          que: `define «${termino}», que corresponde a ningún capítulo`,
          arreglo: 'Si este capítulo es el que lo construye, añádelo a «terminos» en su plan',
        };
      }
      if (responsable !== aqui) {
        return {
          que: `define «${termino}», que corresponde a ${responsable}`,
          arreglo: construido
            ? `Ya lo construye ${responsable}: aquí basta con <T id="${termino}">`
            : paraAdelantar(termino, responsable, aqui, false),
        };
      }
      return construido
        ? {
            que: `define «${termino}», que ya estaba definido`,
            arreglo: `Defínelo una sola vez y usa <T id="${termino}"> en las demás`,
          }
        : null;
    }
    case 'nombra': {
      const { termino, palabra } = uso;
      if (termino === null) {
        return {
          que: `escribe «${palabra}», que nadie explica`,
          arreglo:
            'Si es un término del libro, añádelo a «terminos» en el plan del capítulo que lo construye',
        };
      }
      if (construido || adelantado) return null;
      return {
        que: `escribe «${palabra}» sin enlazarlo, y el lector aún no sabe qué es`,
        arreglo:
          responsable === undefined
            ? `Ningún capítulo construye «${termino}»: añádelo a «terminos» en el plan del que deba hacerlo`
            : paraAdelantar(termino, responsable, aqui, definidoDespues),
      };
    }
    case 'usa':
    case 'adelanta':
    case 'consulta': {
      const { termino } = uso;
      if (responsable === undefined) {
        return {
          que: `${QUE_HACE[uso.clase]} «${termino}», que ningún capítulo construye`,
          arreglo: cercano === null ? COMPRUEBA_EL_IDENTIFICADOR : `Quizá querías escribir «${cercano}»`,
        };
      }
      if (uso.clase === 'usa' && !construido && !adelantado) {
        return {
          que: `da por sabido «${termino}» antes de construirlo (${responsable})`,
          arreglo: paraAdelantar(termino, responsable, aqui, definidoDespues),
        };
      }
      return uso.clase === 'adelanta' && construido
        ? {
            que: `adelanta «${termino}», que el lector ya conoce de ${responsable}`,
            arreglo: `Quita «adelanto»: basta con <T id="${termino}">`,
          }
        : null;
    }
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
): readonly Hueco[] {
  const adelantados = new Set<IdTermino>();
  const ultimaDefinicion = new Map<IdTermino, number>();
  texto.usos.forEach((uso, indice) => {
    if (uso.clase === 'define') ultimaDefinicion.set(uso.termino, indice);
  });
  return texto.usos.flatMap((uso, indice): Hueco[] => {
    const termino = uso.termino ?? '';
    const responsable = dueno.get(termino);
    const diagnostico = huecoDe(uso, texto.capitulo, {
      responsable,
      construido: construidos.has(termino) || (responsable !== undefined && pendientes.has(responsable)),
      adelantado: adelantados.has(termino),
      definidoDespues: (ultimaDefinicion.get(termino) ?? -1) > indice,
      cercano: responsable === undefined ? parecido(termino, dueno.keys()) : null,
    });
    if (uso.clase === 'define' && responsable === texto.capitulo) construidos.add(termino);
    if (uso.clase === 'adelanta') adelantados.add(termino);
    return diagnostico === null
      ? []
      : [{ capitulo: texto.capitulo, ...diagnostico, donde: { en: 'uso', indice } }];
  });
}

/** Cada elemento que el plan promete enseñar en un capítulo, y cómo se pone en su texto. */
function promesas(capitulo: PlanDeCapitulo): readonly (readonly [Elemento, string])[] {
  const { laminas, rayosx, laboratorios, instrumentos, mitos, hitos, fuentes } = capitulo;
  const promesa = (elemento: Elemento, arreglo: string) => [elemento, arreglo] as const;
  return [
    ...laminas.map((id) => promesa(`lamina:${id}`, `Incrústala con <Lamina id="${id}" /> donde toque`)),
    ...rayosx.map((id) => promesa(`rayosx:${id}`, `Incrústalo con <RayosX id="${id}" /> donde toque`)),
    ...laboratorios.map((id) =>
      promesa(`laboratorio:${id}`, `Ábrelo con <Laboratorio id="${id}" /> donde toque`),
    ),
    ...instrumentos.map((id) =>
      promesa(`instrumento:${id}`, `Ábrelo con <Instrumento id="${id}" /> donde toque`),
    ),
    ...mitos.map((id) => promesa(`mito:${id}`, `Cuéntalo con <Mito n={${id}} /> donde toque`)),
    ...hitos.map((id) => promesa(`hito:${id}`, `Cuenta su historia con <Hito id="${id}">…</Hito>`)),
    ...fuentes.map((id) =>
      promesa(`recurso:${id}`, `Cítala con <F id="${id}" en="…" /> en la frase que se apoya en ella`),
    ),
  ];
}

/** Elementos que el plan promete enseñar en un capítulo. */
export function prometidos(capitulo: PlanDeCapitulo): readonly Elemento[] {
  return promesas(capitulo).map(([elemento]) => elemento);
}

/** «a», «a y b», «a, b y c». */
function enumerar(nombres: readonly string[]): string {
  const ultimo = nombres.at(-1) ?? '';
  return nombres.length < 2 ? ultimo : `${nombres.slice(0, -1).join(', ')} y ${ultimo}`;
}

function promesasRotas(previsto: PlanDeCapitulo, texto: TextoDeCapitulo): readonly Hueco[] {
  const { id, temas, terminos } = previsto;
  const hueco = (que: string, arreglo: string, donde: Donde = { en: 'capitulo' }): Hueco => ({
    capitulo: id,
    que,
    arreglo,
    donde,
  });
  const definidos = new Set(texto.usos.flatMap((uso) => (uso.clase === 'define' ? [uso.termino] : [])));
  const palabras = new Map<string, number>();
  for (const { tema, palabras: cuantas } of texto.desarrolla) {
    palabras.set(tema, (palabras.get(tema) ?? 0) + cuantas);
  }
  const previstos = new Set(temas.map((tema) => tema.id));
  return [
    ...terminos
      .filter((termino) => !definidos.has(termino))
      .map((termino) =>
        hueco(
          `no construye «${termino}», como prometía`,
          `Defínelo con <Define id="${termino}"> en el punto en que se entiende por primera vez`,
        ),
      ),
    ...temas.flatMap(({ id: tema }) => {
      const cuantas = palabras.get(tema);
      if (cuantas === undefined) {
        return [
          hueco(
            `no desarrolla el tema «${tema}»`,
            `Escribe <Desarrolla tema="${tema}" /> justo después del titular del apartado que lo cuenta`,
          ),
        ];
      }
      return cuantas < PALABRAS_MINIMAS_POR_TEMA
        ? [
            hueco(
              `despacha el tema «${tema}» en ${cuantas} palabras`,
              `Hacen falta al menos ${PALABRAS_MINIMAS_POR_TEMA} palabras desde <Desarrolla> hasta el siguiente titular`,
              { en: 'tema', tema },
            ),
          ]
        : [];
    }),
    ...[...palabras.keys()]
      .filter((tema) => !previstos.has(tema))
      .map((tema) =>
        hueco(
          `dice desarrollar «${tema}», que no está en su plan`,
          `Usa uno de los temas de su plan: ${enumerar([...previstos])}`,
          { en: 'tema', tema },
        ),
      ),
    ...promesas(previsto)
      .filter(([elemento]) => !texto.presentes.has(elemento))
      .map(([elemento, arreglo]) => hueco(`promete ${elemento} y no aparece en su texto`, arreglo)),
  ];
}

/**
 * Lee el libro en orden, desde la primera página, y anota todo lo que echaría en falta el lector: cada
 * hueco con el sitio en el que salta y con lo que hay que hacer para cerrarlo.
 */
export function revisarLectura(
  plan: readonly PlanDeVolumen[],
  textos: readonly TextoDeCapitulo[],
): LecturaRevisada {
  const capitulos = capitulosDe(plan);
  const porCapitulo = new Map(textos.map((texto) => [texto.capitulo, texto] as const));
  const dueno = responsables(plan);
  const construidos = new Set<IdTermino>();
  const pendientes = new Set<IdCapitulo>();
  const previstos = new Set(capitulos.map((capitulo) => capitulo.id));
  const entero = (capitulo: IdCapitulo, que: string, arreglo: string): Hueco => ({
    capitulo,
    que,
    arreglo,
    donde: { en: 'capitulo' },
  });
  const huecos: Hueco[] = [
    ...textos
      .filter((texto) => !previstos.has(texto.capitulo))
      .map((texto) =>
        entero(
          texto.capitulo,
          'tiene texto pero no figura en el plan',
          'Comprueba que el nombre del archivo es el identificador de su capítulo en el plan',
        ),
      ),
    ...textos
      .filter((texto) => porCapitulo.get(texto.capitulo) !== texto)
      .map((texto) =>
        entero(texto.capitulo, 'tiene más de un texto', 'Deja un solo texto para ese capítulo'),
      ),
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

/** Lo mismo que `revisarLectura`, con cada hueco en una frase que empieza por su capítulo. */
export function comprobarLectura(
  plan: readonly PlanDeVolumen[],
  textos: readonly TextoDeCapitulo[],
): EstadoDeLaLectura {
  const { huecos, pendientes } = revisarLectura(plan, textos);
  return { huecos: huecos.map(({ capitulo, que }) => `${capitulo} ${que}`), pendientes };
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
