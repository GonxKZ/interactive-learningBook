import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'acne-de-sombra',
  nombre: 'acné de sombra',
  ingles: 'shadow acne',
  variantes: ['shadow acne'],
  necesidad: 'Una superficie lisa sale llena de motas oscuras y en el programa no se ve ningún error.',
  definicion:
    'Lo que aparece cuando un rayo que sale de una superficie vuelve a chocar con ella, porque el sitio del que sale se ha redondeado y ha quedado un poco por dentro.',
  frontera:
    'Se evita no contando los choques que estén muy cerca. Cuánto es muy cerca depende del tipo de los números y de lo grande que sea la escena, y si se exagera la luz se cuela por debajo de las cosas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'rayo',
      vinculo: 'presupone',
      explicacion: 'Se arregla cambiando la distancia desde la que empieza a contar.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_2025_shirley_black_hollasch_ray_tracing_in_one_weekend',
      lugar: '§ Fixing Shadow Acne',
    },
  ],
});
