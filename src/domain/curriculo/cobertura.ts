/**
 * Auditoría del plan curricular.
 *
 * Con más de doscientos capítulos escritos en paralelo, «está todo» no puede ser una impresión. Estas
 * funciones responden qué falta, qué sobra y qué se contradice.
 */
import {
  BLOQUES,
  CARPETAS,
  esNombreEstable,
  LABORATORIOS,
  MITOS,
  TOTAL_SECCIONES_DE_ORIGEN,
} from '../compartido/identificadores.ts';
import type {
  IdCapitulo,
  IdCarpeta,
  IdHiperarista,
  IdHito,
  IdRecurso,
} from '../compartido/identificadores.ts';
import { capitulosDe } from './capitulo.ts';
import type { PlanDeCapitulo, PlanDeVolumen } from './capitulo.ts';

/** Para que las direcciones de las páginas se puedan leer y copiar. */
export const LONGITUD_MAXIMA_DE_CAPITULO = 40;

/** Lo que el libro está obligado a cubrir y vive en la biblioteca. */
export interface Exigencias {
  readonly hitos: readonly IdHito[];
  /** Sin las copias repetidas ni los dos documentos privados de `00_fuentes_origen`. */
  readonly recursos: readonly IdRecurso[];
  readonly hiperaristas: readonly {
    readonly id: IdHiperarista;
    readonly carpetas: readonly IdCarpeta[];
  }[];
}

type Lector<T> = (capitulo: PlanDeCapitulo) => readonly T[];

function repetidos<T>(valores: readonly T[]): readonly T[] {
  return [...new Set(valores.filter((valor, indice) => valores.indexOf(valor) !== indice))];
}

/** Compara lo que el encargo exige con lo que los capítulos asumen. */
function cotejar<T extends string | number>(
  capitulos: readonly PlanDeCapitulo[],
  que: string,
  exigidos: readonly T[],
  leer: Lector<T>,
): readonly string[] {
  const conocidos = new Set(exigidos);
  const asumidos = new Set(capitulos.flatMap(leer));
  return [
    ...exigidos
      .filter((valor) => !asumidos.has(valor))
      .map((valor) => `${que} ${valor} no tiene capítulo responsable`),
    ...capitulos.flatMap((capitulo) =>
      leer(capitulo)
        .filter((valor) => !conocidos.has(valor))
        .map((valor) => `${capitulo.id} asume algo que no existe: ${que} ${valor}`),
    ),
  ];
}

const CARPETAS_NARRADAS = CARPETAS.filter((carpeta) => carpeta !== '00_fuentes_origen');

function carpetasSinVolumen(plan: readonly PlanDeVolumen[]): readonly string[] {
  const asumidas = new Set(plan.flatMap((volumen) => volumen.carpetas));
  return CARPETAS_NARRADAS.filter((carpeta) => !asumidas.has(carpeta)).map(
    (carpeta) => `La carpeta ${carpeta} no tiene volumen responsable`,
  );
}

/** Una hiperarista se sigue en todos los volúmenes que tocan alguna de sus carpetas. */
function hiperaristasSinContinuar(
  plan: readonly PlanDeVolumen[],
  hiperaristas: Exigencias['hiperaristas'],
): readonly string[] {
  return plan.flatMap((volumen) => {
    const seguidas = new Set(volumen.capitulos.flatMap((capitulo) => capitulo.hiperaristas));
    return hiperaristas
      .filter(({ id, carpetas }) => !seguidas.has(id) && carpetas.some((c) => volumen.carpetas.includes(c)))
      .map(({ id }) => `La hiperarista ${id} no continúa en el volumen ${volumen.numero}`);
  });
}

/** Compromisos del encargo que nadie asume, que asumen varios cuando debe ser uno, o que no existen. */
export function huecosDelPlan(plan: readonly PlanDeVolumen[], exigencias: Exigencias): readonly string[] {
  const capitulos = capitulosDe(plan);
  const secciones = Array.from({ length: TOTAL_SECCIONES_DE_ORIGEN }, (_, indice) => indice + 1);
  const unSolo = <T extends string | number>(que: string, leer: Lector<T>): readonly string[] =>
    repetidos(capitulos.flatMap(leer)).map((valor) => `${que} ${valor} tiene más de un capítulo responsable`);
  const hiperaristas = exigencias.hiperaristas.map(({ id }) => id);

  return [
    ...cotejar(capitulos, 'El bloque', BLOQUES, (c) => c.bloques),
    ...cotejar(capitulos, 'La sección de origen', secciones, (c) => c.seccionesOrigen),
    ...cotejar(capitulos, 'El mito', MITOS, (c) => c.mitos),
    ...cotejar(capitulos, 'El laboratorio', LABORATORIOS, (c) => c.laboratorios),
    ...cotejar(capitulos, 'El hito', exigencias.hitos, (c) => c.hitos),
    ...cotejar(capitulos, 'La obra', exigencias.recursos, (c) => [...c.fuentes, ...c.lecturas]),
    ...cotejar(capitulos, 'La hiperarista', hiperaristas, (c) => c.hiperaristas),
    ...carpetasSinVolumen(plan),
    ...hiperaristasSinContinuar(plan, exigencias.hiperaristas),
    ...unSolo('El hito', (c) => c.hitos),
    ...unSolo('El mito', (c) => c.mitos),
    ...unSolo('El término', (c) => c.terminos),
    ...unSolo('La lámina', (c) => c.laminas),
    ...unSolo('La vista de rayos X', (c) => c.rayosx),
    ...unSolo('El instrumento', (c) => c.instrumentos),
  ];
}

function incoherenciasDelOrden(plan: readonly PlanDeVolumen[]): readonly string[] {
  return plan
    .filter((volumen, indice) => volumen.numero <= (plan[indice - 1]?.numero ?? 0))
    .map((volumen) => `El volumen ${volumen.numero} está repetido o fuera de su orden`);
}

function incoherenciasDeLosNombres(capitulo: PlanDeCapitulo): readonly string[] {
  const { id, temas, terminos } = capitulo;
  const mal = (valor: string): boolean => !esNombreEstable(valor);
  return [
    ...(mal(id) ? [`«${id}» no sirve como nombre de capítulo`] : []),
    ...(id.length > LONGITUD_MAXIMA_DE_CAPITULO
      ? [`${id} tiene ${id.length} letras, y el máximo son ${LONGITUD_MAXIMA_DE_CAPITULO}`]
      : []),
    ...temas.filter((tema) => mal(tema.id)).map((tema) => `${id}: «${tema.id}» no sirve como nombre de tema`),
    ...terminos.filter(mal).map((termino) => `${id}: «${termino}» no sirve como nombre de término`),
    ...repetidos(temas.map((tema) => tema.id)).map((tema) => `${id} compromete dos veces el tema «${tema}»`),
  ];
}

function incoherenciasDeLasReferencias(
  capitulo: PlanDeCapitulo,
  posicion: ReadonlyMap<IdCapitulo, number>,
): readonly string[] {
  const { id, prerrequisitos, dialogaCon } = capitulo;
  const aqui = posicion.get(id) ?? 0;
  const exigidos = prerrequisitos.flatMap((previo) => {
    const lugar = posicion.get(previo);
    if (lugar === undefined) return [`${id} exige ${previo}, que no existe`];
    return lugar < aqui ? [] : [`${id} exige ${previo}, que no se lee antes`];
  });
  const afines = dialogaCon.flatMap((afin) => {
    if (!posicion.has(afin)) return [`${id} dialoga con ${afin}, que no existe`];
    return afin === id ? [`${id} dialoga consigo mismo`] : [];
  });
  const dobles = repetidos([...prerrequisitos, ...dialogaCon]).map(
    (otro) => `${id} nombra dos veces a ${otro}`,
  );
  return [...exigidos, ...afines, ...dobles];
}

function sinNadaQueTocar({
  id,
  laminas,
  rayosx,
  laboratorios,
  instrumentos,
}: PlanDeCapitulo): readonly string[] {
  return [laminas, rayosx, laboratorios, instrumentos].every((lista) => lista.length === 0)
    ? [`${id} no tiene nada que tocar: ni lámina, ni rayos X, ni laboratorio, ni instrumento`]
    : [];
}

/** Contradicciones internas: orden de lectura, nombres y referencias entre capítulos. */
export function incoherenciasDelPlan(plan: readonly PlanDeVolumen[]): readonly string[] {
  const capitulos = capitulosDe(plan);
  const posicion = new Map(capitulos.map((capitulo, indice) => [capitulo.id, indice] as const));
  return [
    ...incoherenciasDelOrden(plan),
    ...repetidos(capitulos.map((capitulo) => capitulo.id)).map((id) => `El capítulo ${id} está repetido`),
    ...capitulos.flatMap((capitulo) => [
      ...incoherenciasDeLosNombres(capitulo),
      ...incoherenciasDeLasReferencias(capitulo, posicion),
      ...sinNadaQueTocar(capitulo),
    ]),
  ];
}
