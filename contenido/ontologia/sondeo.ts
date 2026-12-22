import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sondeo',
  nombre: 'sondeo',
  ingles: 'polling',
  variantes: ['polling', 'busy-wait', 'espera activa'],
  necesidad:
    'El programa necesita algo que tarda, como una letra que tiene que llegar por un cable, y el circuito que la recibe no avisa. Alguien tiene que ir a mirar.',
  definicion:
    'Esperar a que pase algo preguntando por ello una y otra vez, normalmente leyendo un bit de un [[registro-de-periferico|registro de estado]] dentro de un bucle.',
  frontera:
    'No siempre es un desperdicio. Si la espera dura unos pocos ciclos, preguntar sale más barato que dejar lo que se está haciendo y volver. También se puede preguntar cada cierto tiempo en lugar de sin parar, y entonces se gasta menos y se contesta más tarde.',
  falsosAmigos: [
    {
      palabra: 'poll',
      idioma: 'en',
      aclaracion:
        'La llamada al sistema `poll` de Unix no sondea. El proceso se queda dormido hasta que alguno de los archivos que vigila tiene algo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-de-periferico',
      vinculo: 'presupone',
      explicacion: 'Lo que se pregunta suele estar en un bit del registro de estado.',
    },
    {
      termino: 'volatile',
      vinculo: 'presupone',
      explicacion:
        'Sin él, el compilador puede leer una sola vez y quedarse en el bucle con una respuesta vieja.',
    },
  ],
  citas: [
    { recurso: 'brown-2016-discovering-stm32', lugar: 'p. 76, 77 y 179' },
    { recurso: 'valvano-2021-ebook-c11-serial-uart', lugar: 'cap. 11, «busy-wait synchronization»' },
  ],
});
