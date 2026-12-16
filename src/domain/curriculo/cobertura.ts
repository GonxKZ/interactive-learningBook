/**
 * Auditoría del plan curricular.
 *
 * Con ciento setenta capítulos escritos en paralelo, «está todo» no puede ser una impresión. Estas
 * funciones responden qué falta, qué sobra y qué se contradice.
 */
import {
  BLOQUES,
  CARPETAS,
  LABORATORIOS,
  MITOS,
  TOTAL_SECCIONES_DE_ORIGEN,
  volumenDe,
} from '../compartido/identificadores.ts';
import type { IdCapitulo, IdHito, IdRecurso } from '../compartido/identificadores.ts';
import type { PlanDeCapitulo, PlanDeVolumen } from './capitulo.ts';

export function capitulosDe(plan: readonly PlanDeVolumen[]): readonly PlanDeCapitulo[] {
  return plan.flatMap((volumen) => volumen.capitulos);
}

function sinCubrir<T>(exigidos: readonly T[], cubiertos: readonly T[]): readonly T[] {
  const presentes = new Set(cubiertos);
  return exigidos.filter((exigido) => !presentes.has(exigido));
}

function repetidos<T>(valores: readonly T[]): readonly T[] {
  return [...new Set(valores.filter((valor, indice) => valores.indexOf(valor) !== indice))];
}

/** Lo que el libro está obligado a cubrir y vive en la biblioteca. */
export interface Exigencias {
  readonly hitos: readonly IdHito[];
  readonly recursos: readonly IdRecurso[];
}

/** Compromisos del encargo que ningún capítulo asume, o que asumen varios cuando debe ser uno. */
export function huecosDelPlan(plan: readonly PlanDeVolumen[], exigencias: Exigencias): readonly string[] {
  const capitulos = capitulosDe(plan);
  const secciones = Array.from({ length: TOTAL_SECCIONES_DE_ORIGEN }, (_, indice) => indice + 1);
  const carpetasNarradas = CARPETAS.filter((carpeta) => carpeta !== '00_fuentes_origen');

  type Lector<T> = (capitulo: PlanDeCapitulo) => readonly T[];
  const faltan = <T extends string | number>(que: string, exigidos: readonly T[], leer: Lector<T>) =>
    sinCubrir(exigidos, capitulos.flatMap(leer)).map(
      (valor) => `${que} ${valor} no tiene capítulo responsable`,
    );
  const sobran = <T extends string | number>(que: string, leer: Lector<T>) =>
    repetidos(capitulos.flatMap(leer)).map((valor) => `${que} ${valor} tiene más de un capítulo responsable`);

  const carpetas = plan.flatMap((volumen) => volumen.carpetas);
  return [
    ...faltan('El bloque', BLOQUES, (c) => c.bloques),
    ...faltan('La sección de origen', secciones, (c) => c.seccionesOrigen),
    ...faltan('El mito', MITOS, (c) => c.mitos),
    ...faltan('El laboratorio', LABORATORIOS, (c) => c.laboratorios),
    ...faltan('El hito', exigencias.hitos, (c) => c.hitos),
    ...faltan('La obra', exigencias.recursos, (c) => [...c.fuentes, ...c.lecturas]),
    ...sinCubrir(carpetasNarradas, carpetas).map(
      (carpeta) => `La carpeta ${carpeta} no tiene volumen responsable`,
    ),
    ...sobran('El mito', (c) => c.mitos),
    ...sobran('El término', (c) => c.terminos),
    ...sobran('La lámina', (c) => c.laminas),
    ...sobran('La vista de rayos X', (c) => c.rayosx),
    ...sobran('El instrumento', (c) => c.instrumentos),
  ];
}

/** Incoherencias internas: identificadores, orden de lectura y referencias. */
export function incoherenciasDelPlan(plan: readonly PlanDeVolumen[]): readonly string[] {
  const capitulos = capitulosDe(plan);
  const posicion = new Map<IdCapitulo, number>(capitulos.map((capitulo, indice) => [capitulo.id, indice]));
  const defectos: string[] = [
    ...repetidos(capitulos.map((c) => c.id)).map((id) => `El capítulo ${id} está repetido`),
    ...repetidos(capitulos.map((c) => `${volumenDe(c.id)}/${c.slug}`)).map(
      (ruta) => `La ruta ${ruta} está repetida`,
    ),
  ];
  for (const volumen of plan) {
    volumen.capitulos.forEach((capitulo, indice) => {
      const esperado = `v${volumen.numero}-c${String(indice + 1).padStart(2, '0')}`;
      if (capitulo.id !== esperado) defectos.push(`${capitulo.id} ocupa el lugar de ${esperado}`);
    });
  }
  capitulos.forEach((capitulo, indice) => {
    for (const previo of capitulo.prerrequisitos) {
      const lugar = posicion.get(previo);
      if (lugar === undefined) defectos.push(`${capitulo.id} exige ${previo}, que no existe`);
      else if (lugar >= indice) defectos.push(`${capitulo.id} exige ${previo}, que se lee después`);
    }
    for (const afin of capitulo.dialogaCon) {
      if (!posicion.has(afin)) defectos.push(`${capitulo.id} dialoga con ${afin}, que no existe`);
    }
    for (const tema of repetidos(capitulo.temas.map((t) => t.id))) {
      defectos.push(`${capitulo.id} compromete dos veces el tema «${tema}»`);
    }
    const { laminas, rayosx, laboratorios, instrumentos } = capitulo;
    if ([...laminas, ...rayosx, ...laboratorios, ...instrumentos].length === 0) {
      defectos.push(
        `${capitulo.id} no tiene nada que tocar: ni lámina, ni rayos X, ni laboratorio, ni instrumento`,
      );
    }
  });
  return defectos;
}
