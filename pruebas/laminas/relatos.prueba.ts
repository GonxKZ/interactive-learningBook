/**
 * Que toda lámina contada se pueda leer entera y hacer ocurrir. Cómo se escribe un relato está en
 * `src/domain/anatomia/relato.ts`, y qué tiene que contestar, en `docs/guias/laminas-que-se-levantan.md`.
 *
 * Las que todavía no tienen `relatos.ts` están en `SIN_CONTAR`, que solo puede menguar: quien escribe los de una lámina
 * quita su renglón, y una lámina nueva trae ya los suyos. Aquí no se pide ningún mínimo de palabras.
 */
import { describe, expect, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { defectosDeRelato, destinosDe, partir } from '#dominio/anatomia/relato.ts';
import type { Relato } from '#dominio/anatomia/relato.ts';
import type { Guion } from '#dominio/libro/recorrido.ts';
import { leerMontaje, pasosSinMotivo } from '#dominio/montaje/contrato.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import { niveles } from '#dominio/montaje/montaje.ts';

/** Una por renglón y en orden alfabético: así dos ramas que quitan renglones distintos no chocan. */
const SIN_CONTAR = [
  'lam-aguja-de-haystack',
  'lam-alu-de-cuatro-bits',
  'lam-ambitos-de-hilos',
  'lam-ambitos-y-ranuras',
  'lam-anatomia-de-un-concepto',
  'lam-anatomia-de-un-double',
  'lam-anatomia-de-un-proceso',
  'lam-anatomia-de-una-funcion',
  'lam-anatomia-de-una-instruccion',
  'lam-anillo-de-eventos',
  'lam-anillo-del-disruptor',
  'lam-anillos-de-io-uring',
  'lam-aos-frente-a-soa-en-la-gpu',
  'lam-aos-soa-aosoa',
  'lam-api-frente-a-abi',
  'lam-arbol-bsp-de-un-mapa',
  'lam-arbol-de-decision',
  'lam-arbol-de-tablas-de-paginas',
  'lam-arbol-de-tramos',
  'lam-arbol-del-declarador',
  'lam-arbol-del-polimorfismo',
  'lam-arbol-frente-a-orden',
  'lam-archivo-class',
  'lam-arquetipos-y-dispersos',
  'lam-array-y-puntero-al-primero',
  'lam-ataque-spectre-v1',
  'lam-atlas-de-simbolos',
  'lam-auto-frente-a-decltype',
  'lam-baldosas-sobre-un-arbol',
  'lam-banderas-y-saltos',
  'lam-biestable-sr-con-nand',
  'lam-bloque-de-control',
  'lam-bloques-anidados-y-pila-de-activaciones',
  'lam-borrado',
  'lam-bufer-de-almacenamiento',
  'lam-bvh-de-una-escena',
  'lam-bvh-en-memoria',
  'lam-c-y-cpp-se-solapan',
  'lam-cabecera-pyobject',
  'lam-cache-asociativa-por-conjuntos',
  'lam-cadena-de-cinco-etapas',
  'lam-cambio-de-tarea-cortex-m',
  'lam-camino-de-nvcc',
  'lam-camino-de-un-paquete-por-maglev',
  'lam-camino-de-una-copia',
  'lam-camino-de-una-interrupcion',
  'lam-caminos-de-un-byte',
  'lam-capas-de-const',
  'lam-capas-de-descarte',
  'lam-capas-de-optimizacion',
  'lam-capas-de-un-sistema-de-archivos',
  'lam-carga-de-una-clase',
  'lam-carrera-con-un-manejador',
  'lam-carriles-y-mascaras',
  'lam-carrito-que-resucita',
  'lam-cauce-de-quake',
  'lam-cauce-dirigido-por-gpu',
  'lam-cauce-grafico',
  'lam-celda-cons-en-la-ibm-704',
  'lam-celda-dram',
  'lam-celda-sram-de-seis-transistores',
  'lam-cinco-analisis',
  'lam-cinco-asignadores-una-secuencia',
  'lam-cinco-colectivas',
  'lam-cinco-formas-de-llegar',
  'lam-cinco-formas-en-memoria',
  'lam-cinco-maneras-de-buscar',
  'lam-cinco-servidores',
  'lam-clase-por-dentro',
  'lam-clausura-en-cinco-lenguajes',
  'lam-cola-mcs',
  'lam-colapso-de-referencias',
  'lam-colas-de-mlfq',
  'lam-colas-de-robo',
  'lam-como-trabaja-wg21',
  'lam-composite-en-memoria',
  'lam-con-y-sin-sistema',
  'lam-concepto-y-modelo',
  'lam-contador-del-aparcamiento',
  'lam-conteo-y-trazado',
  'lam-copia-superficial-y-profunda',
  'lam-cosas-que-se-llaman-nucleo-o-hilo',
  'lam-coste-sah',
  'lam-cpp26-por-estado',
  'lam-cpu-minima',
  'lam-criterios-que-chocan',
  'lam-cuatro-clases-de-memoria-unificada',
  'lam-cuatro-formas-de-esperar',
  'lam-cuatro-genericos-en-memoria',
  'lam-cuatro-historias',
  'lam-cuatro-palabras-de-constancia',
  'lam-cuatro-procesos-cien-megas',
  'lam-cuatro-regimenes-medidos',
  'lam-curvas-de-crecimiento',
  'lam-dag-de-grupos',
  'lam-dag-de-subproblemas',
  'lam-de-808-a-10-ms',
  'lam-de-arbol-a-bytecode',
  'lam-de-l-a-x86',
  'lam-de-la-consulta-al-byte',
  'lam-de-la-direccion-al-sector',
  'lam-de-la-duda-a-la-respuesta',
  'lam-de-operador-a-llamada',
  'lam-de-plantilla-a-instancias',
  'lam-de-secciones-a-segmentos',
  'lam-de-texto-a-bytecode',
  'lam-decoradores-de-e-s',
  'lam-defensas-sobre-un-marco-de-llamada',
  'lam-del-encendido-a-main',
  'lam-del-texto-a-la-ejecucion',
  'lam-del-texto-a-las-fichas',
  'lam-del-texto-al-programa',
  'lam-dentro-de-un-fatbinario',
  'lam-dentro-de-un-objeto',
  'lam-desenrollado-de-pila',
  'lam-diagrama-espacio-tiempo',
  'lam-diagramas-en-t',
  'lam-diamante-en-memoria',
  'lam-diez-versiones',
  'lam-direccion-y-procedencia',
  'lam-disposicion-van-emde-boas',
  'lam-distribucion-de-tiempos',
  'lam-dominancia-y-phi',
  'lam-donde-busca-el-compilador',
  'lam-donde-vive-cada-servicio',
  'lam-donde-vive-cada-variable',
  'lam-donde-viven-los-contratos',
  'lam-dos-arboles-de-prefijos',
  'lam-dos-escenarios-indistinguibles',
  'lam-dos-espacios-una-memoria',
  'lam-dos-fases-de-paxos',
  'lam-dos-fases-del-desenrollado',
  'lam-dos-invariantes',
  'lam-dos-maneras-de-esperar',
  'lam-dos-maneras-de-gastar-transistores',
  'lam-dos-pinned',
  'lam-ecuaciones-de-flujo',
  'lam-el-contrato-de-c',
  'lam-el-mismo-kernel-tres-veces',
  'lam-embudo-de-la-sobrecarga',
  'lam-entornos-y-celdas',
  'lam-entrada-de-tabla-de-paginas',
  'lam-envoltorio-fuerte',
  'lam-escritura-en-gfs',
  'lam-espacios-de-plpp',
  'lam-espera-de-commit',
  'lam-estado-de-un-cuerpo-rigido',
  'lam-estados-de-una-tarea',
  'lam-estados-del-disyuntor',
  'lam-estatico-frente-a-dinamico',
  'lam-eytzinger',
  'lam-familia-de-celdas',
  'lam-familia-de-verificadores',
  'lam-familia-lisp-con-cuatro-fechas',
  'lam-familias-de-inicializacion',
  'lam-fenwick-por-bits',
  'lam-fila-de-bytes',
  'lam-filtro-de-bloom',
  'lam-forma-normal',
  'lam-formato-glb',
  'lam-fuerza-de-las-referencias',
  'lam-funcion-de-fallo',
  'lam-funciones-coloreadas',
  'lam-g-buffer-y-visibilidad',
  'lam-garantias-de-progreso',
  'lam-gddr-frente-a-hbm',
  'lam-genealogia-cpl-bcpl-b-c',
  'lam-gjk-paso-a-paso',
  'lam-globo-de-memoria',
  'lam-got-y-plt',
  'lam-grafico-de-llamas',
  'lam-grafo-de-espera',
  'lam-grafo-de-nodos-c2',
  'lam-grafo-de-un-fotograma-diferido',
  'lam-grafo-en-csr',
  'lam-grafo-ocurre-antes',
  'lam-hamt',
  'lam-hilos-virtuales',
  'lam-ida-y-vuelta-de-la-reflexion',
  'lam-idiomas-en-memoria',
  'lam-indice-estructural',
  'lam-integrada-frente-a-discreta',
  'lam-intentos-de-exclusion',
  'lam-invariante-tricolor',
  'lam-inversion-de-prioridades',
  'lam-inversor-cmos',
  'lam-isa-frente-a-microarquitectura',
  'lam-jerarquia-de-hilos',
  'lam-jerarquia-de-iteradores',
  'lam-jerarquia-del-anfitrion',
  'lam-l1-sin-coherencia',
  'lam-la-misma-direccion-otro-objeto',
  'lam-la-suma-de-1936-a-hoy',
  'lam-lambda-por-dentro',
  'lam-linea-de-cache',
  'lam-linea-de-cache-desperdiciada',
  'lam-linea-de-las-normas-de-c',
  'lam-linea-de-las-normas-de-cpp',
  'lam-linea-de-tiempo-del-bucle',
  'lam-linea-del-tiempo-de-la-gpu',
  'lam-mapa-de-conceptos-de-van-roy',
  'lam-mapa-de-construcciones',
  'lam-mapa-de-ediciones',
  'lam-mapa-de-errores-de-memoria',
  'lam-mapa-de-especialidades',
  'lam-mapa-de-lo-decidible',
  'lam-mapa-de-memoria-cortex-m4',
  'lam-mapa-de-un-espacio',
  'lam-mapa-no-lineal-de-lenguajes',
  'lam-maquina-de-estados-de-un-futuro',
  'lam-maquina-de-estados-en-hardware',
  'lam-maquina-de-tomasulo',
  'lam-maquina-de-turing',
  'lam-maquina-jerarquica',
  'lam-maquina-x86-tso',
  'lam-marco-de-corutina',
  'lam-marcos-en-la-pila-por-hilo',
  'lam-mariposa-de-un-warp',
  'lam-matriz-de-burrows-wheeler',
  'lam-matriz-de-tres-por-cuatro',
  'lam-memoria-como-cache-de-paginas',
  'lam-memoria-de-video-vga',
  'lam-memoria-sombra-de-asan',
  'lam-memorias-pequenas-del-sm',
  'lam-mesh-dos-paginas-en-una',
  'lam-mezcla-rodante',
  'lam-mirar-atras',
  'lam-mismas-piezas-otros-nombres',
  'lam-modos-del-procesador-y-puertas-de-entrada',
  'lam-monticulo-en-array',
  'lam-monton-generacional',
  'lam-mover-en-cpp-y-en-rust',
  'lam-mover-un-vector',
  'lam-multiplexor-y-decodificador',
  'lam-niveles-de-cooperacion',
  'lam-niveles-de-the',
  'lam-nodo-arbol-b-en-lineas',
  'lam-nodo-rojinegro',
  'lam-nucleo-superescalar-zen-4',
  'lam-objeto-con-vptr',
  'lam-objeto-hotspot',
  'lam-objeto-valor-y-representacion',
  'lam-objetos-activos',
  'lam-opcionales-en-memoria',
  'lam-ordenes-de-memoria',
  'lam-organos-del-edvac',
  'lam-p-encaja-con-a',
  'lam-particion-en-dos-grupos',
  'lam-pila-de-contactos',
  'lam-pila-de-regiones',
  'lam-pila-de-un-analizador-lr',
  'lam-pila-en-una-llamada',
  'lam-plan-y-ejecucion',
  'lam-predictor-de-saltos',
  'lam-protocolo-mesi',
  'lam-puntero-ancho',
  'lam-puntero-con-procedencia',
  'lam-que-cpp-llega-a-la-gpu',
  'lam-que-guarda-cada-corutina',
  'lam-que-ve-cada-detector',
  'lam-quien-puede-leer-este-objeto',
  'lam-raices-de-la-jvm',
  'lam-read-frente-a-mmap',
  'lam-recta-de-los-flotantes',
  'lam-red-residual',
  'lam-reduccion-de-grafos',
  'lam-referencia-y-puntero',
  'lam-reflexion-en-una-superficie',
  'lam-registro-y-paginas',
  'lam-registros-divergentes',
  'lam-reglas-de-los-prestamos',
  'lam-rele-de-shannon',
  'lam-rm-frente-a-edf',
  'lam-rueda-del-complemento-a-dos',
  'lam-saga-con-pivote',
  'lam-secuencia-de-conversion',
  'lam-semiespacios',
  'lam-send-y-sync',
  'lam-servicio-de-imagenes',
  'lam-sfinae-poda-candidatas',
  'lam-siete-capas-de-invocar',
  'lam-siete-reducciones',
  'lam-sistema-de-trabajos-con-fibras',
  'lam-slab-con-colores',
  'lam-sm-de-ada',
  'lam-softmax-en-linea',
  'lam-sprite-con-mascara',
  'lam-strategy-en-cinco-formas',
  'lam-string-compacta',
  'lam-struct-en-bytes',
  'lam-suma-de-kahan',
  'lam-swisstable-grupo-de-control',
  'lam-tabla-de-dedos',
  'lam-tabla-de-operaciones',
  'lam-tabla-de-renombrado',
  'lam-tabla-hash-encadenada-y-abierta',
  'lam-taxonomia-de-categorias',
  'lam-techo-de-esta-maquina',
  'lam-tipo-como-contrato',
  'lam-tlb-junto-a-la-mmu',
  'lam-traductor-fortran-1957',
  'lam-transponer-por-teselas',
  'lam-treinta-y-dos-bancos',
  'lam-tres-arboles-de-l',
  'lam-tres-capas-de-un-asignador-moderno',
  'lam-tres-caras-de-euclides',
  'lam-tres-colas-y-dos-motores',
  'lam-tres-cunas-de-la-abstraccion',
  'lam-tres-formas-de-aislar',
  'lam-tres-formas-de-enmarcar',
  'lam-tres-formas-de-reciclar',
  'lam-tres-inmutabilidades',
  'lam-tres-maneras-de-dar-significado',
  'lam-tres-modelos-de-coste',
  'lam-tres-modelos-de-variable',
  'lam-tres-puertas-al-nucleo',
  'lam-tres-salidas-antes-de-las-plantillas',
  'lam-tres-vistas-de-p',
  'lam-triangulo-rasterizado',
  'lam-tuberia-de-fotogramas',
  'lam-tuberia-de-stream',
  'lam-tuberia-de-vistas',
  'lam-un-arbol-tres-metodos',
  'lam-un-camino-de-luz',
  'lam-un-malloc-de-principio-a-fin',
  'lam-un-paso-en-la-gpu',
  'lam-un-periferico-por-dentro',
  'lam-un-proceso-con-tres-hilos',
  'lam-un-programa-de-tres-archivos',
  'lam-un-redondeo-o-dos',
  'lam-un-solo-espacio-de-direcciones',
  'lam-una-capacidad-cheri',
  'lam-una-entrada-de-tlb-tres-tamanos',
  'lam-una-funcion-pase-a-pase',
  'lam-una-llamada-remota',
  'lam-una-mma-en-un-warp',
  'lam-una-particula-en-cuatro-formatos',
  'lam-una-peticion-de-nueva-york-a-londres',
  'lam-una-suma-capa-a-capa',
  'lam-una-unidad-de-traduccion',
  'lam-unidades-de-ejecucion',
  'lam-unificacion-paso-a-paso',
  'lam-utf-8-byte-a-byte',
  'lam-variable-de-flujo-de-datos',
  'lam-variant-en-memoria',
  'lam-varianza',
  'lam-vector-y-lista-en-memoria',
  'lam-viaje-de-un-fallo-de-pagina',
  'lam-vida-de-un-bloque',
  'lam-vida-de-un-objeto',
  'lam-vida-de-una-pagina-gestionada',
];

/**
 * Los pasos de láminas ya contadas en los que todavía no ocurre nada. Esta lista también solo mengua: en los de una lámina
 * nueva tiene que ocurrir algo, o lo explica su `SIN_CAMBIO`.
 */
const SIN_OCURRIR: Readonly<Record<string, readonly string[]>> = {
  // Las órdenes del controlador no se ven llegar, ni el registro y el contador que guardan los números de fila.
  'lam-organizacion-de-la-dram': [
    'leer-con-el-banco-cerrado/2',
    'leer-con-el-banco-cerrado/3',
    'refrescar/2',
    'refrescar/3',
  ],
};

interface Relatos {
  readonly RELATOS: Readonly<Record<string, Relato>>;
  readonly OBRAS: Readonly<Record<string, string>>;
}

const relatos = import.meta.glob<Relatos>('/contenido/laminas/*/relatos.ts', { eager: true });
const laminas = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', { import: 'default' });
const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts');
const guiones = import.meta.glob<Guion>('/contenido/laminas/*/guion.ts', { import: 'guion' });

const idDe = (ruta: string): string => ruta.split('/').at(-2) ?? ruta;
const contadas = Object.keys(relatos).map(idDe);

/** Lee cada párrafo de cada pieza. Con una marca sin cerrar no se puede seguir, y el error dice en qué pieza está. */
function comprobarMarcas(suyos: Readonly<Record<string, Relato>>): void {
  for (const [pieza, { apartados }] of Object.entries(suyos)) {
    try {
      apartados.flatMap(({ parrafos }) => parrafos).forEach(partir);
    } catch (error) {
      throw new Error(`${pieza}: ${error instanceof Error ? error.message : String(error)}`, {
        cause: error,
      });
    }
  }
}

/** Todo lo que hay en la carpeta de una lámina contada. */
async function leer(id: string) {
  const de = (archivo: string) => `/contenido/laminas/${id}/${archivo}.ts`;
  const [suyos, lamina, montaje, guion] = [
    relatos[de('relatos')],
    await laminas[de('lamina')]?.(),
    await montajes[de('montaje')]?.(),
    await guiones[de('guion')]?.(),
  ];
  if (suyos === undefined || lamina === undefined) throw new Error(`Falta \`${id}/lamina.ts\``);
  if (montaje === undefined)
    throw new Error('Sin `montaje.ts` no se levanta, y no hay dónde leer sus relatos ni ver sus casos');
  comprobarMarcas(suyos.RELATOS);
  // Un guion escrito a mano puede dejar fuera un recorrido. Ese no es un caso, y pedirlo en el libro no hace nada.
  const casos = lamina.recorridos.filter((uno) => guion === undefined || uno.id in guion.casos);
  return { ...suyos, lamina, montaje, casos };
}

/** Las obras que cita un relato, por el nombre corto con el que las cita. */
const citadasEn = ({ apartados }: Relato): readonly string[] =>
  apartados
    .flatMap(({ parrafos }) => parrafos.flatMap(partir))
    .flatMap((trozo) => (trozo.clase === 'cita' ? [trozo.obra] : []));

test('las láminas sin relatos son las de la lista, y ninguna más', () => {
  const todas = Object.keys(laminas).map(idDe);
  expect([
    ...contadas
      .filter((id) => SIN_CONTAR.includes(id))
      .map((id) => `«${id}» ya tiene relatos: quita su renglón de \`SIN_CONTAR\``),
    ...todas
      .filter((id) => !contadas.includes(id) && !SIN_CONTAR.includes(id))
      .map((id) => `«${id}» no tiene relatos: escríbelos en su \`relatos.ts\``),
    ...SIN_CONTAR.filter((id) => !todas.includes(id)).map((id) => `«${id}» no es ninguna lámina: quítala`),
  ]).toEqual([]);
  expect(SIN_CONTAR, 'La lista va en orden alfabético y sin repetir').toEqual(
    [...new Set(SIN_CONTAR)].toSorted(),
  );
  expect(Object.keys(SIN_OCURRIR).filter((id) => !contadas.includes(id))).toEqual([]);
});

describe.each(contadas)('%s', (id) => {
  test('cada pieza tiene su relato, y ningún relato es de una pieza que no exista', async () => {
    const { lamina, RELATOS } = await leer(id);
    expect(Object.keys(RELATOS).toSorted()).toEqual(lamina.piezas.map((pieza) => pieza.id).toSorted());
  });

  test('ningún enlace lleva a ninguna parte, ni a la pieza que se está leyendo', async () => {
    const { lamina, casos, RELATOS } = await leer(id);
    const defectos = Object.entries(RELATOS).flatMap(([pieza, relato]) =>
      [
        ...defectosDeRelato(relato, { ...lamina, recorridos: casos }),
        ...(destinosDe(relato).piezas.includes(pieza) ? ['Lleva a sí misma'] : []),
        ...(relato.seVeEn === undefined || lamina.piezas.some((otra) => otra.id === relato.seVeEn)
          ? []
          : [`Se ve en «${relato.seVeEn}», que no existe`]),
      ].map((defecto) => `${pieza}: ${defecto}`),
    );
    expect(defectos).toEqual([]);
  });

  test('a todos los casos se llega desde alguna pieza', async () => {
    const { casos, RELATOS } = await leer(id);
    const alcanzados = new Set(Object.values(RELATOS).flatMap((relato) => destinosDe(relato).casos));
    expect(casos.map((uno) => uno.id).filter((uno) => !alcanzados.has(uno))).toEqual([]);
  });

  test('en cada paso de cada caso ocurre algo', async () => {
    const { lamina, montaje } = await leer(id);
    const quietos = pasosSinMotivo(montaje, lamina.recorridos);
    const pendientes = SIN_OCURRIR[id] ?? [];
    expect([
      ...quietos
        .filter((cual) => !pendientes.includes(cual))
        .map(
          (cual) =>
            `«${cual}» es igual que el paso anterior, y solo se señala otra cosa. Haz que ocurra algo, o di por qué no en \`SIN_CAMBIO\``,
        ),
      ...pendientes
        .filter((cual) => !quietos.includes(cual))
        .map((cual) => `En «${cual}» ya ocurre algo: quítalo de \`SIN_OCURRIR\``),
    ]).toEqual([]);
  });

  test('a la pieza que no está dibujada se llega desde otra', async () => {
    const { lamina, montaje, RELATOS } = await leer(id);
    const dibujadas = new Set(
      niveles(leerMontaje(montaje).enReposo).flatMap(({ solidos }) => solidos.map(({ pieza }) => pieza)),
    );
    const enlazadas = new Set(Object.values(RELATOS).flatMap((relato) => destinosDe(relato).piezas));
    const perdidas = lamina.piezas.filter((pieza) => !dibujadas.has(pieza.id) && !enlazadas.has(pieza.id));
    expect(perdidas.map((pieza) => pieza.id)).toEqual([]);
  });

  test('cada cita es de una obra de la lámina, y no sobra ningún nombre corto', async () => {
    const { lamina, RELATOS, OBRAS } = await leer(id);
    const citadas = Object.entries(RELATOS).flatMap(([pieza, relato]) =>
      citadasEn(relato).map((obra) => ({ pieza, obra })),
    );
    const deLaLamina = new Set(lamina.fuentes.map(({ recurso }) => recurso));
    expect([
      ...citadas
        .filter(({ obra }) => !(obra in OBRAS))
        .map(({ pieza, obra }) => `${pieza}: cita «${obra}», que no está en \`OBRAS\``),
      ...Object.keys(OBRAS)
        .filter((suya) => !citadas.some(({ obra }) => obra === suya))
        .map((suya) => `«${suya}» está en \`OBRAS\`, y no la cita ninguna pieza`),
      ...Object.entries(OBRAS)
        .filter(([, recurso]) => !deLaLamina.has(recurso))
        .map(([suya, recurso]) => `«${suya}» es \`${recurso}\`, que no está en las fuentes de la lámina`),
    ]).toEqual([]);
  });
});
