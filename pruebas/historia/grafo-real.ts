/**
 * El grafo de verdad, leído de la biblioteca primaria para probar las consultas y la disposición con
 * los 187 hitos. No se copia nada al repositorio: si la biblioteca no está, como en la integración
 * continua, estas pruebas no se ejecutan. Se localiza como dice el ADR 0003: subiendo por las carpetas
 * o con `BIBLIOTECA_RAIZ`.
 *
 * Es provisional. Cuando «biblioteca» entregue `abrirBiblioteca()`, con los textos corregidos, se
 * sustituye por ella.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { z } from 'zod';
import { CARPETAS, esIdHito } from '#dominio/compartido/identificadores.ts';
import type {
  IdArista,
  IdCarpeta,
  IdHiperarista,
  IdHito,
  IdRuta,
  NumeroDeVolumen,
} from '#dominio/compartido/identificadores.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { TIPOS_DEL_ORIGINAL } from '#dominio/hipergrafo/hipergrafo.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';

const ARCHIVO = 'GRAFO_RELACIONAL_Y_CRONOLOGIA.json';

function localizar(): string | null {
  const indicada = process.env['BIBLIOTECA_RAIZ'];
  if (indicada !== undefined && indicada !== '') {
    const ruta = join(resolve(indicada), ARCHIVO);
    return existsSync(ruta) ? ruta : null;
  }
  for (let carpeta = resolve(import.meta.dirname); ; carpeta = dirname(carpeta)) {
    const ruta = join(carpeta, ARCHIVO);
    if (existsSync(ruta)) return ruta;
    if (dirname(carpeta) === carpeta) return null;
  }
}

const empiezaPor = (inicio: string) => (valor: unknown) =>
  typeof valor === 'string' && valor.startsWith(inicio) && valor.length > inicio.length;

const idHito = z.custom<IdHito>((valor) => typeof valor === 'string' && esIdHito(valor));
const idArista = z.custom<IdArista>(empiezaPor('e-'));
const idHiperarista = z.custom<IdHiperarista>(empiezaPor('he-'));
const idRuta = z.custom<IdRuta>(empiezaPor('track-'));
const carpeta = z.enum(CARPETAS);
const intervalo = z
  .tuple([z.number().int(), z.number().int()])
  .transform(([desde, hasta]) => ({ desde, hasta }));

const DIRECCIONES = { bottom_up: 'ascendente', top_down: 'descendente', thematic: 'tematica' } as const;

const esquema = z.object({
  milestones: z.array(
    z.object({
      id: idHito,
      year: z.number().int(),
      era: z.string(),
      evolutionary_arc: z.string(),
      title: z.string(),
      domain_folders: z.array(carpeta),
      resource_ids: z.array(z.string()),
      previous_problem: z.string(),
      mechanism_or_pattern: z.string(),
      what_it_solved: z.string(),
      new_limit_or_cost: z.string(),
      year_span: intervalo,
    }),
  ),
  edges: z.array(
    z.object({
      id: idArista,
      source: z.union([idHito, carpeta]),
      target: z.union([idHito, carpeta]),
      type: z.enum(TIPOS_DEL_ORIGINAL),
      rationale: z.string(),
    }),
  ),
  hyperedges: z.array(
    z.object({
      id: idHiperarista,
      title: z.string(),
      theme: z.string(),
      folders: z.array(carpeta),
      landmark_resource_ids: z.array(z.string()),
      milestone_ids: z.array(idHito),
      year_span: intervalo,
    }),
  ),
  reading_tracks: z.array(
    z.object({
      id: idRuta,
      title: z.string(),
      direction: z.enum(['bottom_up', 'top_down', 'thematic']),
      level: z.string(),
      description: z.string(),
      folders: z.array(carpeta),
      resource_ids: z.array(z.string()),
    }),
  ),
});

function leer(ruta: string): Hipergrafo {
  const original = esquema.parse(JSON.parse(readFileSync(ruta, 'utf8')));
  return {
    hitos: original.milestones.map((hito) => ({
      id: hito.id,
      anio: hito.year,
      aniosDeSusFuentes: hito.year_span,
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
    })),
    aristas: original.edges.map((arista) => ({
      id: arista.id,
      tipo: arista.type,
      desde: arista.source,
      hacia: arista.target,
      porQue: arista.rationale,
    })),
    hiperaristas: original.hyperedges.map((hiperarista) => ({
      id: hiperarista.id,
      titulo: hiperarista.title,
      tema: hiperarista.theme,
      aniosDeSusFuentes: hiperarista.year_span,
      carpetas: hiperarista.folders,
      recursos: hiperarista.landmark_resource_ids,
      hitos: hiperarista.milestone_ids,
    })),
    rutas: original.reading_tracks.map((ruta) => ({
      id: ruta.id,
      titulo: ruta.title,
      direccion: DIRECCIONES[ruta.direction],
      nivel: ruta.level,
      descripcion: ruta.description,
      carpetas: ruta.folders,
      recursos: ruta.resource_ids,
    })),
    carpetas: [],
  };
}

const ruta = localizar();

/** `null` si en esta máquina no está la biblioteca. */
export const grafoReal: Hipergrafo | null = ruta === null ? null : leer(ruta);

/**
 * Las carpetas de cada volumen, como las fijan los planes de los volúmenes, sin capítulos. Basta para
 * situar cada hito en su estrato mientras los planes no están en la rama principal.
 */
const CARPETAS_DE_CADA_VOLUMEN: Readonly<Record<NumeroDeVolumen, readonly IdCarpeta[]>> = {
  1: [
    '01_fundamentos_calculo_y_maquina',
    '02_cpu_caches_y_transferencia',
    '14_sistemas_embebidos_y_bare_metal',
  ],
  2: ['03_sistema_operativo_y_memoria_virtual', '04_ontologia_y_gestion_de_memoria'],
  3: ['05_historia_y_evolucion_de_lenguajes', '06_sintaxis_semantica_y_compiladores'],
  4: ['07_c_y_cpp_estandares_y_modelo_de_objetos', '08_tipado_estatico_genericos_y_metaprogramacion'],
  5: ['09_paradigmas_java_gc_y_python', '10_rust_ownership_y_seguridad_de_memoria'],
  6: [
    '11_estructuras_de_datos_y_layout',
    '12_concurrencia_paralelismo_y_modelos_de_memoria',
    '13_optimizacion_verificable_y_simd',
  ],
  7: ['15_videojuegos_motores_dod_y_ecs', '16_patrones_diseno_y_arquitectura_sistemas'],
  8: ['17_gpu_cuda_y_computacion_heterogenea'],
};

export const planPorCarpetas: readonly PlanDeVolumen[] = ([1, 2, 3, 4, 5, 6, 7, 8] as const).map(
  (numero) => ({
    numero,
    nombre: `Volumen ${numero}`,
    titulo: `Volumen ${numero}`,
    resumen: '',
    carpetas: CARPETAS_DE_CADA_VOLUMEN[numero],
    capitulos: [],
  }),
);
