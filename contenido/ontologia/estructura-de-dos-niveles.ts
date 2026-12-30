import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estructura-de-dos-niveles',
  nombre: 'estructura de dos niveles',
  ingles: 'two-level acceleration structure',
  variantes: ['estructuras de dos niveles', 'árbol de ejemplares'],
  necesidad:
    'Una escena con cinco mil estatuas iguales no cabe en la memoria, y cuando se mueve una no se puede rehacer el árbol de todas.',
  definicion:
    'Un árbol de triángulos por cada modelo distinto, y encima otro árbol de ejemplares. Un ejemplar dice qué modelo es, dónde está y cómo está girado.',
  frontera:
    'Mover un ejemplar solo obliga a rehacer el árbol de arriba. Si cambia la forma de un modelo, hay que tocar también el suyo.',
  falsosAmigos: [
    {
      palabra: 'BLAS',
      idioma: 'en',
      aclaracion:
        'Aquí es el árbol de abajo, *bottom-level acceleration structure*. En álgebra lineal, BLAS es la biblioteca de operaciones con matrices.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estructura-de-aceleracion',
      vinculo: 'es-un',
      explicacion: 'Es como la piden Vulkan y DirectX.',
    },
    {
      termino: 'jerarquia-de-volumenes-envolventes',
      vinculo: 'se-implementa-con',
      explicacion: 'Los dos niveles son árboles de cajas.',
    },
  ],
  citas: [{ recurso: '15_lib_2019_haines_akenine_moller_ray_tracing_gems_1', lugar: 'pp. 71 y 72' }],
});
