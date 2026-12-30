import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-de-reenvio',
  nombre: 'puntero de reenvío',
  ingles: 'forwarding pointer',
  variantes: ['punteros de reenvío', 'dirección de reenvío', 'forwarding address', 'forwarding pointers'],
  necesidad:
    'A un objeto se puede llegar por dos caminos. Si se copia la primera vez, la segunda hay que saber que ya no está y dónde se ha ido.',
  definicion: 'La dirección nueva de un objeto, escrita en el sitio que ocupaba antes.',
  frontera:
    'Vale mientras dura la recogida. Después se corrige la última referencia y nadie vuelve a leer el sitio viejo.',
  falsosAmigos: [
    {
      palabra: 'puntero a puntero',
      idioma: 'es',
      aclaracion:
        'No es una variable del programa. Lo escribe el recolector encima del objeto que ya ha copiado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recoleccion-por-copia',
      vinculo: 'parte-de',
      explicacion: 'Sin él, un objeto compartido saldría repetido y un ciclo no acabaría nunca.',
    },
  ],
  citas: [{ recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.4.1, p. 11' }],
});
