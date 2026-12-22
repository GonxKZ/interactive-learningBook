import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'escritura-directa',
  nombre: 'escritura directa',
  ingles: 'write-through',
  variantes: ['write-through', 'escritura inmediata'],
  necesidad:
    'Cuando se escribe en una copia hay que decidir si el original se entera en el momento o más tarde. Son dos diseños distintos y cada uno necesita su nombre.',
  definicion:
    'Manera de tratar las escrituras en la que cada una se hace en la caché y también en la memoria que tiene detrás.',
  frontera:
    'No quiere decir que el núcleo se quede esperando. Las escrituras suelen pasar por una cola y seguir su viaje mientras el programa continúa.',
  falsosAmigos: [
    {
      palabra: 'escritura directa a disco',
      idioma: 'es',
      aclaracion:
        'En sistemas de archivos se llama E/S directa (*direct I/O*) a saltarse la caché. En la escritura directa se escribe en los dos sitios.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'escritura-diferida',
      vinculo: 'alternativa-a',
      explicacion: 'La diferida escribe solo en la caché y deja el viaje para cuando salga la línea.',
    },
    {
      termino: 'cache',
      vinculo: 'presupone',
      explicacion: 'Solo hay algo que decidir si existe una copia.',
    },
  ],
  citas: [
    {
      recurso: 'cmu-15213-2015-12-cache-memories',
      lugar: 'p. 16',
    },
    {
      recurso: 'mutlu-eth-2022-lec23-caches',
      lugar: 'p. 114',
    },
    {
      recurso: 'drepper-2007-memory',
      lugar: '§3.3.3, p. 25',
    },
  ],
});
