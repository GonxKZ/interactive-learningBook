import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estructura-de-aceleracion',
  nombre: 'estructura de aceleración',
  ingles: 'acceleration structure',
  variantes: ['estructuras de aceleración', 'acceleration structure'],
  necesidad:
    'Un millón de triángulos por dos millones de rayos son dos billones de pruebas para una sola imagen.',
  definicion:
    'Lo que se construye con los triángulos de una escena para que cada rayo se compare con unos pocos. Suele ser un árbol de cajas.',
  frontera:
    'La respuesta es la misma con ella y sin ella. Hay que hacerla antes de lanzar el primer rayo, y arreglarla o rehacerla cuando algo se mueve.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'jerarquia-de-volumenes-envolventes',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la que usan las tarjetas y casi todos los programas.',
    },
    {
      termino: 'arbol-kd',
      vinculo: 'se-implementa-con',
      explicacion: 'Fue la preferida antes, y parte el espacio en vez de repartir las cosas.',
    },
  ],
  citas: [
    { recurso: '15_lib_2023_pharr_jakob_humphreys_pbrt4_bvh', lugar: '§ 7.3' },
    { recurso: '15_lib_2019_haines_akenine_moller_ray_tracing_gems_1', lugar: 'p. 71' },
  ],
});
