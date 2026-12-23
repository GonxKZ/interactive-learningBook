/**
 * De los datos originales a la biblioteca que leen las páginas: se comprueban, se corrigen sus textos
 * y se traducen al dominio. Es lo mismo con la biblioteca delante que solo con la instantánea, porque la
 * instantánea es una proyección fiel de los maestros.
 *
 * No se detiene en el primer problema: los reúne todos, en el orden en que aparecen, para que quien
 * construye el libro los arregle de una vez.
 */
import type { DecisionDeAcceso } from '../catalogo/acceso.ts';
import { comprobarAnadidas, marcarAnadidas } from '../catalogo/anadidas.ts';
import type { ObraAnadida } from '../catalogo/anadidas.ts';
import { defectosDeLasObras } from '../catalogo/coherencia.ts';
import { corregirObras, defectosTrasCorregir } from '../catalogo/correcciones.ts';
import type { CorreccionDeObra } from '../catalogo/correcciones.ts';
import type { Prerrequisito, Recurso } from '../catalogo/recurso.ts';
import { traducirCatalogo } from '../catalogo/traducir.ts';
import type { FichaEscrita } from '../catalogo/traducir.ts';
import type { IdRecurso } from '../compartido/identificadores.ts';
import type { Hipergrafo } from './hipergrafo.ts';
import { defectosDeIntegridad } from './integridad.ts';
import type { DatosOriginales } from './original.ts';
import { corregirTextos } from './textos.ts';
import type { CorreccionAplicada, CorreccionDeContenido, TextosDelGrafo } from './textos.ts';
import { traducirGrafo } from './traducir.ts';
import { identificadoresALaVista } from './visibles.ts';

/** Lo que se escribe a mano en `datos/`: tablas de decisiones, correcciones y fichas. */
export interface Correcciones {
  readonly accesos: ReadonlyMap<IdRecurso, DecisionDeAcceso>;
  readonly prerrequisitos: ReadonlyMap<string, Prerrequisito>;
  readonly grafo: readonly CorreccionDeContenido[];
  readonly ortografia: TextosDelGrafo;
  readonly fichas: readonly FichaEscrita[];
  /** Lo que el catálogo dice mal de una obra, comprobado en su archivo. */
  readonly catalogo: readonly CorreccionDeObra[];
  /** Las obras que el libro cita y la biblioteca no tiene. */
  readonly anadidas?: readonly ObraAnadida[];
}

export interface BibliotecaPreparada {
  readonly recursos: ReadonlyMap<IdRecurso, Recurso>;
  readonly hipergrafo: Hipergrafo;
  /** Lo que se ha corregido en cada obra y en cada elemento del grafo, para que su página pueda decirlo. */
  readonly correcciones: ReadonlyMap<string, readonly CorreccionAplicada[]>;
  /** Obras de la biblioteca que todavía usan el texto del catálogo porque nadie ha escrito su ficha. */
  readonly sinFicha: readonly IdRecurso[];
}

export type Preparacion =
  | { readonly ok: true; readonly valor: BibliotecaPreparada }
  | { readonly ok: false; readonly problemas: readonly string[] };

export function prepararBiblioteca(datos: DatosOriginales, correcciones: Correcciones): Preparacion {
  const textos = corregirTextos(datos, correcciones.ortografia, correcciones.grafo);
  const obras = corregirObras(datos.obras, correcciones.catalogo);
  const grafo = traducirGrafo({ ...textos.datos, obras: obras.obras });
  const { anadidas = [] } = correcciones;
  const sumadas = comprobarAnadidas(anadidas, obras.obras);
  const catalogo = traducirCatalogo([...obras.obras, ...sumadas.obras], correcciones);
  const recursos = marcarAnadidas(catalogo.recursos, anadidas);
  const problemas = [
    ...defectosDeLasObras(datos.obras),
    ...defectosDeIntegridad(datos),
    ...textos.problemas,
    ...obras.problemas,
    ...defectosTrasCorregir(obras),
    ...grafo.problemas,
    ...sumadas.problemas,
    ...catalogo.problemas,
    ...identificadoresALaVista(recursos, grafo.hipergrafo),
  ];
  if (problemas.length > 0) return { ok: false, problemas };
  return {
    ok: true,
    valor: {
      recursos,
      hipergrafo: grafo.hipergrafo,
      correcciones: new Map([...textos.correcciones, ...obras.anotaciones]),
      sinFicha: catalogo.sinFicha.filter((id) => recursos.get(id)?.anadida === undefined),
    },
  };
}
