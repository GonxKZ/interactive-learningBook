/**
 * Los ocho volúmenes del libro, con su nombre corto y las carpetas de la biblioteca que cubren, como
 * los fija el encargo. El plan de cada volumen repite las dos cosas y añade los capítulos: con esto el
 * corte se dibuja aunque falte algún plan, y `prepararCorte` comprueba que los planes que hay dicen lo
 * mismo.
 */
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

export type Volumen = Pick<PlanDeVolumen, 'numero' | 'nombre' | 'carpetas'>;

export const VOLUMENES_DEL_LIBRO: readonly Volumen[] = [
  {
    numero: 1,
    nombre: 'Silicio',
    carpetas: [
      '01_fundamentos_calculo_y_maquina',
      '02_cpu_caches_y_transferencia',
      '14_sistemas_embebidos_y_bare_metal',
    ],
  },
  {
    numero: 2,
    nombre: 'Sistema',
    carpetas: ['03_sistema_operativo_y_memoria_virtual', '04_ontologia_y_gestion_de_memoria'],
  },
  {
    numero: 3,
    nombre: 'Lenguajes',
    carpetas: ['05_historia_y_evolucion_de_lenguajes', '06_sintaxis_semantica_y_compiladores'],
  },
  {
    numero: 4,
    nombre: 'C y C++',
    carpetas: [
      '07_c_y_cpp_estandares_y_modelo_de_objetos',
      '08_tipado_estatico_genericos_y_metaprogramacion',
    ],
  },
  {
    numero: 5,
    nombre: 'Entornos',
    carpetas: ['09_paradigmas_java_gc_y_python', '10_rust_ownership_y_seguridad_de_memoria'],
  },
  {
    numero: 6,
    nombre: 'Rendimiento',
    carpetas: [
      '11_estructuras_de_datos_y_layout',
      '12_concurrencia_paralelismo_y_modelos_de_memoria',
      '13_optimizacion_verificable_y_simd',
    ],
  },
  {
    numero: 7,
    nombre: 'Sistemas',
    carpetas: ['15_videojuegos_motores_dod_y_ecs', '16_patrones_diseno_y_arquitectura_sistemas'],
  },
  { numero: 8, nombre: 'GPU', carpetas: ['17_gpu_cuda_y_computacion_heterogenea'] },
];
