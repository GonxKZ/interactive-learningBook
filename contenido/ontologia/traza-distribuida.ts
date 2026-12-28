import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'traza-distribuida',
  nombre: 'traza distribuida',
  ingles: 'distributed trace',
  variantes: ['traza', 'trazas', 'trazas distribuidas', 'distributed trace'],
  necesidad:
    'Una petición lenta ha pasado por decenas de máquinas, y cada una ha escrito en su propio archivo lo que ha hecho para miles de peticiones distintas.',
  definicion:
    'Todo lo que se ha apuntado sobre una petición en las máquinas por las que ha pasado, con un número común que permite juntarlo. Forma un árbol de tramos.',
  frontera: 'Dice en qué servicio se ha ido el tiempo, y a menudo no dice por qué.',
  falsosAmigos: [
    {
      palabra: 'stack trace',
      idioma: 'en',
      aclaracion: 'La lista de funciones a medio ejecutar de un solo hilo, que también se llama traza.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tramo-de-traza',
      vinculo: 'se-distingue-de',
      explicacion: 'El tramo es el trabajo de una sola llamada, y la traza es el árbol con todos.',
    },
  ],
  citas: [{ recurso: '16_pap_2010_sigelman_barroso_burrows_dapper_tracing_google', lugar: 'p. 3' }],
});
