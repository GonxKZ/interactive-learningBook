import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sumador',
  nombre: 'sumador',
  ingles: 'adder',
  variantes: ['sumadores', 'adder', 'full adder'],
  necesidad:
    'Sumar dos números columna a columna necesita una pieza que atienda una sola columna y que se pueda repetir tantas veces como cifras haya.',
  definicion:
    'Circuito que suma. El sumador completo recibe tres cifras binarias (una de cada número y el acarreo que llega de la columna anterior) y contesta con dos, la cifra del resultado y el acarreo que pasa a la siguiente. Encadenando uno por columna se suman números enteros.',
  frontera:
    'El semisumador atiende solo dos cifras, sin acarreo de llegada, y vale para la primera columna o como parte del completo. Que la suma no quepa en las cifras que hay no es un fallo del sumador: lo que sobra sale por el último acarreo.',
  falsosAmigos: [
    {
      palabra: 'acumulador',
      idioma: 'es',
      aclaracion:
        'Un acumulador es un sitio donde se guarda el resultado de ir sumando. El sumador calcula y no guarda nada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'circuito-combinacional',
      vinculo: 'presupone',
      explicacion: 'Lo que sale depende solo de lo que entra, así que se puede comprobar con una tabla.',
    },
    {
      termino: 'camino-critico',
      vinculo: 'se-distingue-de',
      explicacion:
        'El sumador dice qué se calcula, y su camino crítico, cuánto hay que esperar para poder leerlo.',
    },
  ],
  citas: [
    { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.4, tabla 4.5 y figura 4.11' },
    { recurso: 'shannon-1938-relay-switching', lugar: 'pp. 494 y 495' },
  ],
});
