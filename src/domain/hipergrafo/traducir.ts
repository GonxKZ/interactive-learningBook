/**
 * Del grafo original al `Hipergrafo` del dominio. Los textos llegan ya corregidos (`textos.ts`).
 *
 * `year_span` pasa a `aniosDeSusFuentes`, porque es el intervalo de publicación de las obras que lo
 * documentan, no la fecha de lo que ocurrió. Se descartan la categoría de cada hito, que repite la
 * carpeta, y las rutas de archivo, que repiten las de sus obras.
 */
import { BLOQUES } from '../compartido/identificadores.ts';
import type { Bloque } from '../compartido/identificadores.ts';
import type { Carpeta, Hipergrafo, Intervalo, Ruta } from './hipergrafo.ts';
import type { ObraOriginal } from '../catalogo/original.ts';
import type {
  AristaOriginal,
  CarpetaOriginal,
  DatosOriginales,
  DireccionDelGrafo,
  IntervaloOriginal,
  NivelDeRuta,
} from './original.ts';

/** Así llama el grafo a los bloques de la carpeta 00, que habla de todos. */
const TODOS_LOS_BLOQUES = 'Transversal A-T';

const DIRECCIONES: Readonly<Record<DireccionDelGrafo, Ruta['direccion']>> = {
  bottom_up: 'ascendente',
  top_down: 'descendente',
  thematic: 'tematica',
};

const NIVELES: Readonly<Record<NivelDeRuta, string>> = {
  'intro -> avanzado': 'De introductorio a avanzado',
  'intermedio -> avanzado': 'De intermedio a avanzado',
};

const intervalo = ([desde, hasta]: IntervaloOriginal): Intervalo => ({ desde, hasta });

/**
 * Dos familias de aristas se escribieron para una máquina: 41 nombran sus carpetas por el identificador
 * («Dominar 01_… antes de abordar 02_…») y 32 ponen de ejemplo identificadores de obras («Comparten 2
 * fuente(s) primaria(s) identicas por SHA-256 (ej. …)»). Se reescriben con los títulos, que es lo que
 * lee el lector, y se comprueba lo que afirman.
 */
const DOMINAR_ANTES = /^Dominar (\S+) antes de abordar (\S+)$/u;
const COMPARTEN = /^Comparten (\d+) fuente\(s\) primaria\(s\) id[eé]nticas por SHA-256 \(ej\. ([^)]+)\)$/u;

/** «A», «B» y «C». */
function enumerar(titulos: readonly string[]): string {
  const citados = titulos.map((titulo) => `«${titulo}»`);
  if (citados.length < 2) return citados.join('');
  return `${citados.slice(0, -1).join(', ')} y ${citados.slice(-1).join('')}`;
}

interface Referencias {
  readonly carpetas: ReadonlyMap<string, string>;
  readonly obras: ReadonlyMap<string, ObraOriginal>;
  /** Las carpetas que guardan cada archivo, por su SHA-256. */
  readonly carpetasDelArchivo: ReadonlyMap<string | null, ReadonlySet<string>>;
}

function referencias(datos: DatosOriginales): Referencias {
  const carpetasDelArchivo = new Map<string | null, Set<string>>();
  for (const obra of datos.obras) {
    if (obra.sha256 === null) continue;
    const carpetas = carpetasDelArchivo.get(obra.sha256) ?? new Set<string>();
    carpetas.add(obra.topic_folder);
    carpetasDelArchivo.set(obra.sha256, carpetas);
  }
  return {
    carpetas: new Map(datos.carpetas.map((carpeta) => [carpeta.id, carpeta.title])),
    obras: new Map(datos.obras.map((obra) => [obra.id, obra])),
    carpetasDelArchivo,
  };
}

function porQue(arista: AristaOriginal, de: Referencias, problemas: string[]): string {
  const enLasDos = (carpetas: ReadonlySet<string> | undefined): boolean =>
    carpetas?.has(arista.source) === true && carpetas.has(arista.target);
  return arista.rationale
    .replace(DOMINAR_ANTES, (original: string, antes: string, despues: string) => {
      const [primera, segunda] = [de.carpetas.get(antes), de.carpetas.get(despues)];
      if (primera === undefined || segunda === undefined) return original;
      return `Dominar «${primera}» antes de abordar «${segunda}»`;
    })
    .replace(COMPARTEN, (_: string, cifra: string, ejemplos: string) => {
      const donde = `«${arista.id}».rationale`;
      const cuantas = Number(cifra);
      const compartidos = [...de.carpetasDelArchivo.values()].filter(enLasDos).length;
      if (cuantas !== compartidos) {
        problemas.push(
          `${donde} dice que las dos carpetas comparten ${cuantas} fuentes y comparten ${compartidos}.`,
        );
      }
      const titulos: string[] = [];
      for (const id of ejemplos.split(', ')) {
        const obra = de.obras.get(id);
        if (obra === undefined)
          problemas.push(`${donde} pone de ejemplo «${id}», que no está en el catálogo.`);
        else if (!enLasDos(de.carpetasDelArchivo.get(obra.sha256))) {
          problemas.push(`${donde} pone de ejemplo «${id}», que no está en las dos carpetas.`);
        } else titulos.push(obra.title);
      }
      if (cuantas === 1)
        return `Comparten una fuente primaria, archivada en las dos carpetas: ${enumerar(titulos)}.`;
      const lista = cuantas === titulos.length ? ':' : '; entre ellas,';
      return `Comparten ${cuantas} fuentes primarias, archivadas en las dos carpetas${lista} ${enumerar(titulos)}.`;
    });
}

const esBloque = (valor: string): valor is Bloque => BLOQUES.some((bloque) => bloque === valor);

function bloques(carpeta: CarpetaOriginal, problemas: string[]): Carpeta['bloques'] {
  if (carpeta.prompt_blocks.length === 1 && carpeta.prompt_blocks[0] === TODOS_LOS_BLOQUES) return 'todos';
  for (const valor of carpeta.prompt_blocks) {
    if (!esBloque(valor)) {
      problemas.push(`«${carpeta.id}»: prompt_blocks nombra «${valor}», que no es un bloque del encargo.`);
    }
  }
  return carpeta.prompt_blocks.filter(esBloque);
}

export interface GrafoTraducido {
  readonly hipergrafo: Hipergrafo;
  readonly problemas: readonly string[];
}

export function traducirGrafo(datos: DatosOriginales): GrafoTraducido {
  const problemas: string[] = [];
  const hitos = [...datos.hitos]
    .sort((a, b) => a.year - b.year || (a.id < b.id ? -1 : 1))
    .map((hito) => ({
      id: hito.id,
      anio: hito.year,
      aniosDeSusFuentes: intervalo(hito.year_span),
      fechas: {},
      titulo: hito.title,
      era: hito.era,
      arco: hito.evolutionary_arc,
      carpetas: hito.domain_folders,
      recursos: hito.resource_ids,
      problemaPrevio: hito.previous_problem,
      mecanismo: hito.mechanism_or_pattern,
      queResolvio: hito.what_it_solved,
      nuevoLimite: hito.new_limit_or_cost,
    }));
  const de = referencias(datos);
  const hipergrafo: Hipergrafo = {
    hitos,
    aristas: datos.aristas.map((arista) => ({
      id: arista.id,
      tipo: arista.type,
      desde: arista.source,
      hacia: arista.target,
      porQue: porQue(arista, de, problemas),
    })),
    hiperaristas: datos.hiperaristas.map((he) => ({
      id: he.id,
      titulo: he.title,
      tema: he.theme,
      aniosDeSusFuentes: intervalo(he.year_span),
      carpetas: he.folders,
      recursos: he.landmark_resource_ids,
      hitos: he.milestone_ids,
    })),
    rutas: datos.rutas.map((ruta) => ({
      id: ruta.id,
      titulo: ruta.title,
      direccion: DIRECCIONES[ruta.direction],
      nivel: NIVELES[ruta.level],
      descripcion: ruta.description,
      carpetas: ruta.folders,
      recursos: ruta.resource_ids,
    })),
    carpetas: datos.carpetas.map((carpeta) => ({
      id: carpeta.id,
      titulo: carpeta.title,
      pilar: carpeta.pillar,
      descripcion: carpeta.description,
      bloques: bloques(carpeta, problemas),
      prerrequisitos: carpeta.prerequisites,
      continuaEn: carpeta.downstream_folders,
      hiperaristas: carpeta.hyperedge_ids,
      entradas: carpeta.entry_point_ids,
    })),
  };
  return { hipergrafo, problemas };
}
