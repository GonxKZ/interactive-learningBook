import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pase-de-render',
  nombre: 'pase',
  ingles: 'render pass',
  variantes: ['pase de render', 'render pass'],
  necesidad:
    'Una imagen con luces, sombras y desenfoque no se puede calcular de una vez, porque cada parte necesita entero lo que ha dejado otra.',
  definicion:
    'Trozo del trabajo de un fotograma que lee unas texturas y pinta otras. Dentro puede haber miles de llamadas de dibujo, o ninguna si solo hace cuentas.',
  frontera:
    'Dos pases que se declaran seguidos pueden ejecutarse a la vez en la GPU. Lo que los ordena son las barreras.',
  falsosAmigos: [
    {
      palabra: 'render pass',
      idioma: 'en',
      aclaracion:
        'En Vulkan es además un objeto, `VkRenderPass`, que dice en qué imágenes se pinta. Un pase del grafo puede no usar ninguno.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [
    { recurso: '15_pap_2017_odonnell_framegraph_frostbite_gdc', lugar: 'pp. 16 y 20' },
    { recurso: '15_lib_2024_overvoorde_vulkan_tutorial_complete_book', lugar: 'p. 95' },
  ],
});
