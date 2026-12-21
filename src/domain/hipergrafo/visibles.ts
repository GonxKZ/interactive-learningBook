/**
 * Ningún identificador debe llegar a la vista del lector: ni el de una carpeta («01_fundamentos_…»), ni
 * el de un hito, una arista, un tema o una ruta, ni el de una obra. Se revisa cada texto que una página
 * puede mostrar, después de corregirlo y traducirlo.
 */
import type { Recurso } from '../catalogo/recurso.ts';
import type { IdRecurso } from '../compartido/identificadores.ts';
import type { Hipergrafo } from './hipergrafo.ts';

/** Palabras unidas por guiones, guiones bajos o puntos, enteras: «norma-c», no «Xnorma-c» ni «norma-cpp». */
const PALABRA = /[\p{L}\p{N}]+(?:[._-][\p{L}\p{N}]+)*/gu;

type Textos = readonly (readonly [campo: string, textos: readonly string[]])[];

function textosDeUnRecurso(recurso: Recurso): Textos {
  return [
    ['titulo', [recurso.titulo]],
    ['autores', recurso.autores],
    ['temas', recurso.temas],
    ['licencia', [recurso.licencia]],
    ['familiaDeLicencia', [recurso.familiaDeLicencia]],
    ['porQueEsencial', [recurso.porQueEsencial]],
    ['resumen', [recurso.resumen]],
    ['prerrequisitos', recurso.prerrequisitos.flatMap((p) => (p.clase === 'saber' ? [p.texto] : []))],
  ];
}

function textosDelGrafo(hipergrafo: Hipergrafo): readonly (readonly [id: string, textos: Textos])[] {
  return [
    ...hipergrafo.hitos.map(
      (hito) =>
        [
          hito.id,
          [
            ['titulo', [hito.titulo]],
            ['era', [hito.era]],
            ['arco', [hito.arco]],
            ['problemaPrevio', [hito.problemaPrevio]],
            ['mecanismo', [hito.mecanismo]],
            ['queResolvio', [hito.queResolvio]],
            ['nuevoLimite', [hito.nuevoLimite]],
            ['fechas', Object.values(hito.fechas).map((fecha) => fecha.que)],
          ],
        ] as const,
    ),
    ...hipergrafo.aristas.map((arista) => [arista.id, [['porQue', [arista.porQue]]]] as const),
    ...hipergrafo.hiperaristas.map(
      (he) =>
        [
          he.id,
          [
            ['titulo', [he.titulo]],
            ['tema', [he.tema]],
          ],
        ] as const,
    ),
    ...hipergrafo.rutas.map(
      (ruta) =>
        [
          ruta.id,
          [
            ['titulo', [ruta.titulo]],
            ['nivel', [ruta.nivel]],
            ['descripcion', [ruta.descripcion]],
          ],
        ] as const,
    ),
    ...hipergrafo.carpetas.map(
      (carpeta) =>
        [
          carpeta.id,
          [
            ['titulo', [carpeta.titulo]],
            ['pilar', [carpeta.pilar]],
            ['descripcion', [carpeta.descripcion]],
          ],
        ] as const,
    ),
  ];
}

export function identificadoresALaVista(
  recursos: ReadonlyMap<IdRecurso, Recurso>,
  hipergrafo: Hipergrafo,
): readonly string[] {
  const identificadores = new Set<string>([
    ...recursos.keys(),
    ...hipergrafo.hitos.map((hito) => hito.id),
    ...hipergrafo.aristas.map((arista) => arista.id),
    ...hipergrafo.hiperaristas.map((he) => he.id),
    ...hipergrafo.rutas.map((ruta) => ruta.id),
    ...hipergrafo.carpetas.map((carpeta) => carpeta.id),
  ]);
  const elementos = [
    ...[...recursos.values()].map((recurso) => [recurso.id, textosDeUnRecurso(recurso)] as const),
    ...textosDelGrafo(hipergrafo),
  ];
  return elementos.flatMap(([id, campos]) =>
    campos.flatMap(([campo, textos]) => {
      const vistos = new Set(textos.flatMap((texto) => texto.match(PALABRA) ?? []));
      return [...vistos]
        .filter((palabra) => identificadores.has(palabra))
        .map((palabra) => `«${id}».${campo} enseña al lector el identificador «${palabra}».`);
    }),
  );
}
