import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reenvio-agrupado',
  nombre: 'reenvío agrupado',
  ingles: 'collapsed forwarding',
  variantes: ['agrupar peticiones'],
  necesidad: 'Una foto muy pedida sale de la caché, y cien peticiones van a la vez a buscarla al disco.',
  definicion:
    'Juntar las peticiones iguales que llegan mientras se está atendiendo la primera, hacer una sola lectura y contestar a todas con ella.',
  frontera:
    'No guarda nada. Cuando ha contestado se olvida, y la siguiente vuelve a leer. Suele ir detrás de una caché, que es la que se acuerda.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '16_lib_2012_aosa_v2_distsys', lugar: '«Proxies»' }],
});
