import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'holgura-del-monton',
  nombre: 'holgura del montón',
  ingles: 'heap headroom',
  variantes: ['heap headroom', 'heap size factor'],
  necesidad:
    'El mismo programa, con el mismo recolector, gasta más del doble de procesador al bajar el montón de 128 a 32 MiB. Vivo tiene lo mismo en los dos casos.',
  definicion:
    'La memoria que se le da a un programa con recolector por encima de la que ocupan sus objetos vivos. Cuanta más hay, más tarda en llenarse y menos veces hay que recorrer lo vivo.',
  frontera:
    'Pasado un punto ya no sirve de nada, porque recolectar ha dejado de notarse. A partir de ahí solo se gasta memoria.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Se libera en cuanto se dice, así que no hace falta sitio de más.' },
    cpp: { noExiste: 'Como en C.' },
    java: { como: 'Se le pone un máximo con `-Xmx`.' },
    python: { noExiste: 'El contador libera enseguida. Lo que espera al recolector son los ciclos.' },
    rust: { noExiste: 'Como en C.' },
    cuda: { noExiste: 'No hay recolector.' },
  },
  vecinos: [],
  citas: [
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.4.2' },
    { recurso: '04-paper-2005-hertz-gcvsmalloc-2005', lugar: '§5.1 y tabla 4' },
  ],
});
