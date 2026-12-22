/**
 * Un libro hecho con lo que ya existe de verdad, para probar el buscador contra nombres reales.
 *
 * `datos/libro-real.json` es una instantánea del 16 de diciembre de 2026: los planes de los ocho
 * volúmenes (cada capítulo con los términos que construye), los apartados del capítulo modelo, las obras
 * publicables del catálogo (sin copias ni documentos de origen) y los hitos, temas, rutas y colecciones
 * del grafo, con el texto sin tildes de entonces. Solo lleva metadatos. Cuando la biblioteca tenga su
 * instantánea en `datos/instantanea/`, las obras saldrán de allí.
 *
 * Casi ningún término tiene todavía su nombre escrito. Aquí se llaman como su identificador sin guiones,
 * salvo los que busca la batería, que llevan su nombre en español, en inglés y sus variantes. Todos los
 * capítulos cuentan como escritos: así se busca en el libro tal como será.
 */
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import type { Libro } from '../../src/application/libro/libro.ts';
import { CARPETAS, VOLUMENES } from '../../src/domain/compartido/identificadores.ts';
import type { Seccion } from '../../src/domain/conexiones/sentidos.ts';
import {
  armarLibro,
  capitulo,
  carpeta,
  hiperarista,
  hito,
  obra,
  ruta,
  termino,
  volumen,
} from '../../src/application/busqueda/_pruebas/fabrica.ts';

const Datos = z.object({
  volumenes: z.array(
    z.object({
      numero: z.literal(VOLUMENES),
      titulo: z.string(),
      capitulos: z.array(z.object({ id: z.string(), titulo: z.string(), terminos: z.array(z.string()) })),
    }),
  ),
  apartados: z.array(
    z.object({
      id: z.templateLiteral([z.string(), '#', z.string()]),
      titulo: z.string(),
      nivel: z.literal([2, 3]),
    }),
  ),
  obras: z.array(
    z.tuple([z.string(), z.string(), z.array(z.string()), z.number(), z.number(), z.enum(CARPETAS)]),
  ),
  hitos: z.array(z.tuple([z.templateLiteral(['ms-', z.string()]), z.number(), z.string()])),
  hiperaristas: z.array(z.tuple([z.templateLiteral(['he-', z.string()]), z.string()])),
  rutas: z.array(z.tuple([z.templateLiteral(['track-', z.string()]), z.string()])),
  carpetas: z.array(z.tuple([z.enum(CARPETAS), z.string()])),
});

/**
 * Los términos que busca la batería: nombre en español, en inglés y otras formas de llamarlos. Es un mapa
 * y no un objeto porque hay términos que se llaman `constructor`.
 */
const NOMBRES = new Map<string, readonly [string, string, ...string[]]>(
  Object.entries({
    'linea-de-cache': ['línea de caché', 'cache line'],
    'comparticion-falsa': ['compartición falsa', 'false sharing'],
    vtable: ['tabla virtual', 'virtual table', 'vtable', 'virtual method table'],
    tlb: ['TLB', 'translation lookaside buffer'],
    'invalidacion-de-tlb': ['invalidación de la TLB', 'TLB shootdown'],
    'memoria-virtual': ['memoria virtual', 'virtual memory'],
    'fallo-de-pagina': ['fallo de página', 'page fault'],
    'tabla-de-paginas': ['tabla de páginas', 'page table'],
    'pagina-enorme': ['página enorme', 'huge page'],
    'conjunto-de-trabajo': ['conjunto de trabajo', 'working set'],
    'cambio-de-contexto': ['cambio de contexto', 'context switch'],
    'llamada-al-sistema': ['llamada al sistema', 'system call', 'syscall'],
    interbloqueo: ['interbloqueo', 'deadlock'],
    semaforo: ['semáforo', 'semaphore'],
    'condicion-de-carrera': ['condición de carrera', 'race condition'],
    'carrera-de-datos': ['carrera de datos', 'data race'],
    'prediccion-de-saltos': ['predicción de saltos', 'branch prediction'],
    'ejecucion-fuera-de-orden': ['ejecución fuera de orden', 'out-of-order execution'],
    'bufer-de-reordenacion': ['búfer de reordenación', 'reorder buffer', 'ROB'],
    'coherencia-de-cache': ['coherencia de caché', 'cache coherence'],
    'protocolo-mesi': ['protocolo MESI', 'MESI protocol'],
    simd: ['SIMD', 'single instruction, multiple data'],
    numa: ['NUMA', 'non-uniform memory access'],
    raii: ['RAII', 'resource acquisition is initialization'],
    'comprobador-de-prestamos': ['comprobador de préstamos', 'borrow checker'],
    propiedad: ['propiedad', 'ownership'],
    'recoleccion-de-basura': ['recolección de basura', 'garbage collection', 'GC'],
    'conteo-de-referencias': ['conteo de referencias', 'reference counting'],
    'uso-tras-liberar': ['uso tras liberar', 'use after free', 'UAF'],
    'doble-liberacion': ['doble liberación', 'double free'],
    'desbordamiento-de-bufer': ['desbordamiento de búfer', 'buffer overflow'],
    'comportamiento-indefinido': ['comportamiento indefinido', 'undefined behavior', 'UB'],
    'puntero-colgante': ['puntero colgante', 'dangling pointer'],
    'convencion-de-llamada': ['convención de llamada', 'calling convention'],
    'asignacion-de-registros': ['asignación de registros', 'register allocation'],
    'forma-ssa': ['forma SSA', 'static single assignment form', 'SSA'],
    'compilacion-jit': ['compilación JIT', 'just-in-time compilation', 'JIT'],
    'divergencia-de-warp': ['divergencia de warp', 'warp divergence'],
    'teorema-cap': ['teorema CAP', 'CAP theorem'],
    'confirmacion-en-dos-fases': ['confirmación en dos fases', 'two-phase commit', '2PC'],
    'bucle-de-juego': ['bucle de juego', 'game loop'],
    'maquina-de-turing': ['máquina de Turing', 'Turing machine'],
    'problema-de-la-parada': ['problema de la parada', 'halting problem'],
    'complemento-a-dos': ['complemento a dos', "two's complement"],
    'duracion-de-almacenamiento': ['duración de almacenamiento', 'storage duration'],
    'reloj-de-lamport': ['reloj de Lamport', 'Lamport clock'],
  }),
);

export function libroReal(): Libro {
  const datos = Datos.parse(
    JSON.parse(readFileSync(new URL('datos/libro-real.json', import.meta.url), 'utf8')),
  );
  const ids = [
    ...new Set(datos.volumenes.flatMap(({ capitulos }) => capitulos.flatMap((uno) => uno.terminos))),
  ];
  const terminos = ids.map((id) => {
    const [nombre, ingles, ...variantes] = NOMBRES.get(id) ?? [id.replaceAll('-', ' '), ''];
    return termino(id, nombre, ingles, variantes);
  });
  const apartados = new Map<string, Seccion[]>();
  for (const apartado of datos.apartados) {
    const suyo = apartado.id.slice(0, apartado.id.indexOf('#'));
    apartados.set(suyo, [...(apartados.get(suyo) ?? []), apartado]);
  }
  return armarLibro({
    volumenes: datos.volumenes.map(({ numero, capitulos }) =>
      volumen(
        numero,
        capitulos.map(({ id, titulo, terminos: suyos }) => capitulo(id, titulo, suyos)),
      ),
    ),
    secciones: datos.volumenes.flatMap(({ capitulos }) =>
      capitulos.map(({ id }) => [id, apartados.get(id) ?? []] as const),
    ),
    terminos,
    recursos: datos.obras.map(([id, titulo, autores, anio, anioOriginal, suya]) =>
      obra(id, titulo, autores, anio, { anioOriginal, carpeta: suya }),
    ),
    hitos: datos.hitos.map(([id, anio, titulo]) => hito(id, anio, titulo)),
    hiperaristas: datos.hiperaristas.map(([id, titulo]) => hiperarista(id, titulo)),
    rutas: datos.rutas.map(([id, titulo]) => ruta(id, titulo)),
    carpetas: datos.carpetas.map(([id, titulo]) => carpeta(id, titulo)),
  });
}
