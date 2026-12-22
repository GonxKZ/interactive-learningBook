/**
 * Un libro pequeño para probar los componentes editoriales mientras no estén los almacenes de verdad.
 *
 * Los términos son los de `contenido/ontologia/`; las obras y los hitos, copias de los datos maestros. El
 * plan es un trozo del esqueleto con sus nombres y títulos reales. Lo inventado para la prueba (apartados
 * y conexiones) solo describe la forma del libro, no afirma nada sobre el mundo.
 */
import type { Biblioteca, Contenido, Libro } from '#aplicacion/libro/libro.ts';
import ambito from '#contenido/ontologia/ambito.ts';
import duracion from '#contenido/ontologia/duracion-de-almacenamiento.ts';
import nombre from '#contenido/ontologia/nombre.ts';
import objeto from '#contenido/ontologia/objeto.ts';
import vidaUtil from '#contenido/ontologia/vida-util.ts';
import type { IdCapitulo, IdTermino } from '#dominio/compartido/identificadores.ts';
import { indexarConexiones } from '#dominio/conexiones/conexiones.ts';
import type { Conexion, Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Seccion } from '#dominio/conexiones/sentidos.ts';
import { planificar } from '#dominio/curriculo/capitulo.ts';
import type { BorradorDeCapitulo, PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { Hito } from '#dominio/hipergrafo/hipergrafo.ts';
import type { Termino } from '#dominio/ontologia/termino.ts';
import { JLS, mitoDePrueba } from './mito.ts';
import { OBRAS } from './obras.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const MCCARTHY = '05-1979-mccarthy-hopl1-history-of-lisp';

export const TERMINOS: readonly Termino[] = [objeto, nombre, ambito, duracion, vidaUtil];

export const HITOS: readonly Hito[] = [
  {
    id: 'ms-1960-algol60-bnf-blocks',
    anio: 1960,
    aniosDeSusFuentes: { desde: 1960, hasta: 1963 },
    fechas: {},
    titulo: 'ALGOL 60: notación BNF, bloques estructurados y ámbito léxico',
    era: '1957-1979: Lenguajes fundacionales, VM, UNIX y arquitectura',
    arco: 'Historia de lenguajes y compilación',
    carpetas: ['05_historia_y_evolucion_de_lenguajes'],
    recursos: ['05-1960-naur-backus-report-algol60'],
    problemaPrevio:
      'Los lenguajes carecían de especificación sintáctica formal independiente de la máquina y mezclaban variables globales planas.',
    mecanismo:
      'Gramática libre de contexto en Backus-Naur Form (BNF), bloques anidados con ámbito léxico y procedimientos recursivos.',
    queResolvio:
      'Estableció la sintaxis estructural y el formalismo gramatical del que derivan C, Pascal, Simula, Java y casi todos los lenguajes imperativos.',
    nuevoLimite:
      'Semántica costosa de call-by-name y ausencia de E/S estandarizada limitaron su adopción comercial directa.',
  },
  {
    id: 'ms-1960-mccarthy-lisp-gc',
    anio: 1960,
    aniosDeSusFuentes: { desde: 1960, hasta: 1979 },
    fechas: {
      invencion: {
        anio: 1956,
        que: 'Entre el verano de 1956 y el de 1958, John McCarthy reúne la mayoría de las ideas clave de LISP.',
        cita: { recurso: MCCARTHY, lugar: '§1' },
      },
      implementacion: {
        anio: 1958,
        que: 'En otoño de 1958 empieza la implementación en el MIT: las primeras funciones se traducen a mano a ensamblador.',
        cita: { recurso: MCCARTHY, lugar: '§3' },
      },
    },
    titulo: 'Lisp: funciones recursivas simbólicas, código-como-datos y Garbage Collection',
    era: '1957-1979: Lenguajes fundacionales, VM, UNIX y arquitectura',
    arco: 'Runtimes, FP y GC',
    carpetas: ['05_historia_y_evolucion_de_lenguajes', '09_paradigmas_java_gc_y_python'],
    recursos: [MCCARTHY],
    problemaPrevio:
      'La manipulación simbólica e IA generaban grafos dinámicos de listas cuya vida útil no seguía disciplina de pila ni liberación manual trivial.',
    mecanismo:
      'S-expressions, eval universal, condicionales, recursión y recolección automática mark-sweep (McCarthy 1960 — 12 años antes de C).',
    queResolvio:
      'Inauguró la programación funcional, las macros higiénicas/homoicónicas y la gestión automática de memoria.',
    nuevoLimite:
      'Pausas stop-the-world de GC mark-sweep y penalizaciones de localidad por chasing de celdas cons.',
  },
  {
    id: 'ms-1967-bcpl-systems-portability',
    anio: 1967,
    aniosDeSusFuentes: { desde: 1967, hasta: 2023 },
    fechas: {},
    titulo: 'BCPL: lenguaje de sistemas portable sin tipos (antecesor directo de B y C)',
    era: '1957-1979: Lenguajes fundacionales, VM, UNIX y arquitectura',
    arco: 'Evolución C y C++',
    carpetas: ['05_historia_y_evolucion_de_lenguajes'],
    recursos: ['05-1967-richards-bcpl-reference-manual-mac-m-352'],
    problemaPrevio:
      'Escribir compiladores y herramientas de sistemas en ensamblador impedía trasladarlos a hardware nuevo.',
    mecanismo:
      'Lenguaje compacto de una sola palabra máquina compilado a código intermedio portable O-code (Martin Richards 1967).',
    queResolvio:
      'Inspiró a Ken Thompson (B) y Dennis Ritchie (C) en sintaxis, punteros y portabilidad mediante bootstrapping.',
    nuevoLimite:
      'El modelo sin tipos basado en palabras chocaba con arquitecturas direccionables por byte como el PDP-11.',
  },
];

type Esbozo = Pick<BorradorDeCapitulo, 'id' | 'titulo'> & Partial<BorradorDeCapitulo>;

const capitulo = ({ id, titulo, ...resto }: Esbozo) =>
  planificar({
    id,
    titulo,
    pregunta: `¿De qué trata «${titulo}»?`,
    promesa: 'Lo que el capítulo enseña.',
    bloques: ['D'],
    temas: [{ id: 'tema', compromiso: 'Un compromiso.' }],
    prerrequisitos: [],
    terminos: [],
    fuentes: [C23, CPP23],
    ...resto,
  });

export const PLAN: readonly PlanDeVolumen[] = [
  {
    numero: 1,
    nombre: 'Silicio',
    titulo: 'Silicio',
    resumen: '',
    carpetas: ['01_fundamentos_calculo_y_maquina'],
    capitulos: [
      capitulo({ id: 'coma-flotante', titulo: 'Números con coma' }),
      capitulo({ id: 'llamadas-y-pila', titulo: 'Llamar y volver', terminos: ['marco-de-llamada'] }),
    ],
  },
  {
    numero: 2,
    nombre: 'Sistema',
    titulo: 'Sistema',
    resumen: '',
    carpetas: ['03_sistema_operativo_y_memoria_virtual', '04_ontologia_y_gestion_de_memoria'],
    capitulos: [
      capitulo({ id: 'fallos-de-pagina', titulo: 'Fallos que no son errores' }),
      capitulo({ id: 'objetos-y-valores', titulo: 'Qué hay en la memoria', terminos: ['objeto'] }),
      capitulo({
        id: 'ambito-y-vida',
        titulo: 'Cuatro preguntas sobre un nombre',
        terminos: ['nombre', 'ambito', 'duracion-de-almacenamiento', 'vida-util'],
        temas: [
          { id: 'nombre-y-entidad', compromiso: 'Separar el nombre de lo que nombra.' },
          { id: 'vida-util', compromiso: 'Saber cuándo empieza y acaba un objeto.' },
        ],
        mitos: [6],
      }),
      capitulo({ id: 'pedir-y-devolver-memoria', titulo: 'Pedir y liberar memoria' }),
    ],
  },
  {
    numero: 3,
    nombre: 'Lenguajes',
    titulo: 'Lenguajes',
    resumen: '',
    carpetas: ['05_historia_y_evolucion_de_lenguajes', '06_sintaxis_semantica_y_compiladores'],
    capitulos: [
      capitulo({ id: 'lisp', titulo: 'Funciones y símbolos', hitos: ['ms-1960-mccarthy-lisp-gc'] }),
      capitulo({
        id: 'algol-y-bloques',
        titulo: 'Bloques y gramáticas',
        hitos: ['ms-1960-algol60-bnf-blocks'],
      }),
      capitulo({ id: 'de-cpl-a-c', titulo: 'De CPL a C', hitos: ['ms-1967-bcpl-systems-portability'] }),
      capitulo({ id: 'comportamiento-indefinido', titulo: 'Comportamiento indefinido' }),
    ],
  },
  {
    numero: 4,
    nombre: 'C y C++',
    titulo: 'C y C++',
    resumen: '',
    carpetas: ['07_c_y_cpp_estandares_y_modelo_de_objetos'],
    capitulos: [
      capitulo({ id: 'que-es-un-tipo', titulo: 'Qué es un tipo' }),
      capitulo({ id: 'categorias-de-valor', titulo: 'Categorías de valor' }),
    ],
  },
];

export const SECCIONES: ReadonlyMap<IdCapitulo, readonly Seccion[]> = new Map([
  [
    'ambito-y-vida',
    [
      { id: 'ambito-y-vida#nombre-y-entidad', titulo: 'Un nombre no es lo que nombra', nivel: 2 },
      { id: 'ambito-y-vida#ambito', titulo: 'Dónde se ve un nombre', nivel: 2 },
      { id: 'ambito-y-vida#vida-util', titulo: 'Cuándo existe un objeto', nivel: 2 },
    ],
  ],
]);

const definidoEn = (termino: IdTermino, seccion: string): readonly Conexion[] => [
  { desde: `seccion:ambito-y-vida#${seccion}`, hacia: `termino:${termino}`, motivo: 'explica' },
];

export const CONEXIONES: readonly Conexion[] = [
  ...definidoEn('nombre', 'nombre-y-entidad'),
  ...definidoEn('ambito', 'ambito'),
  ...definidoEn('vida-util', 'vida-util'),
  { desde: 'seccion:ambito-y-vida#nombre-y-entidad', hacia: 'termino:objeto', motivo: 'menciona' },
  { desde: 'seccion:ambito-y-vida#vida-util', hacia: 'termino:objeto', motivo: 'menciona' },
  { desde: 'seccion:ambito-y-vida#ambito', hacia: `recurso:${C23}`, motivo: 'cita' },
  { desde: 'seccion:ambito-y-vida#vida-util', hacia: `recurso:${C23}`, motivo: 'cita' },
  { desde: 'seccion:ambito-y-vida#vida-util', hacia: `recurso:${CPP23}`, motivo: 'cita' },
  { desde: 'capitulo:lisp', hacia: 'hito:ms-1960-mccarthy-lisp-gc', motivo: 'narra' },
];

const elementos = (): readonly Elemento[] => [
  ...PLAN.flatMap(({ capitulos }) => capitulos.map(({ id }): Elemento => `capitulo:${id}`)),
  ...[...SECCIONES.values()].flat().map(({ id }): Elemento => `seccion:${id}`),
  ...TERMINOS.map(({ id }): Elemento => `termino:${id}`),
  ...[...OBRAS, JLS].map(({ id }): Elemento => `recurso:${id}`),
  ...HITOS.map(({ id }): Elemento => `hito:${id}`),
  `mito:${mitoDePrueba.id}`,
];

export function crearLibroDePrueba(modo: Biblioteca['modo'] = 'completa'): Libro {
  const biblioteca: Biblioteca = {
    modo,
    recursos: new Map([...OBRAS, JLS].map((obra) => [obra.id, obra])),
    hipergrafo: { hitos: HITOS, aristas: [], hiperaristas: [], rutas: [], carpetas: [] },
  };
  const contenido: Contenido = {
    plan: PLAN,
    secciones: SECCIONES,
    terminos: new Map(TERMINOS.map((termino) => [termino.id, termino])),
    mitos: new Map([[mitoDePrueba.id, mitoDePrueba]]),
    laminas: new Map(),
    disecciones: new Map(),
    ecuaciones: new Map(),
    secuencias: new Map(),
    laboratorios: new Map(),
    mesas: new Map(),
    incrustados: new Map(),
    conexiones: indexarConexiones(elementos(), CONEXIONES),
  };
  return { biblioteca, contenido };
}

/** Uno solo para todas las muestras: así una página con varias comparte el mismo. */
export const libroDePrueba: Libro = crearLibroDePrueba();
