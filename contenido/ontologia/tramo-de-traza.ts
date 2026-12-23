import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tramo-de-traza',
  nombre: 'tramo',
  ingles: 'span',
  variantes: ['tramos de una traza', 'tramo de una traza', 'span', 'spans'],
  necesidad: 'Para saber quién ha tardado hay que saber cuándo empezó y acabó cada llamada y quién la hizo.',
  definicion:
    'La parte de una traza que corresponde a una llamada, con un nombre, un número propio, el del tramo que la hizo y las horas a las que se pidió, se recibió, se contestó y llegó la respuesta.',
  frontera:
    'Un tramo puede tener datos de dos máquinas, de la que llama y de la que contesta, y sus relojes no tienen por qué ir a la par.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'traza-distribuida',
      vinculo: 'parte-de',
      explicacion: 'Con el número del padre de cada uno se vuelve a montar el árbol.',
    },
  ],
  citas: [
    { recurso: '16_pap_2010_sigelman_barroso_burrows_dapper_tracing_google', lugar: 'p. 3' },
    { recurso: '16_pap_2010_sigelman_barroso_burrows_dapper_tracing_google', lugar: 'p. 4' },
  ],
});
